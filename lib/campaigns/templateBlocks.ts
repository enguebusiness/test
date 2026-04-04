import { getSupabaseAdminClient } from "@/lib/supabase/admin";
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
  const admin = getSupabaseAdminClient();
  const appUrl = (process.env.NEXT_PUBLIC_APP_URL ?? "").replace(/\/$/, "");

  const { data: shop } = await admin
    .from("shops")
    .select("template_configs, name")
    .eq("id", shopId)
    .single();

  if (!shop) return null;

  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  const s = shop as any;
  const configs = (s.template_configs ?? {}) as Record<string, Record<string, unknown>>;
  const templateConfig = configs[templateId];

  if (!templateConfig || templateConfig.emailMode !== "blocks") return null;

  const blocks = templateConfig.blocks as unknown[] | null;
  if (!blocks?.length) return null;

  const shopName = (s.name as string) ?? vars.shopName;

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
