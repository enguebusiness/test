import { NextRequest, NextResponse } from "next/server";
import { cookies } from "next/headers";
import { getSupabaseAdminClient } from "@/lib/supabase/admin";
import { getSupabaseServerClient } from "@/lib/supabase/server";

/**
 * GET /api/admin/pos/sumup/callback
 * Callback OAuth SumUp. Échange le code contre un access_token + refresh_token.
 * Crée ou met à jour la pos_connection pour ce shop.
 * Valide le nonce CSRF stocké en cookie pour prévenir les attaques CSRF.
 */
export async function GET(request: NextRequest) {
  const appUrl = process.env.NEXT_PUBLIC_APP_URL ?? "https://hooklab.eu";

  // Vérifier que l'utilisateur est authentifié
  const supabase = await getSupabaseServerClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user || user.app_metadata?.role !== "admin") {
    return NextResponse.redirect(`${appUrl}/admin/settings?pos_error=unauthorized`);
  }

  const code = request.nextUrl.searchParams.get("code");
  const stateParam = request.nextUrl.searchParams.get("state") ?? "";
  const [shopId, nonce] = stateParam.split("|");

  // Valider le nonce CSRF
  const cookieStore = await cookies();
  const expectedNonce = cookieStore.get("sumup_oauth_nonce")?.value;
  if (!expectedNonce || !nonce || expectedNonce !== nonce) {
    return NextResponse.redirect(`${appUrl}/admin/settings?pos_error=csrf`);
  }
  cookieStore.delete("sumup_oauth_nonce");

  if (!code || !shopId) {
    return NextResponse.redirect(`${appUrl}/admin/settings?pos_error=missing_params`);
  }

  const clientId = process.env.SUMUP_CLIENT_ID!;
  const clientSecret = process.env.SUMUP_CLIENT_SECRET!;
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

    // Enregistrer le webhook SumUp (avec le secret pour vérification de signature)
    const webhookUrl = `${appUrl}/api/webhooks/sumup`;
    const webhookSecret = process.env.SUMUP_WEBHOOK_SECRET;
    try {
      const webhookBody: Record<string, unknown> = {
        event_names: ["transaction.successful"],
        url: webhookUrl,
      };
      if (webhookSecret) webhookBody.secret = webhookSecret;
      await fetch("https://api.sumup.com/v0.1/me/webhooks", {
        method: "POST",
        headers: {
          "Authorization": `Bearer ${access_token}`,
          "Content-Type": "application/json",
        },
        body: JSON.stringify(webhookBody),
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
