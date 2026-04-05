import { NextRequest, NextResponse } from "next/server";
import { getSupabaseAdminClient } from "@/lib/supabase/admin";

/**
 * GET /api/admin/pos/sumup/callback
 * Callback OAuth SumUp. Échange le code contre un access_token + refresh_token.
 * Crée ou met à jour la pos_connection pour ce shop.
 */
export async function GET(request: NextRequest) {
  const code = request.nextUrl.searchParams.get("code");
  const shopId = request.nextUrl.searchParams.get("state");

  if (!code || !shopId) {
    return NextResponse.redirect(`${process.env.NEXT_PUBLIC_APP_URL}/admin/settings?pos_error=missing_params`);
  }

  const clientId = process.env.SUMUP_CLIENT_ID!;
  const clientSecret = process.env.SUMUP_CLIENT_SECRET!;
  const appUrl = process.env.NEXT_PUBLIC_APP_URL ?? "https://hooklab.eu";
  const redirectUri = `${appUrl}/api/admin/pos/sumup/callback`;

  try {
    // Échanger le code contre des tokens
    const tokenRes = await fetch("https://api.sumup.com/token", {
      method: "POST",
      headers: { "Content-Type": "application/x-www-form-urlencoded" },
      body: new URLSearchParams({
        grant_type: "authorization_code",
        code,
        client_id: clientId,
        client_secret: clientSecret,
        redirect_uri: redirectUri,
      }),
    });

    if (!tokenRes.ok) {
      const err = await tokenRes.text();
      console.error("[sumup-callback] token exchange failed:", err);
      return NextResponse.redirect(`${appUrl}/admin/settings?pos_error=token_failed`);
    }

    const tokens = await tokenRes.json();
    const { access_token, refresh_token, expires_in } = tokens;
    const tokenExpiresAt = new Date(Date.now() + (expires_in ?? 3600) * 1000).toISOString();

    // Récupérer le merchant_code
    const meRes = await fetch("https://api.sumup.com/v0.1/me", {
      headers: { Authorization: `Bearer ${access_token}` },
    });
    const me = meRes.ok ? await meRes.json() : {};
    const merchantId = me.merchant_profile?.merchant_code ?? null;

    // Upsert la connexion POS
    const admin = getSupabaseAdminClient();
    await (admin as any)
      .from("pos_connections")
      .upsert({
        shop_id: shopId,
        provider: "sumup",
        merchant_id: merchantId,
        access_token,
        refresh_token,
        token_expires_at: tokenExpiresAt,
        active: true,
        updated_at: new Date().toISOString(),
      }, { onConflict: "shop_id,provider" });

    // Enregistrer le webhook SumUp
    const webhookUrl = `${appUrl}/api/webhooks/sumup`;
    try {
      await fetch("https://api.sumup.com/v0.1/me/webhooks", {
        method: "POST",
        headers: {
          "Authorization": `Bearer ${access_token}`,
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          event_names: ["transaction.successful"],
          url: webhookUrl,
        }),
      });
    } catch {
      // Non-fatal — le cron prend le relai si le webhook échoue
    }

    return NextResponse.redirect(`${appUrl}/admin/settings?pos_connected=sumup`);
  } catch (e) {
    console.error("[sumup-callback] error:", e);
    return NextResponse.redirect(`${appUrl}/admin/settings?pos_error=exception`);
  }
}
