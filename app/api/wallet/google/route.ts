import { NextRequest, NextResponse } from "next/server";
import { getDb } from "@/lib/db/client";
import { shopKey, decryptRow } from "@/lib/db/crypto";
import { verifyOptinToken } from "@/lib/utils";
import { generateGoogleWalletUrl, ensureShopClass } from "@/lib/wallet/google";

export const runtime = "nodejs";

export async function GET(request: NextRequest) {
  const { searchParams } = new URL(request.url);
  const token = searchParams.get("token");

  if (!token) {
    return NextResponse.json({ error: "Token requis" }, { status: 400 });
  }

  const payload = await verifyOptinToken(
    token,
    process.env.OPTIN_SECRET ?? ""
  );

  if (!payload) {
    return NextResponse.json({ error: "Token invalide ou expiré" }, { status: 401 });
  }

  const { shopId, email } = payload;
  const db  = getDb(shopId);
  const key = shopKey(shopId);

  // Récupération shop
  const shopRow = db
    .prepare("SELECT * FROM shops WHERE id = ? LIMIT 1")
    .get(shopId) as any;
  if (!shopRow) {
    return NextResponse.json({ error: "Données introuvables" }, { status: 404 });
  }

  // Récupération client (PII chiffrée → filtre en mémoire par email)
  const allCustomers = db
    .prepare("SELECT * FROM customers WHERE shop_id = ?")
    .all(shopId) as any[];
  const customers = allCustomers.map((r) =>
    decryptRow(r, key, ["first_name", "last_name", "email", "phone"])
  );
  const customer = customers.find((c) => c.email === email) ?? null;

  if (!customer) {
    return NextResponse.json({ error: "Données introuvables" }, { status: 404 });
  }

  // Comptage visites + points
  const visitCount = (
    db
      .prepare("SELECT COUNT(*) as cnt FROM visits WHERE customer_id = ? AND shop_id = ?")
      .get(customer.id, shopId) as any
  ).cnt as number;
  const pointsBalance = (customer as any).points_balance ?? 0;

  // Bon actif
  const activeVoucher = db
    .prepare(
      "SELECT discount_pct, reward_label FROM vouchers WHERE customer_id = ? AND shop_id = ? AND redeemed_at IS NULL AND expires_at > ? LIMIT 1"
    )
    .get(customer.id, shopId, new Date().toISOString()) as any;

  const voucherLabel = activeVoucher
    ? ((activeVoucher.discount_pct ?? 0) > 0
        ? `-${activeVoucher.discount_pct}% de réduction`
        : activeVoucher.reward_label ?? "Cadeau offert")
    : null;

  let walletUrl: string;
  try {
    await ensureShopClass(shopRow);
    walletUrl = await generateGoogleWalletUrl(customer, shopRow, visitCount ?? 0, pointsBalance, voucherLabel);
  } catch (err: unknown) {
    const message = err instanceof Error ? err.message : String(err);
    console.error("[Google Wallet] Erreur génération carte :", message);
    return NextResponse.json({ error: "Google Wallet non configuré", detail: message }, { status: 500 });
  }

  // Met à jour l'ID de l'objet Google Wallet dans le profil client
  const objectId = `${process.env.GOOGLE_WALLET_ISSUER_ID}.${customer.id}`;
  if (!customer.google_wallet_object_id) {
    db.prepare(
      "UPDATE customers SET google_wallet_object_id = ? WHERE id = ? AND shop_id = ?"
    ).run(objectId, customer.id, shopId);
  }

  return NextResponse.redirect(walletUrl);
}
