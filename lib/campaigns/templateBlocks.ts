import { getDb } from "@/lib/db/client";
import { buildEmailHtml } from "./dispatch";
import { getAppUrl } from "@/lib/utils";
import { getPlatformConfig } from "@/lib/db/superadmin";

/** Retourne le sujet configuré pour un template, ou null si non défini. */
export function getTemplateSubject(shopId: string, templateId: string): string | null {
  try {
    const db   = getDb(shopId);
    const shop = db.prepare("SELECT theme FROM shops WHERE id = ? LIMIT 1").get(shopId) as { theme: string | null } | undefined;
    if (!shop?.theme) return null;
    const theme = JSON.parse(shop.theme) as Record<string, unknown>;
    const configs = (theme.template_configs as Record<string, Record<string, unknown>>) ?? {};
    return (configs[templateId]?.subject as string) ?? null;
  } catch { return null; }
}

/**
 * Récupère les blocs d'un template et les rend en HTML email.
 * Retourne null si aucun bloc configuré (le cron peut alors utiliser son template par défaut).
 */
export async function renderTemplateBlockEmail(
  shopId: string,
  templateId: string,
  vars: {
    firstName?: string;
    shopName: string;
    points?: string;
    visitCount?: string;
    reward?: string;
    unsubscribeUrl?: string;
    optinToken?: string;
    appUrl?: string;
  }
): Promise<string | null> {
  const db = getDb(shopId);
  const appUrl = (vars.appUrl ?? getAppUrl()).replace(/\/$/, "");

  const shop = db.prepare("SELECT * FROM shops WHERE id = ? LIMIT 1").get(shopId) as any;
  if (!shop) return null;

  let theme: Record<string, unknown> = {};
  try { if (shop.theme) theme = JSON.parse(shop.theme); } catch { /* ignore */ }
  const configs = ((theme.template_configs as Record<string, Record<string, unknown>>) ?? {});
  const templateConfig = configs[templateId];

  if (!templateConfig || templateConfig.emailMode !== "blocks") return null;

  const blocks = templateConfig.blocks as unknown[] | null;
  if (!blocks?.length) return null;

  const shopName = (shop.name as string) ?? vars.shopName;

  const fullVars = {
    firstName: vars.firstName ?? "",
    shopName,
    points: vars.points ?? "0",
    visitCount: vars.visitCount ?? "0",
    reward: vars.reward ?? "",
    unsubscribeUrl: vars.unsubscribeUrl ?? `${appUrl}/unsubscribe`,
    optinToken: vars.optinToken ?? "",
    storeAddress: (theme.store_address as string) ?? "",
    storePhone:   (theme.store_phone   as string) ?? "",
    storeHours:   (theme.store_hours   as string) ?? "",
    storeMapUrl:  (theme.store_map_url as string) ?? "",
  };

  const rawLogoUrl = getPlatformConfig("recurrence_logo_url") ?? undefined;
  const platformLogoUrl = rawLogoUrl
    ? (rawLogoUrl.startsWith("http") ? rawLogoUrl : `${appUrl}${rawLogoUrl.startsWith("/") ? "" : "/"}${rawLogoUrl}`)
    : undefined;

  return buildEmailHtml(blocks as Parameters<typeof buildEmailHtml>[0], shopName, fullVars, appUrl, platformLogoUrl)
    .replace(/\{unsubscribeUrl\}/g, fullVars.unsubscribeUrl);
}
