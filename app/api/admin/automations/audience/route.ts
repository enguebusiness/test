import { NextRequest, NextResponse } from "next/server";
import { getSupabaseServerClient, getShopId } from "@/lib/supabase/server";
import { getSupabaseAdminClient } from "@/lib/supabase/admin";

type Customer = { id: string; first_name: string | null; last_name: string | null; email: string; visit_count: number };

export async function GET(request: NextRequest) {
  const supabase = await getSupabaseServerClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user || user.app_metadata?.role !== "admin") {
    return NextResponse.json({ error: "Non autorisé" }, { status: 403 });
  }

  const shopId = await getShopId();
  if (!shopId) return NextResponse.json({ error: "Non autorisé" }, { status: 403 });

  const { searchParams } = new URL(request.url);
  const type = searchParams.get("type") ?? "";
  const days = parseInt(searchParams.get("days") ?? "30");

  const admin = getSupabaseAdminClient();
  let customers: Customer[] = [];

  if (type === "reengagement") {
    const threshold = new Date();
    threshold.setDate(threshold.getDate() - days);

    const { data: recentVisits } = await admin
      .from("visits")
      .select("customer_id")
      .eq("shop_id", shopId)
      .gte("created_at", threshold.toISOString())
      .limit(50000);

    const activeIds = new Set((recentVisits ?? []).map((v) => v.customer_id));

    const { data } = await admin
      .from("customers")
      .select("id, first_name, last_name, email, visit_count")
      .eq("shop_id", shopId)
      .eq("opted_in", true)
      .is("unsubscribed_at", null)
      .not("email", "is", null)
      .order("last_name", { ascending: true })
      .limit(1000);

    customers = ((data ?? []) as Customer[]).filter((c) => !activeIds.has(c.id));

  } else if (type === "birthday") {
    const { data } = await admin
      .from("customers")
      .select("id, first_name, last_name, email, visit_count")
      .eq("shop_id", shopId)
      .eq("opted_in", true)
      .is("unsubscribed_at", null)
      .not("email", "is", null)
      .not("birth_date", "is", null)
      .order("last_name", { ascending: true })
      .limit(500);
    customers = (data ?? []) as Customer[];

  } else if (type === "pet_birthday") {
    const { data: pets } = await admin
      .from("pets")
      .select("customer_id")
      .eq("shop_id", shopId)
      .not("birth_date", "is", null)
      .limit(5000);

    const petOwnerIds = [...new Set((pets ?? []).map((p) => p.customer_id))];
    if (petOwnerIds.length === 0) return NextResponse.json({ customers: [], total: 0 });

    // Fetch in batches of 100
    const batches: Customer[][] = [];
    for (let i = 0; i < Math.min(petOwnerIds.length, 300); i += 100) {
      const { data } = await admin
        .from("customers")
        .select("id, first_name, last_name, email, visit_count")
        .eq("shop_id", shopId)
        .eq("opted_in", true)
        .is("unsubscribed_at", null)
        .not("email", "is", null)
        .in("id", petOwnerIds.slice(i, i + 100));
      batches.push((data ?? []) as Customer[]);
    }
    customers = batches.flat().sort((a, b) => (a.last_name ?? "").localeCompare(b.last_name ?? ""));

  } else {
    // All opted-in customers (loyalty_milestone, reward_unlocked, post_session, consumable)
    const { data } = await admin
      .from("customers")
      .select("id, first_name, last_name, email, visit_count")
      .eq("shop_id", shopId)
      .eq("opted_in", true)
      .is("unsubscribed_at", null)
      .not("email", "is", null)
      .order("last_name", { ascending: true })
      .limit(500);
    customers = (data ?? []) as Customer[];
  }

  return NextResponse.json({ customers: customers.slice(0, 200), total: customers.length });
}
