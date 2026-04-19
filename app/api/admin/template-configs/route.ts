import { NextRequest, NextResponse } from "next/server";
import { requireAdmin } from "@/lib/auth-guards";
import { getDb } from "@/lib/db/client";

/**
 * GET /api/admin/template-configs
 * Retourne les configurations sauvegardées des templates + thème boutique.
 */
export async function GET() {
  const { error: authError, ctx } = await requireAdmin();
  if (authError) return authError;
  const { shopId } = ctx!;

  const db   = getDb(shopId);
  const shop = db.prepare(
    "SELECT name, email_header_bg_color, email_header_logo_url, theme, visit_tags, campaign_interval_days FROM shops WHERE id = ? LIMIT 1"
  ).get(shopId) as {
    name: string | null;
    email_header_bg_color: string | null;
    email_header_logo_url: string | null;
    theme: string | null;
    visit_tags: string | null;
    campaign_interval_days: number | null;
  } | undefined;

  let templateConfigs: Record<string, unknown> = {};
  let visitTags: string[] = [];

  if (shop?.theme) {
    try {
      const theme = JSON.parse(shop.theme);
      if (theme.template_configs) templateConfigs = theme.template_configs as Record<string, unknown>;
    } catch { /* ignore */ }
  }

  // visit_tags est stocké dans la colonne dédiée (shop-settings), pas dans theme
  if (shop?.visit_tags) {
    try {
      const parsed = JSON.parse(shop.visit_tags);
      if (Array.isArray(parsed)) visitTags = parsed as string[];
    } catch { /* ignore */ }
  }

  return NextResponse.json({
    templateConfigs,
    primaryColor:          shop?.email_header_bg_color ?? null,
    logoUrl:               shop?.email_header_logo_url ?? null,
    shopName:              shop?.name ?? "",
    visitTags,
    campaignIntervalDays:  shop?.campaign_interval_days ?? 21,
  });
}

/**
 * PATCH /api/admin/template-configs
 * Sauvegarde la config d'un template + optionnellement le thème global.
 * Body: { templateId, config, primaryColor?, logoUrl? }
 */
export async function PATCH(request: NextRequest) {
  const { error: authError, ctx } = await requireAdmin();
  if (authError) return authError;
  const { shopId } = ctx!;

  const body = await request.json() as {
    templateId: string;
    config: Record<string, unknown>;
    primaryColor?: string;
    logoUrl?: string;
  };

  if (!body.templateId || !body.config) {
    return NextResponse.json({ error: "templateId et config requis" }, { status: 400 });
  }

  const db   = getDb(shopId);
  const shop = db.prepare("SELECT theme, email_header_bg_color, email_header_logo_url FROM shops WHERE id = ? LIMIT 1").get(shopId) as {
    theme: string | null;
    email_header_bg_color: string | null;
    email_header_logo_url: string | null;
  } | undefined;

  let theme: Record<string, unknown> = {};
  try { if (shop?.theme) theme = JSON.parse(shop.theme); } catch { /* ignore */ }

  const current = (theme.template_configs as Record<string, unknown>) ?? {};
  theme.template_configs = { ...current, [body.templateId]: body.config };

  const setCols: string[] = ["theme = ?"];
  const params: unknown[] = [JSON.stringify(theme)];

  if (body.primaryColor !== undefined) { setCols.push("email_header_bg_color = ?"); params.push(body.primaryColor); }
  if (body.logoUrl      !== undefined) { setCols.push("email_header_logo_url = ?"); params.push(body.logoUrl); }

  params.push(shopId);
  db.prepare(`UPDATE shops SET ${setCols.join(", ")} WHERE id = ?`).run(...params);

  return NextResponse.json({ ok: true });
}
