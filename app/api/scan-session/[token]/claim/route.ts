import { NextRequest, NextResponse } from "next/server";
import { getDb, allShopIds } from "@/lib/db/client";
import { shopKey, decrypt } from "@/lib/db/crypto";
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

  // 1. Find the session across all shop DBs
  let foundShopId: string | null = null;
  let foundSession: { id: string; shop_id: string; expires_at: string; claimed_at: string | null } | null = null;

  for (const shopId of allShopIds()) {
    try {
      const db = getDb(shopId);
      const session = db.prepare(`
        SELECT id, shop_id, expires_at, claimed_at
        FROM scan_sessions
        WHERE session_token = ?
      `).get(token) as { id: string; shop_id: string; expires_at: string; claimed_at: string | null } | undefined;

      if (session) {
        foundShopId = shopId;
        foundSession = session;
        break;
      }
    } catch {
      // Continue to next shop
    }
  }

  if (!foundSession || !foundShopId) {
    return NextResponse.json({ error: "Session introuvable" }, { status: 404 });
  }

  if (foundSession.claimed_at) {
    return NextResponse.json({ error: "Déjà utilisée" }, { status: 409 });
  }

  if (new Date(foundSession.expires_at) < new Date()) {
    return NextResponse.json({ error: "Session expirée" }, { status: 410 });
  }

  const shopId = foundShopId;
  const db = getDb(shopId);
  const key = shopKey(shopId);
  let email: string | null = null;

  // 2. Identifier le client
  if (body.optinToken) {
    const payload = await verifyOptinToken(body.optinToken, process.env.OPTIN_SECRET ?? "");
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
  const customers = db.prepare(
    "SELECT id, email FROM customers WHERE shop_id = ?"
  ).all(shopId) as { id: string; email: string }[];

  const customer = customers.find((c) => {
    try { return decrypt(c.email, key)?.toLowerCase() === email!.toLowerCase(); } catch { return false; }
  });

  if (!customer) {
    return NextResponse.json({ error: "Client introuvable" }, { status: 404 });
  }

  // 4. Marquer la session comme revendiquée
  db.prepare(`
    UPDATE scan_sessions SET customer_id = ?, claimed_at = ? WHERE id = ?
  `).run(customer.id, new Date().toISOString(), foundSession.id);

  // 5. Générer un token frais pour le localStorage (valide 72h depuis maintenant)
  const freshToken = await signOptinToken(shopId, email!, process.env.OPTIN_SECRET ?? "");

  return NextResponse.json({ ok: true, freshToken });
}
