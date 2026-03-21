import { NextRequest, NextResponse } from "next/server";
import { getSupabaseServerClient, getShopId } from "@/lib/supabase/server";
import { getSupabaseAdminClient } from "@/lib/supabase/admin";
import { issueVoucherForPromo } from "@/lib/promos";

async function requireAdmin() {
  const supabase = await getSupabaseServerClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) return { user: null, error: "Non authentifié" as const };
  if ((user.app_metadata?.role ?? "seller") !== "admin")
    return { user: null, error: "Accès refusé" as const };
  return { user, error: null };
}

// GET /api/custom-promos?status=pending|approved|all
export async function GET(request: NextRequest) {
  const { user, error } = await requireAdmin();
  if (!user) return NextResponse.json({ error }, { status: 403 });

  const shopId = await getShopId();
  if (!shopId) return NextResponse.json({ error: "Boutique non configurée" }, { status: 403 });

  const status = new URL(request.url).searchParams.get("status") ?? "pending";
  const admin = getSupabaseAdminClient();

  let query = admin
    .from("custom_promo_requests")
    .select("*, customer:customers(id, first_name, last_name, email, visit_count)")
    .eq("shop_id", shopId)
    .order("created_at", { ascending: false });

  if (status !== "all") query = query.eq("status", status);

  const { data, error: dbError } = await query;
  if (dbError) return NextResponse.json({ error: "Erreur DB" }, { status: 500 });

  return NextResponse.json(data ?? []);
}

// POST /api/custom-promos — création directe par l'admin
export async function POST(request: NextRequest) {
  const { user, error } = await requireAdmin();
  if (!user) return NextResponse.json({ error }, { status: 403 });

  try {
    const body = await request.json();
    const { customerId, rewardType, discountPct, rewardLabel, triggerType, triggerAtVisit } = body;

    if (!customerId || !rewardType)
      return NextResponse.json({ error: "customerId et rewardType requis" }, { status: 400 });

    const shopId = await getShopId();
    if (!shopId) return NextResponse.json({ error: "Boutique non configurée" }, { status: 403 });

    const admin = getSupabaseAdminClient();
    const [customerRes, shopRes] = await Promise.all([
      admin.from("customers").select("*").eq("id", customerId).eq("shop_id", shopId).single(),
      admin.from("shops").select("*").eq("id", shopId).single(),
    ]);
    if (!customerRes.data) return NextResponse.json({ error: "Client introuvable" }, { status: 404 });
    if (!shopRes.data) return NextResponse.json({ error: "Boutique introuvable" }, { status: 404 });

    const isTriggerNow = triggerType !== "at_visit";

    const { data: req, error: reqError } = await admin
      .from("custom_promo_requests")
      .insert({
        shop_id: shopId,
        customer_id: customerId,
        requested_by: user.id,
        status: isTriggerNow ? "sent" : "approved",
        reward_type: rewardType,
        discount_pct: discountPct ?? 0,
        reward_label: rewardLabel ?? null,
        trigger_type: triggerType ?? "now",
        trigger_at_visit: triggerAtVisit ?? null,
        reviewed_by: user.id,
        reviewed_at: new Date().toISOString(),
      })
      .select("id")
      .single();

    if (reqError) throw reqError;

    if (isTriggerNow) {
      await issueVoucherForPromo(admin, shopRes.data, customerRes.data, {
        shop_id: shopId,
        customer_id: customerId,
        reward_type: rewardType,
        discount_pct: discountPct ?? 0,
        reward_label: rewardLabel ?? null,
        trigger_at_visit: null,
      });
    }

    return NextResponse.json({ success: true, id: req.id });
  } catch (e) {
    console.error("[POST /api/custom-promos]", e);
    return NextResponse.json({ error: "Erreur serveur" }, { status: 500 });
  }
}
