import { NextRequest, NextResponse } from "next/server";
import { cookies } from "next/headers";
import { requireAdmin } from "@/lib/auth-guards";
import { getDb } from "@/lib/db/client";
import { shopKey, encrypt } from "@/lib/db/crypto";
import { randomBytes, createHash } from "crypto";

/**
 * GET /api/admin/pos/sumup/callback
 * Callback OAuth SumUp. Échange le code contre un access_token + refresh_token.
 * Crée ou met à jour la pos_connection pour ce shop.
 * Valide le nonce CSRF stocké en cookie pour prévenir les attaques CSRF.
 */

function opaqueId() {
  return createHash("md5").update(randomBytes(16)).digest("hex");
}

export async function GET(request: NextRequest) {
  const appUrl = process.env.NEXT_PUBLIC_APP_URL ?? "https://hooklab.eu";

  // Vérifier que l'utilisateur est authentifié via session cookie
  const { error: authError, ctx } = await requireAdmin();
  if (authError) {
    return NextResponse.redirect(`${appUrl}/admin/settings?pos_error=unauthorized`);
  }
  const { shopId: ctxShopId } = ctx!;

  const code       = request.nextUrl.searchParams.get("code");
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

  // Sanity check: le shopId dans le state doit correspondre à la session
  if (shopId !== ctxShopId) {
    return NextResponse.redirect(`${appUrl}/admin/settings?pos_error=shop_mismatch`);
  }

  const clientId     = process.env.SUMUP_CLIENT_ID!;
  const clientSecret = process.env.SUMUP_CLIENT_SECRET!;
  const redirectUri  = `${appUrl}/api/admin/pos/sumup/callback`;

  try {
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
      console.error("[sumup-callback] token exchange failed:", await tokenRes.text());
      return NextResponse.redirect(`${appUrl}/admin/settings?pos_error=token_failed`);
    }

    const tokens = await tokenRes.json();
    const { access_token, refresh_token, expires_in } = tokens;
    const tokenExpiresAt = new Date(Date.now() + (expires_in ?? 3600) * 1000).toISOString();

    const meRes = await fetch("https://api.sumup.com/v0.1/me", {
      headers: { Authorization: `Bearer ${access_token}` },
    });
    const me = meRes.ok ? await meRes.json() : {};
    const merchantId = me.merchant_profile?.merchant_code ?? null;

    const db  = getDb(shopId);
    const key = shopKey(shopId);

    const encryptedToken = encrypt(access_token, key);
    const config = JSON.stringify({ refresh_token, token_expires_at: tokenExpiresAt });

    const existing = db.prepare(
      "SELECT id FROM pos_connections WHERE shop_id = ? AND provider = 'sumup' LIMIT 1"
    ).get(shopId) as { id: string } | undefined;

    if (existing) {
      db.prepare(
        "UPDATE pos_connections SET access_token = ?, merchant_id = ?, active = 1, config = ? WHERE id = ?"
      ).run(encryptedToken, merchantId, config, existing.id);
    } else {
      db.prepare(
        "INSERT INTO pos_connections (id, shop_id, provider, access_token, merchant_id, active, config) VALUES (?, ?, 'sumup', ?, ?, 1, ?)"
      ).run(opaqueId(), shopId, encryptedToken, merchantId, config);
    }

    // Enregistrer le webhook SumUp
    const webhookUrl    = `${appUrl}/api/webhooks/sumup`;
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
      // Non-fatal
    }

    return NextResponse.redirect(`${appUrl}/admin/settings?pos_connected=sumup`);
  } catch (e) {
    console.error("[sumup-callback] error:", e);
    return NextResponse.redirect(`${appUrl}/admin/settings?pos_error=exception`);
  }
}
