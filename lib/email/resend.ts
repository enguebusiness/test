import { Resend } from "resend";
import { render } from "@react-email/render";
import { WelcomeEmail } from "@/emails/WelcomeEmail";
import { VoucherEmail } from "@/emails/VoucherEmail";
import { MonthlyReportEmail } from "@/emails/MonthlyReportEmail";
import { ShopInvitationEmail } from "@/emails/ShopInvitationEmail";

// Lazy-init : évite l'erreur au build (RESEND_API_KEY non défini hors runtime)
function getResend() {
  return new Resend(process.env.RESEND_API_KEY ?? "");
}
function buildFrom(displayName: string) {
  const email = process.env.RESEND_FROM_EMAIL ?? "noreply@hooklab.eu";
  return `${displayName} <${email}>`;
}

interface WelcomeEmailParams {
  to: string;
  firstName: string;
  shopName: string;
  optinToken: string;
  appUrl: string;
  visitThreshold?: number;
  discountPct?: number;
  headerBgColor?: string | null;
  headerLogoUrl?: string | null;
  rewardType?: "voucher_pct" | "gift" | "voucher_fixed";
  rewardLabel?: string | null;
  rewardAmountEuros?: number | null;
  rewardMinPurchaseEuros?: number | null;
}

export async function sendWelcomeEmail(params: WelcomeEmailParams) {
  const html = await render(
    WelcomeEmail({
      firstName: params.firstName,
      shopName: params.shopName,
      optinToken: params.optinToken,
      appUrl: params.appUrl,
      visitThreshold: params.visitThreshold,
      discountPct: params.discountPct,
      headerBgColor: params.headerBgColor,
      headerLogoUrl: params.headerLogoUrl,
      rewardType: params.rewardType,
      rewardLabel: params.rewardLabel,
      rewardAmountEuros: params.rewardAmountEuros,
      rewardMinPurchaseEuros: params.rewardMinPurchaseEuros,
    })
  );

  return getResend().emails.send({
    from: buildFrom(params.shopName),
    to: params.to,
    subject: `Bienvenue chez ${params.shopName} — Votre carte de fidélité`,
    html,
  });
}

interface VoucherEmailParams {
  to: string;
  firstName: string;
  shopName: string;
  voucherCode: string;
  discountPct: number;
  expiresAt: string;
  unsubscribeToken: string;
  appUrl: string;
  rewardType?: "voucher_pct" | "gift" | "voucher_fixed";
  rewardLabel?: string | null;
  visitThreshold?: number;
  headerBgColor?: string | null;
  headerLogoUrl?: string | null;
  rewardAmountEuros?: number | null;
  rewardMinPurchaseEuros?: number | null;
}

export async function sendVoucherEmail(params: VoucherEmailParams) {
  const isGift = params.rewardType === "gift";
  const isFixed = params.rewardType === "voucher_fixed";
  const subject = isGift
    ? `${params.shopName} — Votre récompense est disponible !`
    : isFixed
    ? `${params.shopName} — Votre bon de ${params.rewardAmountEuros ?? ""}€ est disponible !`
    : `${params.shopName} — Votre remise -${params.discountPct}% est disponible !`;

  const html = await render(
    VoucherEmail({
      firstName: params.firstName,
      shopName: params.shopName,
      voucherCode: params.voucherCode,
      discountPct: params.discountPct,
      expiresAt: params.expiresAt,
      unsubscribeToken: params.unsubscribeToken,
      appUrl: params.appUrl,
      rewardType: params.rewardType,
      rewardLabel: params.rewardLabel,
      visitThreshold: params.visitThreshold,
      headerBgColor: params.headerBgColor,
      headerLogoUrl: params.headerLogoUrl,
      rewardAmountEuros: params.rewardAmountEuros,
      rewardMinPurchaseEuros: params.rewardMinPurchaseEuros,
    })
  );

  return getResend().emails.send({
    from: buildFrom(params.shopName),
    to: params.to,
    subject,
    html,
  });
}

interface MonthlyReportParams {
  to: string;
  shopName: string;
  month: string;
  newCustomers: number;
  totalVisits: number;
  vouchersIssued: number;
  vouchersRedeemed: number;
}

interface ShopInvitationParams {
  to: string;
  shopName: string;
  registrationUrl: string;
}

export async function sendShopInvitationEmail(params: ShopInvitationParams) {
  const html = await render(
    ShopInvitationEmail({
      shopName: params.shopName,
      registrationUrl: params.registrationUrl,
    })
  );

  return getResend().emails.send({
    from: buildFrom(params.shopName),
    to: params.to,
    subject: `Votre espace ${params.shopName} est prêt — Créez votre accès`,
    html,
  });
}

export async function sendMonthlyReport(params: MonthlyReportParams) {
  const html = await render(
    MonthlyReportEmail({
      shopName: params.shopName,
      month: params.month,
      newCustomers: params.newCustomers,
      totalVisits: params.totalVisits,
      vouchersIssued: params.vouchersIssued,
      vouchersRedeemed: params.vouchersRedeemed,
    })
  );

  return getResend().emails.send({
    from: buildFrom(params.shopName),
    to: params.to,
    subject: `${params.shopName} — Rapport de fidélité ${params.month}`,
    html,
  });
}
