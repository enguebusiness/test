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

  // Base URL fiable : priorité à l'en-tête forwarded par le proxy, puis APP_URL
  const forwarded = request.headers.get("x-forwarded-host");
  const proto = request.headers.get("x-forwarded-proto") ?? "https";
  const baseUrl = forwarded
    ? `${proto}://${forwarded}`
    : (process.env.NEXT_PUBLIC_APP_URL ?? "");

  const redirect = (path: string) =>
    NextResponse.redirect(`${baseUrl}${path}`);

  if (!token) return redirect("/welcome?error=token-manquant");

  const payload = await verifyOptinToken(
    token,
    process.env.OPTIN_SECRET ?? "fallback-secret"
  );

  if (!payload) return redirect("/welcome?error=lien-expire");

  const admin = getSupabaseAdminClient();

  const { data: customer, error } = await admin
    .from("customers")
    .select("id, opted_in")
    .eq("shop_id", payload.shopId)
    .eq("email", payload.email)
    .single();

  if (error || !customer) return redirect("/welcome?error=client-introuvable");

  if (!customer.opted_in) {
    await admin
      .from("customers")
      .update({ opted_in: true, opted_in_at: new Date().toISOString() })
      .eq("id", customer.id);
  }

  return redirect(`/welcome?token=${token}&optin=ok`);
}
