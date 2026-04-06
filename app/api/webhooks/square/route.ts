import { NextRequest, NextResponse } from "next/server";
import { createHmac, createHash, randomBytes, timingSafeEqual as cryptoSafeEqual } from "crypto";
import { getDb, allShopIds } from "@/lib/db/client";

function opaqueId() {
  return createHash("md5").update(randomBytes(16)).digest("hex");
}

function safeEqual(a: string, b: string): boolean {
  try {
    const ba = Buffer.from(a);
    const bb = Buffer.from(b);
    if (ba.length !== bb.length) return false;
    return cryptoSafeEqual(ba, bb);
  } catch { return false; }
}

/**
 * Vérifie la signature Square HMAC-SHA256.
 * Square signe : base64(HMAC-SHA256(signatureKey, notificationUrl + rawBody))
 */
function verifySquareSignature(
  signatureKey: string,
  notificationUrl: string,
  rawBody: string,
  signature: string
): boolean {
  const expected = createHmac("sha256", signatureKey)
    .update(notificationUrl + rawBody)
    .digest("base64");
  return safeEqual(signature, expected);
}

/**
 * POST /api/webhooks/square
 * Reçoit les événements Square en temps réel (payment.updated / payment.completed).
 * Upsert dans pos_transactions avec status = 'pending'.
 */
export async function POST(request: NextRequest) {
  const rawBody    = await request.text();
  const signature  = request.headers.get("x-square-hmacsha256-signature") ?? "";

  // Reconstituer l'URL complète telle qu'envoyée par Square
  const appUrl = process.env.NEXT_PUBLIC_APP_URL ?? "https://hooklab.eu";
  const notificationUrl = `${appUrl}/api/webhooks/square`;

  // Chercher la connexion Square avec signature_key valide
  let shopId: string | null = null;
  let posConnId: string | null = null;
  let foundDb: ReturnType<typeof getDb> | null = null;
  let foundMerchantId: string | null = null;

  const signatureKeyEnv = process.env.SQUARE_WEBHOOK_SIGNATURE_KEY;

  // Vérification avec la clé d'env (niveau app) — communes à tous les marchands
  if (signatureKeyEnv && signature) {
    if (verifySquareSignature(signatureKeyEnv, notificationUrl, rawBody, signature)) {
      // La signature est valide, trouver le bon shop via merchant_id dans le payload
      let body: Record<string, unknown>;
      try { body = JSON.parse(rawBody); } catch { return NextResponse.json({ received: true }); }

      const merchantId = (body.merchant_id ?? "") as string;

      for (const sid of allShopIds()) {
        const db = getDb(sid);
        const conn = db.prepare(
          "SELECT id, shop_id FROM pos_connections WHERE shop_id = ? AND provider = 'square' AND merchant_id = ? AND active = 1 LIMIT 1"
        ).get(sid, merchantId) as { id: string; shop_id: string } | undefined;

        if (conn) {
          shopId          = sid;
          posConnId       = conn.id;
          foundDb         = db;
          foundMerchantId = merchantId;
          break;
        }
      }
    }
  }

  // Fallback : vérifier avec les signature_key stockées par shop (issues de la subscription par boutique)
  if (!foundDb) {
    let body: Record<string, unknown>;
    try { body = JSON.parse(rawBody); } catch { return NextResponse.json({ received: true }); }
    const merchantId = (body.merchant_id ?? "") as string;

    for (const sid of allShopIds()) {
      const db = getDb(sid);
      const conn = db.prepare(
        "SELECT id, shop_id, config FROM pos_connections WHERE shop_id = ? AND provider = 'square' AND merchant_id = ? AND active = 1 LIMIT 1"
      ).get(sid, merchantId) as { id: string; shop_id: string; config: string | null } | undefined;

      if (!conn) continue;

      const cfg = conn.config ? JSON.parse(conn.config) : {};
      const key = cfg.signature_key as string | undefined;
      if (!key) continue;

      if (verifySquareSignature(key, notificationUrl, rawBody, signature)) {
        shopId          = sid;
        posConnId       = conn.id;
        foundDb         = db;
        foundMerchantId = merchantId;
        break;
      }
    }
  }

  if (!shopId || !foundDb) {
    return NextResponse.json({ error: "Signature invalide ou marchand inconnu" }, { status: 401 });
  }

  const db = foundDb;

  let body: Record<string, unknown>;
  try { body = JSON.parse(rawBody); } catch { return NextResponse.json({ received: true }); }

  // Square envoie payment.updated — on ne traite que les paiements COMPLETED
  const eventType = (body.type ?? "") as string;
  if (eventType !== "payment.updated" && eventType !== "payment.completed") {
    return NextResponse.json({ received: true });
  }

  const dataObj = (body.data as Record<string, unknown>) ?? {};
  const payment = (dataObj.object as Record<string, unknown>)?.payment as Record<string, unknown> ?? dataObj;

  if ((payment.status as string) !== "COMPLETED") {
    return NextResponse.json({ received: true });
  }

  const externalId  = String(payment.id ?? opaqueId());
  const amountMoney = (payment.amount_money as Record<string, unknown>) ?? {};
  const amountCents = Number(amountMoney.amount ?? 0); // Square renvoie déjà en centimes (minor units)

  const existing = db.prepare(
    "SELECT id FROM pos_transactions WHERE shop_id = ? AND external_id = ? LIMIT 1"
  ).get(shopId, externalId) as { id: string } | undefined;

  if (existing) {
    return NextResponse.json({ received: true });
  }

  const txId = opaqueId();
  db.prepare(`
    INSERT INTO pos_transactions
      (id, shop_id, pos_connection_id, external_id, amount, status, raw, created_at)
    VALUES (?, ?, ?, ?, ?, 'pending', ?, strftime('%Y-%m-%dT%H:%M:%SZ','now'))
  `).run(
    txId,
    shopId,
    posConnId,
    externalId,
    amountCents,
    rawBody,
  );

  return NextResponse.json({ received: true });
}
