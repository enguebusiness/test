import { NextRequest, NextResponse } from "next/server";
import { getSupabaseServerClient, getShopId } from "@/lib/supabase/server";
import { getSupabaseAdminClient } from "@/lib/supabase/admin";

async function requireAdmin() {
  const supabase = await getSupabaseServerClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user || user.app_metadata?.role !== "admin") return null;
  const shopId = await getShopId();
  return shopId ? { shopId } : null;
}

/** GET /api/admin/automations — retourne la config + stats basiques */
export async function GET() {
  const ctx = await requireAdmin();
  if (!ctx) return NextResponse.json({ error: "Non autorisé" }, { status: 403 });

  const admin = getSupabaseAdminClient();

  const [configRes, inactiveRes, birthdayRes] = await Promise.all([
    admin.from("automation_configs").select("*").eq("shop_id", ctx.shopId).maybeSingle(),
    // Clientes avec last_visit_at > 30 jours et visit_count > 0
    admin
      .from("customers")
      .select("id", { count: "exact", head: true })
      .eq("shop_id", ctx.shopId)
      .eq("opted_in", true)
      .is("unsubscribed_at", null)
      .gt("visit_count", 0)
      .lt("last_visit_at", new Date(Date.now() - 30 * 864e5).toISOString()),
    // Clientes avec anniversaire ce mois-ci
    admin
      .from("customers")
      .select("id", { count: "exact", head: true })
      .eq("shop_id", ctx.shopId)
      .not("birth_date", "is", null),
  ]);

  return NextResponse.json({
    config: configRes.data,
    stats: {
      inactiveCount: inactiveRes.count ?? 0,
      withBirthdateCount: birthdayRes.count ?? 0,
    },
  });
}

/** PUT /api/admin/automations — upsert config */
export async function PUT(request: NextRequest) {
  const ctx = await requireAdmin();
  if (!ctx) return NextResponse.json({ error: "Non autorisé" }, { status: 403 });

  const body = await request.json();
  const admin = getSupabaseAdminClient();

  const { data, error } = await admin
    .from("automation_configs")
    .upsert({ shop_id: ctx.shopId, ...body, updated_at: new Date().toISOString() })
    .select()
    .single();

  if (error) return NextResponse.json({ error: error.message }, { status: 500 });
  return NextResponse.json(data);
}
