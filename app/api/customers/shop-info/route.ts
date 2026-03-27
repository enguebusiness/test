import { NextRequest, NextResponse } from "next/server";
import { getSupabaseAdminClient } from "@/lib/supabase/admin";
import { verifyOptinToken } from "@/lib/utils";

/**
 * GET /api/customers/shop-info?token=xxx
 * Retourne les données de design et programme de la boutique associée au token.
 * Pas besoin d'être connecté — le token signé suffit.
 */
export async function GET(request: NextRequest) {
  const token = request.nextUrl.searchParams.get("token");
  if (!token) return NextResponse.json({ error: "Token manquant" }, { status: 400 });

  const payload = await verifyOptinToken(token, process.env.OPTIN_SECRET ?? "fallback-secret");
  if (!payload) return NextResponse.json({ error: "Token invalide ou expiré" }, { status: 401 });

  const admin = getSupabaseAdminClient();
  const { data: shop, error } = await admin
    .from("shops")
    .select("name, wallet_bg_color, wallet_logo_url, email_header_bg_color, email_header_logo_url, visit_reward_threshold, visit_reward_discount_pct, reward_type, reward_label, reward_amount_euros, reward_min_purchase_euros")
    .eq("id", payload.shopId)
    .single();

  if (error || !shop) return NextResponse.json({ error: "Boutique introuvable" }, { status: 404 });

  const s = shop as any;
  return NextResponse.json({
    shopName:             s.name,
    brandColor:           s.email_header_bg_color ?? s.wallet_bg_color ?? "#1a1a2e",
    logoUrl:              s.email_header_logo_url ?? s.wallet_logo_url ?? null,
    visitThreshold:       s.visit_reward_threshold ?? 10,
    discountPct:          s.visit_reward_discount_pct ?? 20,
    rewardType:           s.reward_type ?? "voucher_pct",
    rewardLabel:          s.reward_label ?? null,
    rewardAmountEuros:    s.reward_amount_euros ?? null,
    rewardMinPurchaseEuros: s.reward_min_purchase_euros ?? null,
  });
}
