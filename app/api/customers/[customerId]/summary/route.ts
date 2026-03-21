import { NextRequest, NextResponse } from "next/server";
import { getSupabaseServerClient, getShopId } from "@/lib/supabase/server";
import { getSupabaseAdminClient } from "@/lib/supabase/admin";

interface RouteParams {
  params: Promise<{ customerId: string }>;
}

export async function GET(_req: NextRequest, { params }: RouteParams) {
  const { customerId } = await params;

  const supabase = await getSupabaseServerClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) return NextResponse.json({ error: "Non authentifié" }, { status: 401 });

  const shopId = await getShopId();
  if (!shopId) return NextResponse.json({ error: "Boutique non configurée" }, { status: 403 });

  const admin = getSupabaseAdminClient();

  const [customerRes, visitsRes, vouchersRes] = await Promise.all([
    admin
      .from("customers")
      .select("id, first_name, last_name, email, visit_count, opted_in, unsubscribed_at")
      .eq("id", customerId)
      .eq("shop_id", shopId)
      .single(),
    admin
      .from("visits")
      .select("id, visit_count, tags, created_at, added_by")
      .eq("customer_id", customerId)
      .eq("shop_id", shopId)
      .order("created_at", { ascending: false })
      .limit(3),
    admin
      .from("vouchers")
      .select("id, code, discount_pct, expires_at")
      .eq("customer_id", customerId)
      .eq("shop_id", shopId)
      .is("redeemed_at", null)
      .gt("expires_at", new Date().toISOString()),
  ]);

  if (customerRes.error || !customerRes.data) {
    return NextResponse.json({ error: "Client introuvable" }, { status: 404 });
  }

  return NextResponse.json({
    customer: customerRes.data,
    recentVisits: visitsRes.data ?? [],
    activeVouchers: vouchersRes.data ?? [],
  });
}
