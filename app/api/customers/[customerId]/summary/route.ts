import { NextRequest, NextResponse } from "next/server";
import { getSupabaseServerClient, getShopId } from "@/lib/supabase/server";
import { getSupabaseAdminClient } from "@/lib/supabase/admin";

interface RouteParams {
  params: Promise<{ customerId: string }>;
}

const SPEND_WEIGHTS: Record<string, number> = {
  "<50": 1,
  "50-100": 2,
  "100-200": 4,
  "200+": 6,
};

function computeAvgValueScore(visits: { spend_range: string | null }[]): number | null {
  const scored = visits.filter((v) => v.spend_range && SPEND_WEIGHTS[v.spend_range] !== undefined);
  if (scored.length === 0) return null;
  const sum = scored.reduce((acc, v) => acc + SPEND_WEIGHTS[v.spend_range!], 0);
  return sum / scored.length;
}

export async function GET(_req: NextRequest, { params }: RouteParams) {
  const { customerId } = await params;

  const supabase = await getSupabaseServerClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) return NextResponse.json({ error: "Non authentifié" }, { status: 401 });

  const shopId = await getShopId();
  if (!shopId) return NextResponse.json({ error: "Boutique non configurée" }, { status: 403 });

  const admin = getSupabaseAdminClient();

  const sevenDaysAgo = new Date(Date.now() - 7 * 86_400_000).toISOString();

  const [customerRes, visitsRes, vouchersRes, wheelPrizeRes] = await Promise.all([
    admin
      .from("customers")
      .select("id, first_name, last_name, email, visit_count, points_balance, opted_in, unsubscribed_at")
      .eq("id", customerId)
      .eq("shop_id", shopId)
      .single(),
    admin
      .from("visits")
      .select("id, visit_count, tags, spend_range, created_at, added_by")
      .eq("customer_id", customerId)
      .eq("shop_id", shopId)
      .order("created_at", { ascending: false })
      .limit(20),
    admin
      .from("vouchers")
      .select("id, code, discount_pct, expires_at, reward_label")
      .eq("customer_id", customerId)
      .eq("shop_id", shopId)
      .is("redeemed_at", null)
      .gt("expires_at", new Date().toISOString()),
    admin
      .from("wheel_spins")
      .select("id, prize_label, prize_description, spun_at")
      .eq("customer_id", customerId)
      .eq("shop_id", shopId)
      .not("spun_at", "is", null)
      .is("redeemed_at", null)
      .gt("spun_at", sevenDaysAgo)
      .order("spun_at", { ascending: false })
      .limit(1)
      .maybeSingle(),
  ]);

  if (customerRes.error || !customerRes.data) {
    return NextResponse.json({ error: "Client introuvable" }, { status: 404 });
  }

  const visits = visitsRes.data ?? [];
  const avgValueScore = computeAvgValueScore(visits);

  return NextResponse.json({
    customer: customerRes.data,
    recentVisits: visits.slice(0, 3),
    activeVouchers: vouchersRes.data ?? [],
    avgValueScore,
    activeWheelPrize: wheelPrizeRes.data ?? null,
  });
}
