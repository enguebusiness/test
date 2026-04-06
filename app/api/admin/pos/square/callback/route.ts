import { NextRequest, NextResponse } from "next/server";
import { cookies } from "next/headers";
import { requireAdmin } from "@/lib/auth-guards";
import { getDb } from "@/lib/db/client";
import { shopKey, encrypt } from "@/lib/db/crypto";
import { randomBytes, createHash } from "crypto";

/**
 * GET /api/admin/pos/square/callback
 * Callback OAuth Square. Échange le code contre un access_token.
 * Crée une souscription webhook Square via le personal token de la plateforme.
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
  const expectedNonce = cookieStore.get("square_oauth_nonce")?.value;
  if (!expectedNonce || !nonce || expectedNonce !== nonce) {
    return NextResponse.redirect(`${appUrl}/admin/settings?pos_error=csrf`);
  }
  cookieStore.delete("square_oauth_nonce");

  if (!code || !shopId) {
    return NextResponse.redirect(`${appUrl}/admin/settings?pos_error=missing_params`);
  }
  if (shopId !== ctxShopId) {
    return NextResponse.redirect(`${appUrl}/admin/settings?pos_error=shop_mismatch`);
  }

  const clientId     = process.env.SQUARE_APP_ID!;
  const clientSecret = process.env.SQUARE_APP_SECRET!;
  const redirectUri  = `${appUrl}/api/admin/pos/square/callback`;
  const personalToken = process.env.SQUARE_PERSONAL_TOKEN;

  try {
    // Échange du code contre les tokens
    const tokenRes = await fetch("https://connect.squareup.com/oauth2/token", {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        "Square-Version": "2024-01-18",
      },
      body: JSON.stringify({
        client_id: clientId,
        client_secret: clientSecret,
        code,
        grant_type: "authorization_code",
        redirect_uri: redirectUri,
      }),
    });

    if (!tokenRes.ok) {
      console.error("[square-callback] token exchange failed:", await tokenRes.text());
      return NextResponse.redirect(`${appUrl}/admin/settings?pos_error=token_failed`);
    }

    const tokens = await tokenRes.json();
    const { access_token, refresh_token, expires_at, merchant_id } = tokens;
    const tokenExpiresAt = expires_at ?? new Date(Date.now() + 30 * 24 * 3_600_000).toISOString();

    if (!merchant_id) {
      console.error("[square-callback] merchant_id manquant dans la réponse token");
      return NextResponse.redirect(`${appUrl}/admin/settings?pos_error=no_merchant_id`);
    }

    const db  = getDb(shopId);
    const key = shopKey(shopId);

    // Créer/réutiliser la souscription webhook Square (niveau app, via personal token)
    // Square : un seul endpoint reçoit tous les marchands — on filtre par merchant_id dans le handler
    let signatureKey: string | null = null;
    let subscriptionId: string | null = null;

    if (personalToken) {
      try {
        const webhookUrl = `${appUrl}/api/webhooks/square`;

        // Vérifier si une souscription existe déjà pour cette URL
        const listRes = await fetch("https://connect.squareup.com/v2/webhooks/subscriptions", {
          headers: {
            "Authorization": `Bearer ${personalToken}`,
            "Square-Version": "2024-01-18",
          },
        });

        let existingSubId: string | null = null;
        if (listRes.ok) {
          const listData = await listRes.json();
          const existing = (listData.subscriptions ?? []).find(
            (s: any) => s.notification_url === webhookUrl
          );
          existingSubId  = existing?.id ?? null;
          signatureKey   = existing?.signature_key ?? null;
          subscriptionId = existing?.id ?? null;
        }

        if (!existingSubId) {
          // Créer une nouvelle souscription
          const createRes = await fetch("https://connect.squareup.com/v2/webhooks/subscriptions", {
            method: "POST",
            headers: {
              "Authorization": `Bearer ${personalToken}`,
              "Content-Type": "application/json",
              "Square-Version": "2024-01-18",
            },
            body: JSON.stringify({
              idempotency_key: opaqueId(),
              subscription: {
                name: "Récurrence POS",
                enabled: true,
                event_types: ["payment.updated"],
                notification_url: webhookUrl,
                api_version: "2024-01-18",
              },
            }),
          });

          if (createRes.ok) {
            const createData = await createRes.json();
            signatureKey   = createData.subscription?.signature_key ?? null;
            subscriptionId = createData.subscription?.id ?? null;
          } else {
            console.error("[square-callback] webhook subscription failed:", await createRes.text());
          }
        }
      } catch (e) {
        console.error("[square-callback] webhook setup error:", e);
        // Non-fatal : le cron polling fonctionne sans webhook
      }
    }

    const encryptedToken   = encrypt(access_token, key);
    const encryptedRefresh = refresh_token ? encrypt(refresh_token, key) : null;
    const config = JSON.stringify({
      signature_key: signatureKey,
      subscription_id: subscriptionId,
    });

    const existing = db.prepare(
      "SELECT id FROM pos_connections WHERE shop_id = ? AND provider = 'square' LIMIT 1"
    ).get(shopId) as { id: string } | undefined;

    if (existing) {
      db.prepare(`
        UPDATE pos_connections
        SET access_token = ?, refresh_token = ?, token_expires_at = ?, merchant_id = ?, active = 1, config = ?, updated_at = ?
        WHERE id = ?
      `).run(encryptedToken, encryptedRefresh, tokenExpiresAt, merchant_id, config, new Date().toISOString(), existing.id);
    } else {
      db.prepare(`
        INSERT INTO pos_connections (id, shop_id, provider, access_token, refresh_token, token_expires_at, merchant_id, active, config)
        VALUES (?, ?, 'square', ?, ?, ?, ?, 1, ?)
      `).run(opaqueId(), shopId, encryptedToken, encryptedRefresh, tokenExpiresAt, merchant_id, config);
    }

    return NextResponse.redirect(`${appUrl}/admin/settings?pos_connected=square`);
  } catch (e) {
    console.error("[square-callback] error:", e);
    return NextResponse.redirect(`${appUrl}/admin/settings?pos_error=exception`);
  }
}
