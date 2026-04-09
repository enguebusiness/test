import { getAppUrl } from "@/lib/utils";
import { NextRequest, NextResponse } from "next/server";
import { Resend } from "resend";
import { requireAdmin } from "@/lib/auth-guards";
import { getDb } from "@/lib/db/client";
import { shopKey, decryptRow } from "@/lib/db/crypto";
import type { TemplateConfig, LoyaltyTier } from "@/app/(admin)/modeles/TemplateEditor";
import { buildEmailHtml as buildBlocksEmailHtml } from "@/lib/campaigns/dispatch";

function getResend() {
  return new Resend(process.env.RESEND_API_KEY ?? "");
}
function buildFrom(displayName: string) {
  const email = process.env.RESEND_FROM_EMAIL ?? "noreply@hooklab.eu";
  const name = (displayName ?? "").trim();
  if (!name) return email;
  return `"${name.replace(/"/g, "'")}" <${email}>`;
}

function unicodeBar(current: number, next: number, width = 8): string {
  if (next <= 0) return "■".repeat(width);
  const filled = Math.min(Math.round((current / next) * width), width);
  return "■".repeat(filled) + "□".repeat(width - filled);
}

function injectVars(text: string, vars: Record<string, string>): string {
  return text
    .replace(/\{firstName\}/g, vars.firstName ?? "Marie")
    .replace(/\{petName\}/g, vars.petName ?? "Luna")
    .replace(/\{shopName\}/g, vars.shopName ?? "Ma Boutique")
    .replace(/\{points\}/g, vars.points ?? "120")
    .replace(/\{reward\}/g, vars.reward ?? "Shampooing offert")
    .replace(/\{daysSince\}/g, vars.daysSince ?? "45");
}

/** Convertit un chemin relatif en URL absolue pour les emails. */
function toAbsoluteUrl(url: string): string {
  if (!url) return "";
  if (url.startsWith("http://") || url.startsWith("https://")) return url;
  const base = getAppUrl();
  return base ? `${base}${url}` : url;
}

function buildEmailHtml(config: TemplateConfig, shopName: string, shopTiers: LoyaltyTier[]): string {
  const primary = config.primaryColor ?? "#5865F2";
  const logoUrl = toAbsoluteUrl(config.logoUrl ?? "");
  const bannerUrl = toAbsoluteUrl(config.bannerUrl ?? "");
  const radius = `${config.ctaBorderRadius ?? "8"}px`;

  const vars = { firstName: "Marie", petName: "Luna", shopName, points: "120", reward: "Shampooing offert", daysSince: "45" };
  const body = injectVars(config.message ?? "", vars);
  const subject = injectVars(config.subject ?? config.name, vars);
  const ctaLabel = config.ctaLabel ?? "Voir mes avantages";
  const ctaUrl = config.ctaUrl ?? "#";

  const currentPoints = 120;
  const sortedTiers = [...shopTiers].sort((a, b) => a.points_cost - b.points_cost);
  const unlockedTier = [...sortedTiers].reverse().find(t => t.points_cost <= currentPoints);
  const nextTier = sortedTiers.find(t => t.points_cost > currentPoints);
  const bar = nextTier ? unicodeBar(currentPoints, nextTier.points_cost) : "■■■■■■■■";
  const ptsToNext = nextTier ? nextTier.points_cost - currentPoints : 0;

  const bannerSection = bannerUrl ? `
    <tr>
      <td style="padding:0;line-height:0;">
        <img src="${bannerUrl}" alt="" width="600" style="display:block;width:100%;height:auto;" />
      </td>
    </tr>` : "";

  const headerSection = (config.headerEnabled ?? true) ? `
    <tr>
      <td align="center" bgcolor="${bannerUrl ? "transparent" : primary}" style="padding: ${bannerUrl ? "12px" : "28px"} 24px;">
        ${logoUrl ? `<img src="${logoUrl}" alt="${shopName}" width="120" height="40" style="display:block;max-height:40px;object-fit:contain;" />` : ""}
        ${!bannerUrl ? `<p style="margin:${logoUrl ? "12px" : "0"} 0 0;font-family:Arial,sans-serif;font-size:20px;font-weight:700;color:#ffffff;">
          ${config.headerTitle ? injectVars(config.headerTitle, vars) : shopName}
        </p>` : ""}
      </td>
    </tr>` : "";

  const bodySection = (config.bodyEnabled ?? true) ? `
    <tr>
      <td style="padding: 28px 24px 0; font-family: Arial, sans-serif; font-size: 15px; line-height: 1.6; color: #1c1c1e;">
        <p style="margin: 0 0 16px; font-size: 16px; font-weight: 700;">Bonjour Marie !</p>
        <p style="margin: 0; white-space: pre-line;">${body.replace(/\n/g, "<br/>")}</p>
      </td>
    </tr>` : "";

  const offerSection = config.offerValue ? `
    <tr>
      <td style="padding: 16px 24px 0;">
        <table cellpadding="0" cellspacing="0" width="100%"><tr>
          <td style="background:#f0fdf4;border:1px solid #bbf7d0;border-radius:10px;padding:14px 16px;font-family:Arial,sans-serif;">
            <p style="margin:0;font-size:14px;font-weight:700;color:#15803d;">
              🎁 ${config.offerValue}${config.offerValidityDays ? ` &nbsp;·&nbsp; Valable ${config.offerValidityDays} jours` : ""}
            </p>
          </td>
        </tr></table>
      </td>
    </tr>` : "";

  const unlockedBadge = unlockedTier ? `
    <tr>
      <td style="padding: 12px 24px 0;">
        <table cellpadding="0" cellspacing="0" width="100%"><tr>
          <td style="background:#fffbeb;border:1px solid #fde68a;border-radius:10px;padding:12px 16px;font-family:Arial,sans-serif;">
            <p style="margin:0;font-size:13px;font-weight:700;color:#92400e;">✅ ${unlockedTier.name} DISPONIBLE</p>
          </td>
        </tr></table>
      </td>
    </tr>` : "";

  const ctaSection = (config.ctaEnabled ?? true) && ctaLabel ? `
    <tr>
      <td align="center" style="padding: 24px 24px 0;">
        <a href="${ctaUrl}" style="display:inline-block;background:${primary};color:#ffffff;font-family:Arial,sans-serif;font-size:14px;font-weight:700;text-decoration:none;padding:14px 32px;border-radius:${radius};">
          ${ctaLabel}
        </a>
      </td>
    </tr>` : "";

  const tiersSection = (config.tiersEnabled ?? false) && sortedTiers.length > 0 ? `
    <tr>
      <td style="padding: 24px 24px 0;">
        <p style="margin: 0 0 10px; font-family: Arial, sans-serif; font-size: 11px; font-weight: 700; letter-spacing: 0.08em; color: #8e8e93; text-transform: uppercase;">Programme fidélité</p>
        <table cellpadding="0" cellspacing="0" width="100%" style="border-collapse: collapse;">
          ${sortedTiers.map(tier => `
          <tr>
            <td style="padding: 8px 0; border-bottom: 1px solid #f2f2f7; font-family: Arial, sans-serif; font-size: 13px; color: ${tier.points_cost <= currentPoints ? "#15803d" : "#1c1c1e"};">
              ${tier.points_cost <= currentPoints ? "✅ " : ""}${tier.name}
            </td>
            <td align="right" style="padding: 8px 0; border-bottom: 1px solid #f2f2f7; font-family: Arial, sans-serif; font-size: 12px; color: #8e8e93;">${tier.points_cost} pts</td>
          </tr>`).join("")}
          ${nextTier ? `
          <tr>
            <td colspan="2" style="padding: 10px 0 0; font-family: monospace; font-size: 14px; color: ${primary};">
              ${bar} <span style="font-family:Arial,sans-serif;font-size:11px;color:#8e8e93;">${ptsToNext} pts avant « ${nextTier.name} »</span>
            </td>
          </tr>` : ""}
        </table>
      </td>
    </tr>` : "";

  return `<!DOCTYPE html>
<html lang="fr">
<head><meta charset="UTF-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>${subject}</title><meta name="color-scheme" content="light"><meta name="supported-color-schemes" content="light"><style>:root{color-scheme:light}</style></head>
<body style="margin:0;padding:0;background:#f5f5f5;color-scheme:light;">
  <table cellpadding="0" cellspacing="0" width="100%" style="background:#f5f5f5;padding:20px 0;">
    <tr><td align="center">
      <table cellpadding="0" cellspacing="0" width="100%" style="max-width:600px;background:#ffffff;border-radius:12px;overflow:hidden;box-shadow:0 2px 8px rgba(0,0,0,0.08);">
        ${bannerSection}
        ${headerSection}
        ${bodySection}
        ${offerSection}
        ${unlockedBadge}
        ${ctaSection}
        ${tiersSection}
        <tr>
          <td style="padding: 28px 24px; text-align: center;">
            <p style="margin: 0; font-family: Arial, sans-serif; font-size: 11px; color: #aeaeb2;">
              Vous recevez ce message car vous êtes client(e) de ${shopName}.<br/>
              <a href="#" style="color: #aeaeb2;">Se désabonner</a>
            </p>
          </td>
        </tr>
      </table>
    </td></tr>
  </table>
</body>
</html>`;
}

/**
 * POST /api/admin/test-campaign-email
 * Body: { config: TemplateConfig, shopTiers: LoyaltyTier[], sendTo?: string }
 */
export async function POST(request: NextRequest) {
  const { error: authError, ctx } = await requireAdmin();
  if (authError) return authError;
  const { shopId, userId } = ctx!;

  const body = await request.json() as { config: TemplateConfig; shopTiers?: LoyaltyTier[]; sendTo?: string };
  if (!body.config) return NextResponse.json({ error: "config requis" }, { status: 400 });

  const db = getDb(shopId);
  const key = shopKey(shopId);

  const shopRow = db.prepare("SELECT name FROM shops WHERE id = ?").get(shopId) as any;
  const shopName = shopRow?.name ?? "Ma Boutique";

  // Use provided shopTiers or fetch from DB
  let tiers: LoyaltyTier[] = body.shopTiers ?? [];
  if (tiers.length === 0) {
    const rewardsData = db
      .prepare(
        "SELECT id, name, points_cost FROM loyalty_rewards WHERE shop_id = ? AND active = 1 ORDER BY points_cost ASC"
      )
      .all(shopId) as any[];
    tiers = rewardsData;
  }

  // Récupérer l'email de l'admin pour l'envoi de test
  const userRow = db.prepare("SELECT email FROM admin_users WHERE id = ? AND shop_id = ?").get(userId, shopId) as any;
  const adminEmail = userRow ? decryptRow(userRow, key, ["email"]).email : null;

  const recipient = body.sendTo?.trim() || adminEmail || "";
  if (!recipient) {
    return NextResponse.json({ error: "Email destinataire introuvable" }, { status: 400 });
  }

  const subject = `[TEST] ${body.config.subject || body.config.name}`;
  const appUrl = getAppUrl();

  // Mode blocs : utiliser le renderer partagé de dispatch.ts
  let html: string;
  if (body.config.emailMode === "blocks" && (body.config.blocks as unknown[])?.length) {
    const vars = { firstName: "Marie", shopName, points: "120", visitCount: "1", reward: "Shampooing offert", unsubscribeUrl: `${appUrl}/unsubscribe` };
    html = buildBlocksEmailHtml(body.config.blocks as unknown as Parameters<typeof buildBlocksEmailHtml>[0], shopName, vars, appUrl)
      .replace(/\{unsubscribeUrl\}/g, vars.unsubscribeUrl);
  } else {
    html = buildEmailHtml(body.config, shopName, tiers);
  }

  try {
    await getResend().emails.send({
      from: buildFrom(shopName),
      to: recipient,
      subject,
      html,
    });
    return NextResponse.json({ sent: true, to: recipient });
  } catch (e) {
    console.error("[test-campaign-email]", e);
    return NextResponse.json({ error: String(e) }, { status: 500 });
  }
}
