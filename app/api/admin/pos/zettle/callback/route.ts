import { NextRequest, NextResponse } from "next/server";
import { cookies } from "next/headers";
import { requireAdmin } from "@/lib/auth-guards";
import { getDb } from "@/lib/db/client";
import { shopKey, encrypt } from "@/lib/db/crypto";
import { randomBytes, createHash } from "crypto";

/**
 * GET /api/admin/pos/zettle/callback
 * Callback OAuth Zettle. Échange le code contre un access_token + refresh_token.
 * Récupère l'organizationUuid, enregistre le webhook Pusher Zettle.
 * Valide le nonce CSRF stocké en cookie.
 */

function opaqueId() {
  return createHash("md5").update(randomBytes(16)).digest("hex");
}

export async function GET(request: NextRequest) {
  const appUrl = process.env.NEXT_PUBLIC_APP_URL ?? "https://hooklab.eu";

  const { error: authError, ctx } = await requireAdmin();
  if (authError) {
    return NextResponse.redirect(`${appUrl}/admin/settings?pos_error=unauthorized`);
  }
  const { shopId: ctxShopId } = ctx!;

  const code       = request.nextUrl.searchParams.get("code");
  const stateParam = request.nextUrl.searchParams.get("state") ?? "";
  const [shopId, nonce] = stateParam.split("|");

  const cookieStore = await cookies();
  const expectedNonce = cookieStore.get("zettle_oauth_nonce")?.value;
  if (!expectedNonce || !nonce || expectedNonce !== nonce) {
    return NextResponse.redirect(`${appUrl}/admin/settings?pos_error=csrf`);
  }
  cookieStore.delete("zettle_oauth_nonce");

  if (!code || !shopId) {
    return NextResponse.redirect(`${appUrl}/admin/settings?pos_error=missing_params`);
  }
  if (shopId !== ctxShopId) {
    return NextResponse.redirect(`${appUrl}/admin/settings?pos_error=shop_mismatch`);
  }

  const clientId     = process.env.ZETTLE_CLIENT_ID!;
  const clientSecret = process.env.ZETTLE_CLIENT_SECRET!;
  const redirectUri  = `${appUrl}/api/admin/pos/zettle/callback`;

  try {
    // Échange du code contre les tokens
    const tokenRes = await fetch("https://oauth.zettle.com/oauth/token", {
      method: "POST",
      headers: {
        "Content-Type": "application/x-www-form-urlencoded",
        "Authorization": `Basic ${Buffer.from(`${clientId}:${clientSecret}`).toString("base64")}`,
      },
      body: new URLSearchParams({
        grant_type: "authorization_code",
        code,
        redirect_uri: redirectUri,
      }),
    });

    if (!tokenRes.ok) {
      console.error("[zettle-callback] token exchange failed:", await tokenRes.text());
      return NextResponse.redirect(`${appUrl}/admin/settings?pos_error=token_failed`);
    }

    const tokens = await tokenRes.json();
    const { access_token, refresh_token, expires_in } = tokens;
    // Zettle renvoie organizationUuid dans la réponse token
    const organizationUuid: string = tokens.organizationUuid ?? tokens.organization_uuid ?? null;
    const tokenExpiresAt = new Date(Date.now() + (expires_in ?? 7200) * 1000).toISOString();

    if (!organizationUuid) {
      // Fallback : récupérer via userinfo
      const userRes = await fetch("https://oauth.zettle.com/users/me", {
        headers: { Authorization: `Bearer ${access_token}` },
      });
      const user = userRes.ok ? await userRes.json() : {};
      if (!user.organizationUuid) {
        console.error("[zettle-callback] organizationUuid manquant");
        return NextResponse.redirect(`${appUrl}/admin/settings?pos_error=no_org_uuid`);
      }
      tokens.organizationUuid = user.organizationUuid;
    }

    const orgUuid = tokens.organizationUuid as string;

    // Générer une clé de signature pour les webhooks Zettle
    const signingKey = randomBytes(32).toString("hex");
    const subscriptionUuid = opaqueId();
    const webhookUrl = `${appUrl}/api/webhooks/zettle`;

    // Enregistrer le webhook via l'API Pusher Zettle
    try {
      await fetch(`https://pusher.izettle.com/organizations/${orgUuid}/subscriptions`, {
        method: "POST",
        headers: {
          "Authorization": `Bearer ${access_token}`,
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          uuid: subscriptionUuid,
          transportName: "WEBHOOK",
          eventNames: ["PaymentEvent.*"],
          destination: webhookUrl,
          signingKey,
          contactEmail: process.env.ADMIN_EMAIL ?? "admin@hooklab.eu",
        }),
      });
    } catch (e) {
      console.error("[zettle-callback] webhook registration failed:", e);
      // Non-fatal : la connexion reste utilisable via polling cron
    }

    const db  = getDb(shopId);
    const key = shopKey(shopId);

    const encryptedToken   = encrypt(access_token, key);
    const encryptedRefresh = encrypt(refresh_token, key);
    const config = JSON.stringify({
      organization_uuid: orgUuid,
      signing_key: signingKey,
      subscription_uuid: subscriptionUuid,
    });

    const existing = db.prepare(
      "SELECT id FROM pos_connections WHERE shop_id = ? AND provider = 'zettle' LIMIT 1"
    ).get(shopId) as { id: string } | undefined;

    if (existing) {
      db.prepare(`
        UPDATE pos_connections
        SET access_token = ?, refresh_token = ?, token_expires_at = ?, merchant_id = ?, active = 1, config = ?, updated_at = ?
        WHERE id = ?
      `).run(encryptedToken, encryptedRefresh, tokenExpiresAt, orgUuid, config, new Date().toISOString(), existing.id);
    } else {
      db.prepare(`
        INSERT INTO pos_connections (id, shop_id, provider, access_token, refresh_token, token_expires_at, merchant_id, active, config)
        VALUES (?, ?, 'zettle', ?, ?, ?, ?, 1, ?)
      `).run(opaqueId(), shopId, encryptedToken, encryptedRefresh, tokenExpiresAt, orgUuid, config);
    }

    return NextResponse.redirect(`${appUrl}/admin/settings?pos_connected=zettle`);
  } catch (e) {
    console.error("[zettle-callback] error:", e);
    return NextResponse.redirect(`${appUrl}/admin/settings?pos_error=exception`);
  }
}
