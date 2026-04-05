import { signOptinToken } from "@/lib/utils";
import { sendVoucherEmail } from "@/lib/email/resend";
import { updateGoogleWalletPoints } from "@/lib/wallet/google";
import { randomBytes, createHash } from "crypto";
import type Database from "better-sqlite3";

function opaqueId() {
  return createHash("md5").update(randomBytes(16)).digest("hex");
}

interface PromoPayload {
  shop_id: string;
  customer_id: string;
  reward_type?: string | null;
  discount_pct?: number | null;
  reward_label?: string | null;
  trigger_at_visit?: number | null;
}

export async function issueVoucherForPromo(
  db: Database.Database,
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  shop: any,
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  customer: any,
  promo: PromoPayload
) {
  const expiresAt   = new Date(Date.now() + 365 * 86_400_000).toISOString();
  const voucherId   = opaqueId();
  const voucherCode = randomBytes(4).toString("hex").toUpperCase();

  db.prepare(`
    INSERT INTO vouchers (id, shop_id, customer_id, code, discount_pct, reward_label, expires_at, source)
    VALUES (?, ?, ?, ?, ?, ?, ?, 'manual')
  `).run(
    voucherId,
    promo.shop_id,
    promo.customer_id,
    voucherCode,
    promo.discount_pct ?? 0,
    promo.reward_label ?? null,
    expiresAt,
  );

  const voucher = db.prepare("SELECT * FROM vouchers WHERE id = ?").get(voucherId) as any;
  if (!voucher) return null;

  if (customer.opted_in && !customer.unsubscribed_at) {
    const unsubToken = await signOptinToken(
      promo.shop_id,
      customer.email,
      process.env.OPTIN_SECRET ?? ""
    );
    sendVoucherEmail({
      to: customer.email,
      firstName: customer.first_name ?? "",
      shopName: shop.name,
      voucherCode: voucher.code,
      discountPct: voucher.discount_pct,
      expiresAt: voucher.expires_at,
      unsubscribeToken: unsubToken,
      appUrl: process.env.NEXT_PUBLIC_APP_URL ?? "",
      rewardType: ((promo.discount_pct ?? 0) > 0 ? "voucher_pct" : "gift") as "voucher_pct" | "gift",
      rewardLabel: promo.reward_label ?? null,
      visitThreshold: promo.trigger_at_visit ?? shop.visit_reward_threshold ?? 10,
      headerBgColor: shop.email_header_bg_color ?? shop.wallet_bg_color ?? null,
      headerLogoUrl: shop.email_header_logo_url ?? shop.wallet_logo_url ?? null,
    }).catch(console.error);
  }

  if (customer.google_wallet_object_id) {
    updateGoogleWalletPoints(
      promo.customer_id,
      promo.shop_id,
      customer.visit_count,
      shop.visit_reward_threshold
    ).catch(console.error);
  }

  return voucher;
}
