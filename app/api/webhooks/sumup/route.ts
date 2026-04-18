import { NextRequest, NextResponse } from "next/server";
import { timingSafeEqual as cryptoSafeEqual } from "crypto";
import { randomBytes, createHash } from "crypto";
import { getDb, allShopIds } from "@/lib/db/client";

function timingSafeEqual(a: string, b: string): boolean {
  try {
    const ba = Buffer.from(a);
    const bb = Buffer.from(b);
    if (ba.length !== bb.length) return false;
    return cryptoSafeEqual(ba, bb);
  } catch { return false; }
}

function opaqueId() {
  return createHash("md5").update(randomBytes(16)).digest("hex");
}

/**
 * POST /api/webhooks/sumup
 * Reçoit les événements SumUp en temps réel (transaction.successful).
 * Upsert dans pos_transactions avec status = 'pending'.
 */
export async function POST(request: NextRequest) {
  const webhookSecret = process.env.SUMUP_WEBHOOK_SECRET;
  if (!webhookSecret) {
    console.error("[webhook/sumup] SUMUP_WEBHOOK_SECRET non configuré — webhook rejeté");
    return NextResponse.json({ error: "Webhook non configuré" }, { status: 503 });
  }
  const signature = request.headers.get("x-payload-signature") ?? request.headers.get("x-webhook-signature") ?? "";
  if (!timingSafeEqual(signature, webhookSecret)) {
    return NextResponse.json({ error: "Signature invalide" }, { status: 401 });
  }

  const body = await request.json();
  const { event_type, merchant_code, data } = body;

  if (event_type !== "transaction.successful") {
    return NextResponse.json({ received: true });
  }

  if (!merchant_code || !data) {
    return NextResponse.json({ received: true });
  }

  // Trouver le shop via la connexion POS active — chercher dans toutes les DBs
  let shopId: string | null = null;
  let posConnId: string | null = null;
  let foundDb: ReturnType<typeof getDb> | null = null;

  for (const sid of allShopIds()) {
    const db = getDb(sid);
    const conn = db.prepare(
      "SELECT id, shop_id FROM pos_connections WHERE merchant_id = ? AND active = 1 AND shop_id = ? LIMIT 1"
    ).get(merchant_code, sid) as any;
    if (conn?.shop_id) {
      shopId    = sid;
      posConnId = conn.id;
      foundDb   = db;
      break;
    }
  }

  if (!shopId || !foundDb) {
    return NextResponse.json({ received: true });
  }

  const db = foundDb;

  const items = (data.products ?? []).map((p: { name: string; quantity: number; total_price?: number; price_per_unit?: number }) => ({
    name: p.name,
    quantity: Number(p.quantity ?? 1),
    price_cents: Math.round((p.total_price ?? 0) * 100),
    unit_price_cents: p.price_per_unit != null ? Math.round(p.price_per_unit * 100) : undefined,
  }));

  const externalId  = data.transaction_code ?? data.id;
  const amountCents = Math.round((data.amount ?? 0) * 100);
  const transactedAt = data.timestamp ?? data.created_at ?? new Date().toISOString();

  // Upsert idempotent sur (shop_id, external_id)
  const existing = db.prepare(
    "SELECT id FROM pos_transactions WHERE shop_id = ? AND external_id = ? LIMIT 1"
  ).get(shopId, externalId) as any;

  if (existing) {
    return NextResponse.json({ received: true });
  }

  // Normalise le raw au même format qu'Hiboutik pour que pos/assign puisse le lire
  const normalizedRaw = {
    ...data,
    type: "sale",
    amount_cents: amountCents,
    currency: data.currency ?? "EUR",
    items,
    transacted_at: transactedAt,
  };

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
    amountCents / 100,
    JSON.stringify(normalizedRaw),
  );

  return NextResponse.json({ received: true });
}
