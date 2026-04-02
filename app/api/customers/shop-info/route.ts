import { NextRequest, NextResponse } from "next/server";
import { getSupabaseAdminClient } from "@/lib/supabase/admin";
import { verifyOptinToken } from "@/lib/utils";

/**
 * GET /api/customers/shop-info?token=xxx
 * Retourne les données de design et programme de la boutique associée au token.
 * Inclut les paliers de points fidélité et le solde du client.
 */
export async function GET(request: NextRequest) {
  const token = request.nextUrl.searchParams.get("token");
  if (!token) return NextResponse.json({ error: "Token manquant" }, { status: 400 });

  const payload = await verifyOptinToken(token, process.env.OPTIN_SECRET ?? "fallback-secret");
  if (!payload) return NextResponse.json({ error: "Token invalide ou expiré" }, { status: 401 });

  const admin = getSupabaseAdminClient();

  const [shopRes, customerRes, rewardsRes] = await Promise.all([
    admin
      .from("shops")
      .select("name, wallet_bg_color, wallet_logo_url, email_header_bg_color, email_header_logo_url, visit_reward_threshold, visit_reward_discount_pct, reward_type, reward_label, reward_amount_euros, reward_min_purchase_euros")
      .eq("id", payload.shopId)
      .single(),
    admin
      .from("customers")
      .select("points_balance")
      .eq("shop_id", payload.shopId)
      .eq("email", payload.email)
      .maybeSingle(),
    (admin as any)
      .from("loyalty_rewards")
      .select("id, name, points_cost")
      .eq("shop_id", payload.shopId)
      .eq("active", true)
      .order("points_cost", { ascending: true }),
  ]);

  if (shopRes.error || !shopRes.data) {
    return NextResponse.json({ error: "Boutique introuvable" }, { status: 404 });
  }

  const s = shopRes.data as any;
  const pointsBalance = (customerRes.data as any)?.points_balance ?? 0;
  const loyaltyRewards = (rewardsRes.data ?? []).map((r: any) => ({
    id: r.id,
    name: r.name,
    pointsCost: r.points_cost,
  }));

  return NextResponse.json({
    shopName:               s.name,
    brandColor:             s.email_header_bg_color ?? s.wallet_bg_color ?? "#1a1a2e",
    logoUrl:                s.email_header_logo_url ?? s.wallet_logo_url ?? null,
    visitThreshold:         s.visit_reward_threshold ?? 10,
    discountPct:            s.visit_reward_discount_pct ?? 20,
    rewardType:             s.reward_type ?? "voucher_pct",
    rewardLabel:            s.reward_label ?? null,
    rewardAmountEuros:      s.reward_amount_euros ?? null,
    rewardMinPurchaseEuros: s.reward_min_purchase_euros ?? null,
    pointsBalance,
    loyaltyRewards,
  });
}
