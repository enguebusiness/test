import { Resend } from "resend";
import { getDb } from "@/lib/db/client";
import { render } from "@react-email/render";
import { renderTemplateBlockEmail, getTemplateSubject } from "@/lib/campaigns/templateBlocks";
import { WelcomeEmail } from "@/emails/WelcomeEmail";
import { VoucherEmail } from "@/emails/VoucherEmail";
import { MonthlyReportEmail } from "@/emails/MonthlyReportEmail";
import { ShopInvitationEmail } from "@/emails/ShopInvitationEmail";
import { AppointmentConfirmEmail } from "@/emails/AppointmentConfirmEmail";
import { AppointmentRescheduledEmail } from "@/emails/AppointmentRescheduledEmail";
import { AppointmentReminderEmail } from "@/emails/AppointmentReminderEmail";
import { GroomingReengagementEmail } from "@/emails/GroomingReengagementEmail";
import { NewBookingEmail } from "@/emails/NewBookingEmail";
import { BreedReminderEmail } from "@/emails/BreedReminderEmail";
import { PostSessionEmail } from "@/emails/PostSessionEmail";
import { ConsumableReminderEmail } from "@/emails/ConsumableReminderEmail";
import { PetBirthdayEmail } from "@/emails/PetBirthdayEmail";
import { ReferralInviteEmail } from "@/emails/ReferralInviteEmail";
import { ReferralRewardEmail } from "@/emails/ReferralRewardEmail";
import { ReferralWelcomeEmail } from "@/emails/ReferralWelcomeEmail";
import { SubscriptionRebookEmail } from "@/emails/SubscriptionRebookEmail";

// Lazy-init : évite l'erreur au build (RESEND_API_KEY non défini hors runtime)
function getResend() {
  return new Resend(process.env.RESEND_API_KEY ?? "");
}
function buildFrom(displayName: string) {
  const email = process.env.RESEND_FROM_EMAIL ?? "noreply@hooklab.eu";
  const name = (displayName ?? "").trim();
  if (!name) return email;
  // Always quote the display name to handle special characters (accents, commas…)
  return `"${name.replace(/"/g, "'")}" <${email}>`;
}

interface WelcomeEmailParams {
  to: string;
  firstName: string;
  shopName: string;
  optinToken: string;
  appUrl: string;
  shopId?: string;
  customerId?: string;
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
  const appUrl = (params.appUrl ?? "").replace(/\/$/, "");
  let html: string | null = null;
  let subject = `Bienvenue chez ${params.shopName} — Votre carte de fidélité`;

  // Essaie le template défini dans Scénarios automatiques
  if (params.shopId) {
    html = await renderTemplateBlockEmail(params.shopId, "welcome", {
      firstName: params.firstName,
      shopName: params.shopName,
      unsubscribeUrl: `${appUrl}/unsubscribe?token=${params.optinToken}`,
      optinToken: params.optinToken,
      appUrl,
    }).catch(() => null);

    if (html) {
      const tmplSubject = getTemplateSubject(params.shopId, "welcome");
      if (tmplSubject) {
        subject = tmplSubject
          .replace(/\{shopName\}/g, params.shopName)
          .replace(/\{firstName\}/g, params.firstName);
      }
    }
  }

  // Fallback : template React par défaut
  if (!html) {
    html = await render(
      WelcomeEmail({
        firstName: params.firstName,
        shopName: params.shopName,
        optinToken: params.optinToken,
        appUrl,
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
  }

  const result = await getResend().emails.send({
    from: buildFrom(params.shopName),
    to: params.to,
    subject,
    html,
  });

  // Trace l'envoi si customerId + shopId fournis
  if (params.shopId && params.customerId && !result.error) {
    try {
      getDb(params.shopId)
        .prepare("UPDATE customers SET welcome_email_sent_at = ? WHERE id = ? AND shop_id = ?")
        .run(new Date().toISOString(), params.customerId, params.shopId);
    } catch { /* non-bloquant */ }
  }

  return result;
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

// ─── Grooming: confirmation RDV ──────────────────────────────────────────────

export async function sendAppointmentConfirmEmail(params: {
  to: string; firstName: string; shopName: string;
  petName?: string | null; service?: string | null;
  dateLabel: string; durationLabel: string; shopAddress?: string | null;
  modificationToken?: string; shopSlug?: string;
  unsubscribeUrl?: string | null;
  headerBgColor?: string | null; headerLogoUrl?: string | null; headerBannerUrl?: string | null;
}) {
  const html = await render(AppointmentConfirmEmail(params));
  return getResend().emails.send({
    from: buildFrom(params.shopName),
    to: params.to,
    subject: `✅ RDV confirmé — ${params.dateLabel} chez ${params.shopName}`,
    html,
  });
}

// ─── Grooming: RDV déplacé (notification de modification) ───────────────────

export async function sendAppointmentRescheduledEmail(params: {
  to: string; firstName: string; shopName: string;
  petName?: string | null; service?: string | null;
  dateLabel: string; durationLabel: string; shopAddress?: string | null;
  unsubscribeUrl?: string | null;
  headerBgColor?: string | null; headerLogoUrl?: string | null; headerBannerUrl?: string | null;
}) {
  const html = await render(AppointmentRescheduledEmail(params));
  return getResend().emails.send({
    from: buildFrom(params.shopName),
    to: params.to,
    subject: `📅 RDV déplacé — ${params.dateLabel} chez ${params.shopName}`,
    html,
  });
}

// ─── Grooming: rappel J-1 ────────────────────────────────────────────────────

export async function sendAppointmentReminderEmail(params: {
  to: string; firstName: string; shopName: string;
  petName?: string | null; service?: string | null;
  dateLabel: string; timeLabel: string; shopAddress?: string | null;
  rebookingPhone?: string | null; unsubscribeUrl?: string | null;
  headerBgColor?: string | null; headerLogoUrl?: string | null; headerBannerUrl?: string | null;
}) {
  const html = await render(AppointmentReminderEmail(params));
  return getResend().emails.send({
    from: buildFrom(params.shopName),
    to: params.to,
    subject: `🔔 Rappel : votre RDV demain à ${params.timeLabel} chez ${params.shopName}`,
    html,
  });
}

// ─── Grooming: re-engagement absence ─────────────────────────────────────────

export async function sendGroomingReengagementEmail(params: {
  to: string; firstName: string; shopName: string;
  petName?: string | null; daysSinceLast: number; bookingUrl?: string | null;
  rebookingPhone?: string | null; unsubscribeUrl?: string | null;
  headerBgColor?: string | null; headerLogoUrl?: string | null; headerBannerUrl?: string | null;
}) {
  const html = await render(GroomingReengagementEmail(params));
  return getResend().emails.send({
    from: buildFrom(params.shopName),
    to: params.to,
    subject: `🐾 ${params.petName ?? "Votre compagnon"} attend son prochain toilettage !`,
    html,
  });
}

// ─── Grooming: nouvelle réservation (notif propriétaire) ─────────────────────

export async function sendNewBookingEmail(params: {
  to: string; shopName: string; firstName: string; lastName: string | null;
  petName: string | null; service: string | null;
  dateLabel: string; durationLabel: string; notes: string | null;
}) {
  const html = await render(NewBookingEmail(params));
  return getResend().emails.send({
    from: buildFrom(params.shopName),
    to: params.to,
    subject: `📅 Nouvelle réservation — ${[params.firstName, params.lastName].filter(Boolean).join(" ")} le ${params.dateLabel}`,
    html,
  });
}

// ─── Grooming: rappels préventifs par race ────────────────────────────────────

export async function sendBreedReminderEmail(params: {
  to: string; shopName: string;
  pets: Array<{ petName: string; breed: string | null; ownerName: string; daysSinceLast: number; idealFrequency: number }>;
}) {
  const html = await render(BreedReminderEmail({ shopName: params.shopName, pets: params.pets }));
  return getResend().emails.send({
    from: buildFrom(params.shopName),
    to: params.to,
    subject: `🐾 ${params.pets.length} chien${params.pets.length > 1 ? "s" : ""} à relancer cette semaine — ${params.shopName}`,
    html,
  });
}

// ─── Grooming: compte-rendu post-séance ──────────────────────────────────────

export async function sendPostSessionEmail(params: {
  to: string;
  firstName: string;
  shopName: string;
  petName?: string | null;
  sessionPhotoUrl?: string | null;
  sessionPhotoBeforeUrl?: string | null;
  recommendedProducts?: Array<{ name: string; photoUrl?: string | null; description?: string | null }>;
  soldProducts?: Array<{ name: string; photoUrl?: string | null }>;
  customSubject?: string | null;
  customMessage?: string | null;
  referralUrl?: string | null;
  referralRewardDescription?: string | null;
  unsubscribeUrl?: string | null;
  pointsEarned?: number | null;
  pointsBalance?: number | null;
  loyaltyRewards?: Array<{ name: string; pointsCost: number }> | null;
  rebookingUrl?: string | null;
  rebookingPhone?: string | null;
  headerBgColor?: string | null;
  headerLogoUrl?: string | null;
  headerBannerUrl?: string | null;
}) {
  const petLabel = params.petName ?? "votre compagnon";
  const subject = params.customSubject
    ? params.customSubject
        .replace(/\{firstName\}/g, params.firstName ?? "")
        .replace(/\{petName\}/g, petLabel)
        .replace(/\{shopName\}/g, params.shopName)
    : `Compte-rendu de la séance de ${petLabel} chez ${params.shopName}`;

  const html = await render(PostSessionEmail(params));
  return getResend().emails.send({
    from: buildFrom(params.shopName),
    to: params.to,
    subject,
    html,
  });
}

// ─── Grooming: rappel consommable ────────────────────────────────────────────

export async function sendConsumableReminderEmail(params: {
  to: string;
  firstName: string;
  shopName: string;
  petName?: string | null;
  recommendedProducts?: Array<{ name: string; photoUrl?: string | null }>;
  customSubject?: string | null;
  customMessage?: string | null;
  unsubscribeUrl?: string | null;
  rebookingPhone?: string | null;
  headerBgColor?: string | null;
  headerLogoUrl?: string | null;
  headerBannerUrl?: string | null;
}) {
  const petLabel = params.petName ?? "votre compagnon";
  const subject = params.customSubject
    ? params.customSubject
        .replace(/\{firstName\}/g, params.firstName ?? "")
        .replace(/\{petName\}/g, petLabel)
        .replace(/\{shopName\}/g, params.shopName)
    : `Il est peut-être temps de racheter les produits de ${petLabel}`;

  const html = await render(ConsumableReminderEmail(params));
  return getResend().emails.send({
    from: buildFrom(params.shopName),
    to: params.to,
    subject,
    html,
  });
}

// ─── Grooming: anniversaire animal ───────────────────────────────────────────

export async function sendPetBirthdayEmail(params: {
  to: string;
  firstName: string;
  shopName: string;
  petName: string;
  petAge?: number | null;
  customSubject?: string | null;
  customMessage?: string | null;
  rebookingPhone?: string | null;
  unsubscribeUrl?: string | null;
  headerBgColor?: string | null;
  headerLogoUrl?: string | null;
  headerBannerUrl?: string | null;
}) {
  const subject = params.customSubject
    ? params.customSubject
        .replace(/\{firstName\}/g, params.firstName ?? "")
        .replace(/\{petName\}/g, params.petName)
        .replace(/\{shopName\}/g, params.shopName)
        .replace(/\{petAge\}/g, params.petAge != null ? String(params.petAge) : "")
    : `🎂 Joyeux anniversaire ${params.petName} !`;

  const html = await render(PetBirthdayEmail(params));
  return getResend().emails.send({
    from: buildFrom(params.shopName),
    to: params.to,
    subject,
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

// ─── Parrainage client : invitation ──────────────────────────────────────────

export async function sendReferralInviteEmail(params: {
  to: string; firstName: string; shopName: string;
  referralUrl: string; rewardDescription: string;
}) {
  const html = await render(ReferralInviteEmail(params));
  return getResend().emails.send({
    from: buildFrom(params.shopName),
    to: params.to,
    subject: `🎁 ${params.firstName}, parrainez vos amies et gagnez ${params.rewardDescription}`,
    html,
  });
}

// ─── Abonnement : rappel rebook après séance ──────────────────────────────────

export async function sendSubscriptionRebookEmail(params: {
  to: string; firstName: string; shopName: string;
  petName?: string | null; intervalWeeks: number; bookingUrl: string;
  unsubscribeUrl?: string | null;
}) {
  const html = await render(SubscriptionRebookEmail(params));
  return getResend().emails.send({
    from: buildFrom(params.shopName),
    to: params.to,
    subject: `🐾 Prenez le prochain RDV de ${params.petName ?? "votre compagnon"} — ${params.shopName}`,
    html,
  });
}

// ─── Parrainage client : récompense débloquée ─────────────────────────────────

export async function sendReferralWelcomeEmail(params: {
  to: string; firstName: string; shopName: string;
  referrerFirstName: string; rewardDescription: string;
}) {
  const html = await render(ReferralWelcomeEmail(params));
  return getResend().emails.send({
    from: buildFrom(params.shopName),
    to: params.to,
    subject: `🎁 ${params.referrerFirstName} vous a offert un cadeau chez ${params.shopName}`,
    html,
  });
}

export async function sendReferralRewardEmail(params: {
  to: string; firstName: string; shopName: string;
  rewardDescription: string; referredFirstName: string;
}) {
  const html = await render(ReferralRewardEmail(params));
  return getResend().emails.send({
    from: buildFrom(params.shopName),
    to: params.to,
    subject: `🎉 Votre parrainage a fonctionné — ${params.rewardDescription} vous attend !`,
    html,
  });
}
