import { NextRequest, NextResponse } from "next/server";
import { getSupabaseServerClient, getShopId } from "@/lib/supabase/server";
import { getSupabaseAdminClient } from "@/lib/supabase/admin";
import { issueVoucherForPromo } from "@/lib/promos";

export async function PATCH(
  request: NextRequest,
  { params }: { params: Promise<{ requestId: string }> }
) {
  const { requestId } = await params;

  const supabase = await getSupabaseServerClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) return NextResponse.json({ error: "Non authentifié" }, { status: 401 });
  if ((user.app_metadata?.role ?? "seller") !== "admin")
    return NextResponse.json({ error: "Accès refusé" }, { status: 403 });

  const shopId = await getShopId();
  if (!shopId) return NextResponse.json({ error: "Boutique non configurée" }, { status: 403 });

  try {
    const body = await request.json();
    const { action, rewardType, discountPct, rewardLabel, triggerType, triggerAtVisit } = body;

    if (!["approve", "reject"].includes(action))
      return NextResponse.json({ error: "Action invalide" }, { status: 400 });

    const admin = getSupabaseAdminClient();
    const { data: req } = await admin
      .from("custom_promo_requests")
      .select("*, customer:customers(*)")
      .eq("id", requestId)
      .eq("shop_id", shopId)
      .eq("status", "pending")
      .single();

    if (!req) return NextResponse.json({ error: "Demande introuvable" }, { status: 404 });

    if (action === "reject") {
      await admin
        .from("custom_promo_requests")
        .update({ status: "rejected", reviewed_at: new Date().toISOString(), reviewed_by: user.id })
        .eq("id", requestId);
      return NextResponse.json({ success: true });
    }

    // Approve
    if (!rewardType)
      return NextResponse.json({ error: "rewardType requis pour approuver" }, { status: 400 });

    const isTriggerNow = triggerType !== "at_visit";

    await admin
      .from("custom_promo_requests")
      .update({
        status: isTriggerNow ? "sent" : "approved",
        reward_type: rewardType,
        discount_pct: discountPct ?? 0,
        reward_label: rewardLabel ?? null,
        trigger_type: triggerType ?? "now",
        trigger_at_visit: triggerAtVisit ?? null,
        reviewed_at: new Date().toISOString(),
        reviewed_by: user.id,
      })
      .eq("id", requestId);

    if (isTriggerNow) {
      const { data: shop } = await admin.from("shops").select("*").eq("id", shopId).single();
      await issueVoucherForPromo(admin, shop, req.customer, {
        shop_id: shopId,
        customer_id: req.customer_id,
        reward_type: rewardType,
        discount_pct: discountPct ?? 0,
        reward_label: rewardLabel ?? null,
        trigger_at_visit: null,
      });
    }

    return NextResponse.json({ success: true });
  } catch (e) {
    console.error("[PATCH /api/custom-promos/[requestId]]", e);
    return NextResponse.json({ error: "Erreur serveur" }, { status: 500 });
  }
}
