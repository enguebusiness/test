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

  const { targetTags } = await request.json() as { targetTags: string[] };
  const admin = getSupabaseAdminClient();

  if (!targetTags || targetTags.length === 0) {
    const { count } = await admin
      .from("customers")
      .select("id", { count: "exact", head: true })
      .eq("shop_id", shopId)
      .eq("opted_in", true)
      .is("unsubscribed_at", null);
    return NextResponse.json({ count: count ?? 0 });
  }

  // Clients ayant au moins une visite avec l'un des tags
  const { data: visits } = await admin
    .from("visits")
    .select("customer_id")
    .eq("shop_id", shopId)
    .overlaps("tags", targetTags);

  const uniqueIds = [...new Set(visits?.map((v) => v.customer_id) ?? [])];
  if (uniqueIds.length === 0) return NextResponse.json({ count: 0 });

  const { count } = await admin
    .from("customers")
    .select("id", { count: "exact", head: true })
    .in("id", uniqueIds)
    .eq("opted_in", true)
    .is("unsubscribed_at", null);

  return NextResponse.json({ count: count ?? 0 });
}
