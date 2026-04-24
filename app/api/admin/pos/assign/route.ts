import { NextRequest, NextResponse } from "next/server";
import { requireAuth } from "@/lib/auth-guards";
import { getDb } from "@/lib/db/client";
import { randomBytes, createHash } from "crypto";
import { updateGoogleWalletPoints } from "@/lib/wallet/google";
import { checkTierAlmost } from "@/lib/campaigns/tier-almost-trigger";

/**
 * POST /api/admin/pos/assign
 * Body: { transactionId: string, customerId: string }
 * Attribue une transaction POS à un client → crée une visite + crédite les points.
 *
 * POST /api/admin/pos/assign { transactionId, action: "ignore" }
 * Ignore une transaction (ne la reproposer plus).
 *
 * Accessible aux sellers (pas uniquement aux admins) — leur rôle principal.
 * La sécurité repose sur la validation shop_id à chaque requête DB.
 */

function opaqueId() {
  return createHash("md5").update(randomBytes(16)).digest("hex");
}

export async function POST(request: NextRequest) {
  const { error: authError, ctx } = await requireAuth();
  if (authError) return authError;
  const { userId, shopId } = ctx!;

  const { transactionId, customerId, action } = await request.json();
  if (!transactionId) return NextResponse.json({ error: "transactionId requis" }, { status: 400 });

  const db = getDb(shopId);

  // Action "acknowledge_refund" — accusé de réception d'un remboursement
  if (action === "acknowledge_refund") {
    const refundTx = db.prepare(
      "SELECT id, raw FROM pos_transactions WHERE id = ? AND shop_id = ? AND status IN ('pending_refund', 'pending') LIMIT 1"
    ).get(transactionId, shopId) as { id: string; raw: string | null } | undefined;
    if (!refundTx) return NextResponse.json({ error: "Remboursement introuvable" }, { status: 404 });
    // Vérifier que c'est bien un remboursement
    const rawData = refundTx.raw ? JSON.parse(refundTx.raw) : {};
    const txTypeRaw = (rawData.type ?? "").toUpperCase();
    if (!["REFUND", "CHARGE_BACK", "REFUND_FULL"].includes(txTypeRaw)) {
      return NextResponse.json({ error: "Cette transaction n'est pas un remboursement" }, { status: 400 });
    }
    db.prepare("UPDATE pos_transactions SET status = 'auto_processed' WHERE id = ?").run(transactionId);
    return NextResponse.json({ success: true, action: "acknowledged" });
  }

  // Vérifier que la transaction existe et appartient au shop
  const tx = db.prepare(
    "SELECT id, amount, raw FROM pos_transactions WHERE id = ? AND shop_id = ? AND status IN ('pending', 'dismissed') LIMIT 1"
  ).get(transactionId, shopId) as { id: string; amount: number | null; raw: string | null } | undefined;

  if (!tx) return NextResponse.json({ error: "Transaction introuvable ou déjà traitée" }, { status: 404 });

  const raw = tx.raw ? JSON.parse(tx.raw) : {};
  const amountCents: number = raw.amount_cents ?? (tx.amount != null ? Math.round(tx.amount * 100) : 0);
  const items: Array<{ name: string; quantity: number; price_cents: number }> = raw.items ?? [];

  // Action "dismiss" — écarter temporairement (24h)
  if (action === "dismiss") {
    db.prepare("UPDATE pos_transactions SET status = 'dismissed', dismissed_at = ? WHERE id = ?")
      .run(new Date().toISOString(), transactionId);
    return NextResponse.json({ success: true, action: "dismissed" });
  }

  // Action "ignore" — ignorer définitivement
  if (action === "ignore") {
    db.prepare("UPDATE pos_transactions SET status = 'ignored' WHERE id = ?").run(transactionId);
    return NextResponse.json({ success: true, action: "ignored" });
  }

  // Attribution à un client
  if (!customerId) return NextResponse.json({ error: "customerId requis" }, { status: 400 });

  // Vérifier que le client appartient au shop
  const customer = db.prepare(
    "SELECT id, visit_count, points_balance FROM customers WHERE id = ? AND shop_id = ? LIMIT 1"
  ).get(customerId, shopId) as { id: string; visit_count: number; points_balance: number } | undefined;

  if (!customer) return NextResponse.json({ error: "Client introuvable" }, { status: 404 });

  const sellerName = userId ?? "Caisse";

  // Charger les infos shop nécessaires pour la mise à jour Wallet
  const shop = db.prepare("SELECT loyalty_mode, wallet_bg_color, wallet_logo_url, wallet_strip_url, wallet_program_name, name, visit_reward_threshold, visit_reward_discount_pct, reward_type, reward_label, theme FROM shops WHERE id = ? LIMIT 1").get(shopId) as any | null;
  const loyaltyMode: "visits" | "points" = shop?.loyalty_mode === "points" ? "points" : "visits";

  // Noms bruts des articles SumUp → tags de visite (sans mapping)
  const productNames = items.map((i) => i.name).filter(Boolean);
  const tags = productNames.length > 0 ? [...new Set(productNames)] : ["Autre"];

  // Créer la visite (le trigger SQLite mettra à jour visit_count sur customers)
  const visitId = opaqueId();
  db.prepare(
    "INSERT INTO visits (id, shop_id, customer_id, tags, amount, pos_tx_id, added_by) VALUES (?, ?, ?, ?, ?, ?, ?)"
  ).run(visitId, shopId, customerId, JSON.stringify(tags), amountCents / 100, tx.id, sellerName);

  // Récupérer le visit_count mis à jour par le trigger
  const updatedCustomer = db.prepare(
    "SELECT visit_count FROM customers WHERE id = ? LIMIT 1"
  ).get(customerId) as { visit_count: number } | undefined;
  const visitCount = updatedCustomer?.visit_count ?? customer.visit_count + 1;

  // En mode points : créditer points_balance (1€ = 1 point)
  let newPointsBalance: number | null = null;
  if (loyaltyMode === "points" && amountCents > 0) {
    const pointsToAdd = Math.floor(amountCents / 100);
    const currentBalance = customer.points_balance ?? 0;
    newPointsBalance = currentBalance + pointsToAdd;
    db.prepare("UPDATE customers SET points_balance = ? WHERE id = ? AND shop_id = ?").run(newPointsBalance, customerId, shopId);
    checkTierAlmost(db, shopId, customerId, newPointsBalance).catch(console.error);
  }

  // Marquer la transaction comme matchée
  db.prepare(
    "UPDATE pos_transactions SET status = 'matched', customer_id = ?, visit_id = ? WHERE id = ?"
  ).run(customerId, visitId, transactionId);

  // Mettre à jour Google Wallet si le client a une carte
  const walletCustomer = db.prepare("SELECT google_wallet_object_id FROM customers WHERE id = ? LIMIT 1").get(customerId) as { google_wallet_object_id: string | null } | undefined;
  if (walletCustomer?.google_wallet_object_id) {
    const themeJson = shop?.theme ? JSON.parse(shop.theme) : null;
    const discountPct = (themeJson?.rewardDiscountPct ?? shop?.visit_reward_discount_pct ?? 20) as number;
    const bgColor = (shop?.wallet_bg_color ?? themeJson?.primaryColor ?? null) as string | null;
    const rewardType = shop?.reward_type ?? "voucher_pct";
    const rewardLabelCustom = shop?.reward_label as string | null;
    const rewardText = rewardType === "gift" ? (rewardLabelCustom ?? "Cadeau offert") : rewardType === "voucher_fixed" ? (rewardLabelCustom ?? "Bon de réduction") : `-${discountPct}% sur votre prochaine visite`;
    const pointsBalance = newPointsBalance ?? customer.points_balance ?? 0;
    const activeVoucher = db.prepare("SELECT discount_pct, reward_label FROM vouchers WHERE customer_id = ? AND shop_id = ? AND redeemed_at IS NULL AND expires_at > ? LIMIT 1").get(customerId, shopId, new Date().toISOString()) as any;
    const voucherLabel = activeVoucher ? (activeVoucher.discount_pct > 0 ? `-${activeVoucher.discount_pct}% de réduction` : activeVoucher.reward_label ?? "Cadeau offert") : null;
    updateGoogleWalletPoints(customerId, shopId, visitCount, pointsBalance, loyaltyMode, shop?.visit_reward_threshold, discountPct, voucherLabel, bgColor, rewardText, shop?.wallet_logo_url, shop?.wallet_strip_url, shop?.wallet_program_name ?? shop?.name).catch(console.error);
  }

  return NextResponse.json({
    success: true,
    visitId,
    visitCount,
    amountCents,
    items,
    ...(newPointsBalance !== null ? { newPointsBalance } : {}),
  });
}
