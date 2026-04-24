import { NextRequest, NextResponse } from "next/server";
import { requireAdmin } from "@/lib/auth-guards";
import { getDb } from "@/lib/db/client";
import { randomBytes, createHash } from "crypto";

/**
 * POST /api/admin/pos/simulate
 * Body: { items: [{ name, price_cents, quantity }], total_cents }
 * Simule une transaction POS pour tester le pipeline complet :
 * produit → mapping catégorie → transaction pending → confirmation vendeuse.
 */

function opaqueId() {
  return createHash("md5").update(randomBytes(16)).digest("hex");
}

export async function POST(request: NextRequest) {
  const { error: authError, ctx } = await requireAdmin();
  if (authError) return authError;
  const { shopId } = ctx!;

  const { items, total_cents } = await request.json() as {
    items: Array<{ name: string; price_cents: number; quantity: number }>;
    total_cents?: number;
  };

  if (!items?.length) return NextResponse.json({ error: "Au moins 1 article requis" }, { status: 400 });

  const db = getDb(shopId);

  // Upsert une connexion "test" si elle n'existe pas
  let conn = db.prepare(
    "SELECT id FROM pos_connections WHERE shop_id = ? AND provider = 'test' LIMIT 1"
  ).get(shopId) as { id: string } | undefined;

  if (!conn) {
    const connId = opaqueId();
    db.prepare(
      "INSERT INTO pos_connections (id, shop_id, provider, active) VALUES (?, ?, 'test', 1)"
    ).run(connId, shopId);
    conn = { id: connId };
  } else {
    db.prepare("UPDATE pos_connections SET active = 1 WHERE id = ?").run(conn.id);
  }

  const amountCents = total_cents ?? items.reduce((sum, i) => sum + (i.price_cents * (i.quantity ?? 1)), 0);
  const externalId  = `test_${Date.now()}_${Math.random().toString(36).slice(2, 8)}`;
  const transactedAt = new Date().toISOString();

  const raw = JSON.stringify({
    external_id: externalId,
    type: "sale",
    amount_cents: amountCents,
    currency: "EUR",
    payment_method: "test",
    items,
    transacted_at: transactedAt,
    simulated: true,
  });

  const txId = opaqueId();
  db.prepare(
    "INSERT INTO pos_transactions (id, shop_id, pos_connection_id, amount, status, raw) VALUES (?, ?, ?, ?, 'pending', ?)"
  ).run(txId, shopId, conn.id, amountCents / 100, raw);

  return NextResponse.json({
    success: true,
    transaction: { id: txId, amount_cents: amountCents, items, transacted_at: transactedAt },
    message: "Transaction simulée créée. Allez dans l'écran vendeuse pour l'attribuer à un client.",
  });
}
