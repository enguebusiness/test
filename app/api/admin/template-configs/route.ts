import { NextRequest, NextResponse } from "next/server";
import { getSupabaseServerClient, getShopId } from "@/lib/supabase/server";
import { getSupabaseAdminClient } from "@/lib/supabase/admin";

/**
 * GET /api/admin/template-configs
 * Retourne les configurations sauvegardées des templates + thème boutique.
 */
export async function GET() {
  const supabase = await getSupabaseServerClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user || user.app_metadata?.role !== "admin") {
    return NextResponse.json({ error: "Non autorisé" }, { status: 403 });
  }

  const shopId = await getShopId();
  if (!shopId) return NextResponse.json({ error: "Boutique non configurée" }, { status: 403 });

  const admin = getSupabaseAdminClient();
  const { data: shop } = await admin
    .from("shops")
    .select("template_configs, email_header_bg_color, email_header_logo_url, name, visit_tags")
    .eq("id", shopId)
    .single();

  const s = shop as Record<string, unknown> | null;

  return NextResponse.json({
    templateConfigs: (s?.template_configs as Record<string, unknown>) ?? {},
    primaryColor: (s?.email_header_bg_color as string | null) ?? null,
    logoUrl: (s?.email_header_logo_url as string | null) ?? null,
    shopName: (s?.name as string | null) ?? "",
    visitTags: (s?.visit_tags as string[] | null) ?? [],
  });
}

/**
 * PATCH /api/admin/template-configs
 * Sauvegarde la config d'un template + optionnellement le thème global.
 * Body: { templateId, config, primaryColor?, logoUrl? }
 */
export async function PATCH(request: NextRequest) {
  const supabase = await getSupabaseServerClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user || user.app_metadata?.role !== "admin") {
    return NextResponse.json({ error: "Non autorisé" }, { status: 403 });
  }

  const shopId = await getShopId();
  if (!shopId) return NextResponse.json({ error: "Boutique non configurée" }, { status: 403 });

  const body = await request.json() as {
    templateId: string;
    config: Record<string, unknown>;
    primaryColor?: string;
    logoUrl?: string;
  };

  if (!body.templateId || !body.config) {
    return NextResponse.json({ error: "templateId et config requis" }, { status: 400 });
  }

  const admin = getSupabaseAdminClient();

  // Charger les configs existantes
  const { data: shop } = await admin
    .from("shops")
    .select("template_configs")
    .eq("id", shopId)
    .single();

  const current = ((shop as Record<string, unknown> | null)?.template_configs as Record<string, unknown>) ?? {};
  const updated = { ...current, [body.templateId]: body.config };

  const shopUpdates: Record<string, unknown> = { template_configs: updated };
  if (body.primaryColor !== undefined) shopUpdates.email_header_bg_color = body.primaryColor;
  if (body.logoUrl !== undefined) shopUpdates.email_header_logo_url = body.logoUrl;

  const { error } = await admin.from("shops").update(shopUpdates).eq("id", shopId);
  if (error) return NextResponse.json({ error: error.message }, { status: 500 });

  return NextResponse.json({ ok: true });
}
