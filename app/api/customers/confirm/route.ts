/**
 * GET /api/customers/confirm?token=...
 *
 * Confirme l'opt-in d'un client en cliquant sur le bouton "Confirmer l'inscription"
 * dans un email de campagne. Met opted_in = true puis redirige vers /welcome.
 */

import { NextRequest, NextResponse } from "next/server";
import { getSupabaseAdminClient } from "@/lib/supabase/admin";
import { verifyOptinToken } from "@/lib/utils";

export async function GET(request: NextRequest) {
  const token = request.nextUrl.searchParams.get("token");

  if (!token) {
    return NextResponse.redirect(new URL("/welcome?error=token-manquant", request.url));
  }

  const payload = await verifyOptinToken(token, process.env.OPTIN_SECRET ?? "");
  if (!payload) {
    return NextResponse.redirect(new URL("/welcome?error=lien-expire", request.url));
  }

  const admin = getSupabaseAdminClient();

  // Marquer le client comme opted_in
  await admin
    .from("customers")
    .update({ opted_in: true })
    .eq("shop_id", payload.shopId)
    .eq("email", payload.email);

  // Rediriger vers la page d'accueil client avec confirmation visuelle
  const welcomeUrl = new URL("/welcome", request.url);
  welcomeUrl.searchParams.set("token", token);
  welcomeUrl.searchParams.set("optin", "ok");

  return NextResponse.redirect(welcomeUrl);
}
