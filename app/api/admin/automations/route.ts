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

  const shopRes = await admin.from("shops").select("shop_type, referral_enabled, referral_referrer_reward, referral_referee_reward").eq("id", ctx.shopId).single();

  const [configRes, inactiveRes, birthdayRes, pushSubsRes] = await Promise.all([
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
    // Clientes avec date d'anniversaire (jour + mois uniquement)
    admin
      .from("customers")
      .select("id", { count: "exact", head: true })
      .eq("shop_id", ctx.shopId)
      .not("birth_month_day", "is", null),
    // Clientes avec au moins un canal push actif (wallet Apple, Google ou push web)
    admin
      .from("customers")
      .select("id", { count: "exact", head: true })
      .eq("shop_id", ctx.shopId)
      .eq("opted_in", true)
      .is("unsubscribed_at", null)
      .or("apple_push_token.not.is.null,google_wallet_object_id.not.is.null"),
  ]);

  // Clientes avec push web (push_subscriptions) — count distinct via count head
  const { count: pushWebCount } = await admin
    .from("push_subscriptions")
    .select("customer_id", { count: "exact", head: true })
    .eq("shop_id", ctx.shopId);

  const walletPushCount = pushSubsRes.count ?? 0;

  const shopData = shopRes.data as any;
  return NextResponse.json({
    config: configRes.data,
    shopType: shopData?.shop_type ?? "retail",
    referral: {
      referral_enabled:         shopData?.referral_enabled ?? false,
      referral_referrer_reward: shopData?.referral_referrer_reward ?? "",
      referral_referee_reward:  shopData?.referral_referee_reward ?? "",
    },
    stats: {
      inactiveCount: inactiveRes.count ?? 0,
      withBirthdateCount: birthdayRes.count ?? 0,
      // Segment push = wallet (Apple/Google) + push web (dédupliqué, approximatif)
      pushSegmentCount: Math.max(walletPushCount, pushWebCount ?? 0),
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
