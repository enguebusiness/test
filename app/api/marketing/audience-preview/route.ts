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

  const { targetTags, targetCity } = await request.json() as { targetTags?: string[]; targetCity?: string };
  const admin = getSupabaseAdminClient();

  // Résoudre les IDs par ville si nécessaire
  let cityIds: Set<string> | null = null;
  if (targetCity) {
    const { data: cityVisits } = await admin
      .from("visits")
      .select("customer_id")
      .eq("shop_id", shopId)
      .eq("store_location", targetCity)
      .limit(20000);
    cityIds = new Set((cityVisits ?? []).map((v) => v.customer_id));
    if (cityIds.size === 0) return NextResponse.json({ count: 0 });
  }

  if (!targetTags || targetTags.length === 0) {
    if (!cityIds) {
      const { count } = await admin
        .from("customers")
        .select("id", { count: "exact", head: true })
        .eq("shop_id", shopId)
        .eq("opted_in", true)
        .is("unsubscribed_at", null);
      return NextResponse.json({ count: count ?? 0 });
    }
    // Ville uniquement
    const { count } = await admin
      .from("customers")
      .select("id", { count: "exact", head: true })
      .in("id", [...cityIds])
      .eq("opted_in", true)
      .is("unsubscribed_at", null);
    return NextResponse.json({ count: count ?? 0 });
  }

  // Clients ayant au moins une visite avec l'un des tags
  const { data: visits } = await admin
    .from("visits")
    .select("customer_id")
    .eq("shop_id", shopId)
    .overlaps("tags", targetTags)
    .limit(30000);

  let uniqueIds = [...new Set(visits?.map((v) => v.customer_id) ?? [])];
  if (cityIds) uniqueIds = uniqueIds.filter((id) => cityIds!.has(id));
  if (uniqueIds.length === 0) return NextResponse.json({ count: 0 });

  const { count } = await admin
    .from("customers")
    .select("id", { count: "exact", head: true })
    .in("id", uniqueIds)
    .eq("opted_in", true)
    .is("unsubscribed_at", null);

  return NextResponse.json({ count: count ?? 0 });
}
