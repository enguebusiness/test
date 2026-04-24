import { NextRequest, NextResponse } from "next/server";
import { createHmac, createHash, randomBytes, timingSafeEqual as cryptoSafeEqual } from "crypto";
import { getDb, allShopIds } from "@/lib/db/client";
import { shopKey, decrypt } from "@/lib/db/crypto";

function opaqueId() {
  return createHash("md5").update(randomBytes(16)).digest("hex");
}

function hmacHex(key: string, data: string): string {
  return createHmac("sha256", key).update(data).digest("hex");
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
 * POST /api/webhooks/zettle
 * Reçoit les événements Zettle Pusher en temps réel (PaymentEvent).
 * Vérifie la signature HMAC-SHA256 avec la clé stockée en config.
 * Upsert dans pos_transactions avec status = 'pending'.
 */
export async function POST(request: NextRequest) {
  const rawBody = await request.text();
  const signatureHeader = request.headers.get("x-izettle-signature") ?? "";
  const timestampHeader = request.headers.get("x-izettle-timestamp") ?? "";

  // Chercher la connexion Zettle active parmi tous les shops
  let shopId: string | null = null;
  let posConnId: string | null = null;
  let foundDb: ReturnType<typeof getDb> | null = null;
  let signingKey: string | null = null;

  for (const sid of allShopIds()) {
    const db = getDb(sid);
    const conn = db.prepare(
      "SELECT id, shop_id, config FROM pos_connections WHERE shop_id = ? AND provider = 'zettle' AND active = 1 LIMIT 1"
    ).get(sid) as { id: string; shop_id: string; config: string | null } | undefined;

    if (!conn) continue;

    // Vérifier la signature avec la clé de cette connexion
    const cfg = conn.config ? JSON.parse(conn.config) : {};
    const key = cfg.signing_key as string | undefined;
    if (!key) continue;

    const expectedSig = timestampHeader
      ? hmacHex(key, `${timestampHeader}.${rawBody}`)
      : hmacHex(key, rawBody);

    if (safeEqual(signatureHeader, expectedSig)) {
      shopId    = sid;
      posConnId = conn.id;
      foundDb   = db;
      signingKey = key;
      break;
    }
  }

  if (!shopId || !foundDb) {
    // Signature invalide pour tous les shops connus
    return NextResponse.json({ error: "Signature invalide" }, { status: 401 });
  }

  const db = foundDb;

  let body: Record<string, unknown>;
  try {
    body = JSON.parse(rawBody);
  } catch {
    return NextResponse.json({ received: true });
  }

  // Zettle double-encode le payload : body.payload peut être une chaîne JSON
  let eventPayload: Record<string, unknown>;
  try {
    const raw = body.payload;
    eventPayload = typeof raw === "string" ? JSON.parse(raw) : (raw as Record<string, unknown>) ?? body;
  } catch {
    eventPayload = body;
  }

  const eventType = (body.eventType ?? body.event_type ?? "") as string;
  // On traite PaymentEvent.* (paiement validé)
  if (!eventType.startsWith("PaymentEvent")) {
    return NextResponse.json({ received: true });
  }

  // Extraire les champs du paiement
  const payment = (eventPayload.payload ?? eventPayload) as Record<string, unknown>;
  const externalId = String(payment.uuid ?? payment.purchaseUUID ?? body.messageId ?? opaqueId());
  const amountCents = Math.round(Number((payment.amount ?? payment.totalAmount ?? 0)) / 1); // Zettle en minor units (centimes)

  // Zettle envoie les montants en minor units (EUR → centimes) selon la devise
  // amount peut être en centimes directement ou en unité principale → normaliser
  const rawAmount = payment.amount ?? payment.totalAmount;
  const normalizedCents = typeof rawAmount === "number" && rawAmount > 0
    ? (rawAmount > 1000 ? rawAmount : Math.round(rawAmount * 100)) // heuristique : >1000 = déjà en centimes
    : 0;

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
    normalizedCents,
    rawBody,
  );

  return NextResponse.json({ received: true });
}
