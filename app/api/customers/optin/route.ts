import { NextRequest, NextResponse } from "next/server";
import { getSupabaseAdminClient } from "@/lib/supabase/admin";
import { verifyOptinToken } from "@/lib/utils";

/**
 * GET /api/customers/optin?token=xxx
 *
 * Double opt-in RGPD : appelé quand le client clique sur le lien dans l'email.
 * - Vérifie le token HMAC signé (valide 72h)
 * - Marque le client comme opted_in
 * - Redirige vers la page de bienvenue avec les liens wallet
 */
export async function GET(request: NextRequest) {
  const { searchParams } = new URL(request.url);
  const token = searchParams.get("token");

  if (!token) {
    return NextResponse.redirect(
      new URL("/welcome?error=token-manquant", request.url)
    );
  }

  const payload = await verifyOptinToken(
    token,
    process.env.OPTIN_SECRET ?? "fallback-secret"
  );

  if (!payload) {
    return NextResponse.redirect(
      new URL("/welcome?error=lien-expire", request.url)
    );
  }

  const admin = getSupabaseAdminClient();

  // Récupération du client
  const { data: customer, error } = await admin
    .from("customers")
    .select("id, opted_in")
    .eq("shop_id", payload.shopId)
    .eq("email", payload.email)
    .single();

  if (error || !customer) {
    return NextResponse.redirect(
      new URL("/welcome?error=client-introuvable", request.url)
    );
  }

  // Mise à jour opt-in si pas encore confirmé
  if (!customer.opted_in) {
    await admin
      .from("customers")
      .update({ opted_in: true, opted_in_at: new Date().toISOString() })
      .eq("id", customer.id);
  }

  // Redirection vers la page de bienvenue avec le token pour les wallets
  return NextResponse.redirect(
    new URL(`/welcome?token=${token}&optin=ok`, request.url)
  );
}
