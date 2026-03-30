import { NextRequest, NextResponse } from "next/server";
import { getSupabaseServerClient, getShopId } from "@/lib/supabase/server";
import { getSupabaseAdminClient } from "@/lib/supabase/admin";

export async function POST(request: NextRequest) {
  const supabase = await getSupabaseServerClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user || user.app_metadata?.role !== "admin") {
    return NextResponse.json({ error: "Accès réservé" }, { status: 403 });
  }

  const shopId = await getShopId();
  if (!shopId) return NextResponse.json({ error: "Boutique non configurée" }, { status: 403 });

  const {
    targetTags,
    targetCity,
    segmentType,
    includeCustomers,
  } = await request.json() as {
    targetTags?: string[];
    targetCity?: string;
    segmentType?: "sleeping" | "almost_reward" | null;
    includeCustomers?: boolean;
  };

  const admin = getSupabaseAdminClient();

  // ─── Résoudre les IDs par ville si nécessaire ───────────────────────────
  let cityIds: Set<string> | null = null;
  if (targetCity) {
    const { data: cityVisits } = await admin
      .from("visits")
      .select("customer_id")
      .eq("shop_id", shopId)
      .eq("store_location", targetCity)
      .limit(20000);
    cityIds = new Set((cityVisits ?? []).map((v) => v.customer_id));
    if (cityIds.size === 0) return NextResponse.json({ count: 0, customers: [] });
  }

  let uniqueIds: string[] = [];

  // ─── Segment dormants (aucune visite depuis +60 jours) ──────────────────
  if (segmentType === "sleeping") {
    const sixtyDaysAgo = new Date();
    sixtyDaysAgo.setDate(sixtyDaysAgo.getDate() - 60);

    const [{ data: allCustomers }, { data: recentVisits }] = await Promise.all([
      admin.from("customers")
        .select("id")
        .eq("shop_id", shopId)
        .eq("opted_in", true)
        .is("unsubscribed_at", null)
        .limit(10000),
      admin.from("visits")
        .select("customer_id")
        .eq("shop_id", shopId)
        .gte("created_at", sixtyDaysAgo.toISOString())
        .limit(20000),
    ]);

    const recentIds = new Set((recentVisits ?? []).map((v) => v.customer_id));
    uniqueIds = (allCustomers ?? [])
      .filter((c) => !recentIds.has(c.id))
      .map((c) => c.id);
  }

  // ─── Segment presque récompensés (visit_count % 10 === 9) ───────────────
  else if (segmentType === "almost_reward") {
    const { data: allCustomers } = await admin
      .from("customers")
      .select("id, visit_count")
      .eq("shop_id", shopId)
      .eq("opted_in", true)
      .is("unsubscribed_at", null)
      .limit(10000);

    uniqueIds = (allCustomers ?? [])
      .filter((c) => (c.visit_count % 10) === 9)
      .map((c) => c.id);
  }

  // ─── Filtre par tags ─────────────────────────────────────────────────────
  else if (targetTags && targetTags.length > 0) {
    const { data: visits } = await admin
      .from("visits")
      .select("customer_id")
      .eq("shop_id", shopId)
      .overlaps("tags", targetTags)
      .limit(30000);

    uniqueIds = [...new Set(visits?.map((v) => v.customer_id) ?? [])];

    if (uniqueIds.length > 0) {
      const { data: optedIn } = await admin
        .from("customers")
        .select("id")
        .in("id", uniqueIds)
        .eq("opted_in", true)
        .is("unsubscribed_at", null);
      uniqueIds = (optedIn ?? []).map((c) => c.id);
    }
  }

  // ─── Tous les clients optés ──────────────────────────────────────────────
  else {
    const { data: allCustomers } = await admin
      .from("customers")
      .select("id")
      .eq("shop_id", shopId)
      .eq("opted_in", true)
      .is("unsubscribed_at", null)
      .limit(10000);
    uniqueIds = (allCustomers ?? []).map((c) => c.id);
  }

  // ─── Filtre ville ────────────────────────────────────────────────────────
  if (cityIds) {
    uniqueIds = uniqueIds.filter((id) => cityIds!.has(id));
  }

  if (!includeCustomers) {
    return NextResponse.json({ count: uniqueIds.length });
  }

  // ─── Retourner les noms (max 200) ────────────────────────────────────────
  if (uniqueIds.length === 0) {
    return NextResponse.json({ count: 0, customers: [] });
  }

  const { data: customers } = await admin
    .from("customers")
    .select("id, first_name, last_name, email")
    .in("id", uniqueIds.slice(0, 200));

  return NextResponse.json({ count: uniqueIds.length, customers: customers ?? [] });
}
