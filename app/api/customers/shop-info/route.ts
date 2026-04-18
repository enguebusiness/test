import { NextRequest, NextResponse } from "next/server";
import { getShopBySlug } from "@/lib/db/superadmin";
import { getDb } from "@/lib/db/client";
import { shopKey, decryptRow } from "@/lib/db/crypto";
import { verifyOptinToken } from "@/lib/utils";

/**
 * GET /api/customers/shop-info?token=xxx
 * Retourne les données de design et programme de la boutique associée au token.
 * Inclut les paliers de points fidélité et le solde du client.
 */
export async function GET(request: NextRequest) {
  const token = request.nextUrl.searchParams.get("token");
  if (!token) return NextResponse.json({ error: "Token manquant" }, { status: 400 });

  const payload = await verifyOptinToken(token, process.env.OPTIN_SECRET ?? "");
  if (!payload) return NextResponse.json({ error: "Token invalide ou expiré" }, { status: 401 });

  const { shopId, email } = payload;
  const db  = getDb(shopId);
  const key = shopKey(shopId);

  const shop = db.prepare(
    "SELECT name, wallet_bg_color, wallet_logo_url, email_header_bg_color, email_header_logo_url, visit_reward_threshold, visit_reward_discount_pct, reward_type, reward_label, reward_amount_euros, reward_min_purchase_euros, theme FROM shops WHERE id = ?"
  ).get(shopId) as any;

  if (!shop) {
    return NextResponse.json({ error: "Boutique introuvable" }, { status: 404 });
  }

  let shopTheme: Record<string, unknown> = {};
  try { if (shop.theme) shopTheme = JSON.parse(shop.theme); } catch { /* ignore */ }

  // Find customer by encrypted email to get points balance
  const rows = db.prepare(
    "SELECT email, points_balance, birth_month_day FROM customers WHERE shop_id = ?"
  ).all(shopId) as any[];

  const customer = rows
    .map(r => decryptRow(r, key, ["email"] as any))
    .find(c => c.email === email) ?? null;

  const pointsBalance = customer?.points_balance ?? 0;
  const hasBirthday   = !!(customer?.birth_month_day);

  const loyaltyRewards = (db.prepare(
    "SELECT id, name, points_cost FROM loyalty_rewards WHERE shop_id = ? AND active = 1 ORDER BY points_cost ASC"
  ).all(shopId) as any[]).map((r: any) => ({
    id: r.id,
    name: r.name,
    pointsCost: r.points_cost,
  }));

  return NextResponse.json({
    shopName:               shop.name,
    brandColor:             shop.email_header_bg_color ?? shop.wallet_bg_color ?? "#1a1a2e",
    logoUrl:                shop.email_header_logo_url ?? shop.wallet_logo_url ?? null,
    visitThreshold:         shop.visit_reward_threshold ?? 10,
    discountPct:            shop.visit_reward_discount_pct ?? 20,
    rewardType:             shop.reward_type ?? "voucher_pct",
    rewardLabel:            shop.reward_label ?? null,
    rewardAmountEuros:      shop.reward_amount_euros ?? null,
    rewardMinPurchaseEuros: shop.reward_min_purchase_euros ?? null,
    pointsBalance,
    hasBirthday,
    loyaltyRewards,
    pageBgColor:     (shopTheme.welcome_page_bg_color     as string | null) ?? null,
    pageBannerUrl:   (shopTheme.welcome_page_banner_url   as string | null) ?? null,
    pageAccentColor: (shopTheme.welcome_page_accent_color as string | null) ?? null,
    pageLogoUrl:     (shopTheme.welcome_page_logo_url     as string | null) ?? null,
  });
}
