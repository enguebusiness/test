import { NextRequest, NextResponse } from "next/server";
import { getSupabaseAdminClient } from "@/lib/supabase/admin";
import { verifyOptinToken, signOptinToken } from "@/lib/utils";
import { checkRateLimit } from "@/lib/rate-limit";

interface Params {
  params: Promise<{ token: string }>;
}

/**
 * POST /api/scan-session/[token]/claim
 * Appelé par le téléphone du client quand il scanne le QR tablette.
 *
 * Body (une des deux options) :
 *   { optinToken: string }  → flux automatique (token stocké dans localStorage)
 *   { email: string }       → flux de secours (nouveau téléphone / cookies supprimés)
 *
 * Retourne { ok: true, freshToken: string } — le freshToken est à stocker dans
 * localStorage pour que les prochains scans soient automatiques.
 */
export async function POST(request: NextRequest, { params }: Params) {
  const { token } = await params;

  const rl = await checkRateLimit(`scan-claim:${token}`, 5, 60 * 1000);
  if (!rl.allowed) {
    return NextResponse.json({ error: "Trop de requêtes" }, { status: 429 });
  }

  const body = await request.json().catch(() => ({}));

  const admin = getSupabaseAdminClient();

  // 1. Charger la session
  const { data: session } = await admin
    .from("scan_sessions")
    .select("id, shop_id, expires_at, claimed_at")
    .eq("session_token", token)
    .single();

  if (!session) return NextResponse.json({ error: "Session introuvable" }, { status: 404 });
  if (session.claimed_at) return NextResponse.json({ error: "Déjà utilisée" }, { status: 409 });
  if (new Date((session as any).expires_at) < new Date()) {
    return NextResponse.json({ error: "Session expirée" }, { status: 410 });
  }

  const shopId: string = (session as any).shop_id;
  let email: string | null = null;

  // 2. Identifier le client
  if (body.optinToken) {
    const payload = await verifyOptinToken(
      body.optinToken,
      process.env.OPTIN_SECRET ?? ""
    );
    if (!payload || payload.shopId !== shopId) {
      return NextResponse.json({ error: "Token invalide" }, { status: 401 });
    }
    email = payload.email;
  } else if (typeof body.email === "string" && body.email.trim()) {
    email = body.email.trim().toLowerCase();
  } else {
    return NextResponse.json({ error: "Token ou email requis" }, { status: 400 });
  }

  // 3. Retrouver le client dans cette boutique
  const { data: customer } = await admin
    .from("customers")
    .select("id")
    .eq("shop_id", shopId)
    .ilike("email", email!)
    .single();

  if (!customer) return NextResponse.json({ error: "Client introuvable" }, { status: 404 });

  // 4. Marquer la session comme revendiquée
  await admin
    .from("scan_sessions")
    .update({ customer_id: customer.id, claimed_at: new Date().toISOString() })
    .eq("id", (session as any).id);

  // 5. Générer un token frais pour le localStorage (valide 72h depuis maintenant)
  const freshToken = await signOptinToken(
    shopId,
    email!,
    process.env.OPTIN_SECRET ?? ""
  );

  return NextResponse.json({ ok: true, freshToken });
}
