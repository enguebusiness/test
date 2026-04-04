import { NextRequest, NextResponse } from "next/server";
import { getSupabaseServerClient, getShopId } from "@/lib/supabase/server";
import { getSupabaseAdminClient } from "@/lib/supabase/admin";

export async function POST(request: NextRequest) {
  const supabase = await getSupabaseServerClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) {
    return NextResponse.json({ error: "Non authentifié" }, { status: 401 });
  }

  const shopId = await getShopId();
  if (!shopId) return NextResponse.json({ error: "Boutique non configurée" }, { status: 403 });

  const { customerId, rewardId } = await request.json();
  if (!customerId || !rewardId) {
    return NextResponse.json({ error: "customerId et rewardId sont obligatoires" }, { status: 400 });
  }

  const admin = getSupabaseAdminClient();

  // Fetch reward (verify it belongs to this shop)
  const { data: reward } = await (admin as any)
    .from("loyalty_rewards")
    .select("id, name, points_cost")
    .eq("id", rewardId)
    .eq("shop_id", shopId)
    .eq("active", true)
    .single();

  if (!reward) {
    return NextResponse.json({ error: "Récompense introuvable" }, { status: 404 });
  }

  // Fetch current customer balance
  const { data: customerRow } = await (admin as any)
    .from("customers")
    .select("id, points_balance")
    .eq("id", customerId)
    .eq("shop_id", shopId)
    .single();

  if (!customerRow) {
    return NextResponse.json({ error: "Cliente introuvable" }, { status: 404 });
  }

  const currentBalance = customerRow.points_balance ?? 0;
  if (currentBalance < reward.points_cost) {
    return NextResponse.json({ error: "Solde insuffisant" }, { status: 400 });
  }

  const newBalance = currentBalance - reward.points_cost;

  // Insert redeem transaction
  await (admin as any).from("points_transactions").insert({
    shop_id: shopId,
    customer_id: customerId,
    type: "redeem",
    points: -reward.points_cost,
    label: reward.name,
  });

  // Decrement balance + create voucher (for staff to mark as used at checkout)
  const expiresAt = new Date(Date.now() + 365 * 86_400_000).toISOString();
  const [, voucherRes] = await Promise.all([
    (admin as any)
      .from("customers")
      .update({ points_balance: newBalance })
      .eq("id", customerId)
      .eq("shop_id", shopId),
    (admin as any)
      .from("vouchers")
      .insert({
        shop_id: shopId,
        customer_id: customerId,
        discount_pct: 0,
        reward_label: reward.name,
        source: "points_redeem",
        expires_at: expiresAt,
      })
      .select("id, code, discount_pct, expires_at, reward_label")
      .single(),
  ]);

  const voucher = voucherRes.data ?? null;
  return NextResponse.json({ newBalance, voucher });
}
