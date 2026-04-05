import { getDb } from "@/lib/db/client";
import { buildEmailHtml } from "./dispatch";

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
  }
): Promise<string | null> {
  const db = getDb(shopId);
  const appUrl = (process.env.NEXT_PUBLIC_APP_URL ?? "").replace(/\/$/, "");

  const shop = db.prepare("SELECT * FROM shops WHERE id = ? LIMIT 1").get(shopId) as any;
  if (!shop) return null;

  const configs = (JSON.parse(shop.template_configs || "null") ?? {}) as Record<string, Record<string, unknown>>;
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
  };

  return buildEmailHtml(blocks as Parameters<typeof buildEmailHtml>[0], shopName, fullVars, appUrl)
    .replace(/\{unsubscribeUrl\}/g, fullVars.unsubscribeUrl);
}
