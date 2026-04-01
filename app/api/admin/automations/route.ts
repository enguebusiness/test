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

  const shopRes = await admin.from("shops").select("name, shop_type, referral_enabled, referral_referrer_reward, referral_referee_reward").eq("id", ctx.shopId).single();

  const startOfMonth = new Date();
  startOfMonth.setDate(1); startOfMonth.setHours(0, 0, 0, 0);
  const currentYear = new Date().getFullYear();

  const [configRes, inactiveRes, birthdayRes, pushSubsRes, reengagementRes, birthdayYearRes] = await Promise.all([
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
    // Réactivation envoyée ce mois
    admin
      .from("customers")
      .select("id", { count: "exact", head: true })
      .eq("shop_id", ctx.shopId)
      .gte("reengagement_sent_at", startOfMonth.toISOString()),
    // Anniversaires envoyés cette année
    admin
      .from("customers")
      .select("id", { count: "exact", head: true })
      .eq("shop_id", ctx.shopId)
      .eq("birthday_sent_year", currentYear),
  ]);

  // Clientes avec push web (push_subscriptions) — count distinct via count head
  const { count: pushWebCount } = await admin
    .from("push_subscriptions")
    .select("customer_id", { count: "exact", head: true })
    .eq("shop_id", ctx.shopId);

  // Récompenses envoyées ce mois (nouvelle colonne → as any)
  const { count: rewardSentCount } = await (admin as any)
    .from("vouchers")
    .select("id", { count: "exact", head: true })
    .eq("shop_id", ctx.shopId)
    .gte("reward_email_sent_at", startOfMonth.toISOString());

  // Retours clients via relance : envoi dans les 44 derniers jours → retour dans les 14j suivants
  const reengagementWindowStart = new Date(startOfMonth.getTime() - 14 * 864e5).toISOString();
  const { data: reengagedCustomers } = await admin
    .from("customers")
    .select("reengagement_sent_at, last_visit_at")
    .eq("shop_id", ctx.shopId)
    .gte("reengagement_sent_at", reengagementWindowStart)
    .not("last_visit_at", "is", null);

  const reengagementReturnedMonth = (reengagedCustomers ?? []).filter((c: any) => {
    if (!c.reengagement_sent_at || !c.last_visit_at) return false;
    const sentAt = new Date(c.reengagement_sent_at).getTime();
    const visitAt = new Date(c.last_visit_at).getTime();
    return visitAt >= sentAt && visitAt <= sentAt + 14 * 864e5;
  }).length;

  const walletPushCount = pushSubsRes.count ?? 0;

  const shopData = shopRes.data as any;
  return NextResponse.json({
    config: configRes.data,
    shopName: shopData?.name ?? "",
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
      reengagementSentMonth: reengagementRes.count ?? 0,
      birthdaySentYear: birthdayYearRes.count ?? 0,
      rewardUnlockedSentMonth: rewardSentCount ?? 0,
      reengagementReturnedMonth,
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
