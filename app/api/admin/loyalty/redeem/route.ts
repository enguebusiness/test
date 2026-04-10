import { NextRequest, NextResponse } from "next/server";
import { requireAuth } from "@/lib/auth-guards";
import { getDb } from "@/lib/db/client";
import { randomBytes, createHash } from "crypto";

function opaqueId() {
  return createHash("md5").update(randomBytes(16)).digest("hex");
}

function voucherCode() {
  return randomBytes(4).toString("hex").toUpperCase();
}

export async function POST(request: NextRequest) {
  // Accessible aux sellers (validation récompenses en caisse) — shopId validé sur chaque requête DB
  const { error: authError, ctx } = await requireAuth();
  if (authError) return authError;
  const { shopId } = ctx!;

  const { customerId, rewardId } = await request.json();
  if (!customerId || !rewardId) {
    return NextResponse.json({ error: "customerId et rewardId sont obligatoires" }, { status: 400 });
  }

  const db = getDb(shopId);

  // Fetch reward (verify it belongs to this shop)
  const reward = db
    .prepare("SELECT id, name, points_cost FROM loyalty_rewards WHERE id = ? AND shop_id = ? AND active = 1")
    .get(rewardId, shopId) as { id: string; name: string; points_cost: number } | undefined;

  if (!reward) {
    return NextResponse.json({ error: "Récompense introuvable" }, { status: 404 });
  }

  // Fetch current customer balance
  const customerRow = db
    .prepare("SELECT id, points_balance FROM customers WHERE id = ? AND shop_id = ?")
    .get(customerId, shopId) as { id: string; points_balance: number } | undefined;

  if (!customerRow) {
    return NextResponse.json({ error: "Cliente introuvable" }, { status: 404 });
  }

  const currentBalance = customerRow.points_balance ?? 0;
  if (currentBalance < reward.points_cost) {
    return NextResponse.json({ error: "Solde insuffisant" }, { status: 400 });
  }

  const newBalance = currentBalance - reward.points_cost;

  // Run everything atomically
  const voucherId = opaqueId();
  const now = new Date().toISOString();
  const expiresAt = new Date(Date.now() + 365 * 86_400_000).toISOString();

  db.transaction(() => {
    // Insert redeem transaction
    db.prepare(`
      INSERT INTO points_transactions (shop_id, customer_id, delta, reason)
      VALUES (?, ?, ?, ?)
    `).run(shopId, customerId, -reward.points_cost, `Échange : ${reward.name}`);

    // Decrement balance
    db.prepare("UPDATE customers SET points_balance = ? WHERE id = ? AND shop_id = ?")
      .run(newBalance, customerId, shopId);

    // Create voucher already redeemed — le staff l'applique en direct à la caisse
    db.prepare(`
      INSERT INTO vouchers (id, shop_id, customer_id, code, discount_pct, reward_label, source, expires_at, redeemed_at)
      VALUES (?, ?, ?, ?, 0, ?, 'points_redeem', ?, ?)
    `).run(voucherId, shopId, customerId, voucherCode(), reward.name, expiresAt, now);
  })();

  const voucher = db
    .prepare("SELECT id, code, discount_pct, expires_at, reward_label FROM vouchers WHERE id = ?")
    .get(voucherId) as { id: string; code: string | null; discount_pct: number; expires_at: string; reward_label: string } | null;

  return NextResponse.json({ newBalance, voucher });
}
