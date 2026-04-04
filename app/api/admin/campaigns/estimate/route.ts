import { NextRequest, NextResponse } from "next/server";
import { getSupabaseServerClient, getShopId } from "@/lib/supabase/server";
import { getSupabaseAdminClient } from "@/lib/supabase/admin";

/**
 * GET /api/admin/campaigns/estimate?category=Robes
 * Retourne le nombre de clientes ciblées pour une catégorie donnée.
 * Ciblage auto : a acheté dans cette catégorie + active (< 120j) + opt-in + pas contactée récemment.
 */
export async function GET(request: NextRequest) {
  const supabase = await getSupabaseServerClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) return NextResponse.json({ error: "Non authentifié" }, { status: 401 });

  const shopId = await getShopId();
  if (!shopId) return NextResponse.json({ error: "Boutique non configurée" }, { status: 403 });

  const category = request.nextUrl.searchParams.get("category") ?? "";
  const admin = getSupabaseAdminClient();

  const cutoff120d = new Date(Date.now() - 120 * 86_400_000).toISOString();

  if (!category) {
    // Pas de catégorie → tous les clients actifs opt-in
    const { count } = await admin
      .from("customers")
      .select("id", { count: "exact", head: true })
      .eq("shop_id", shopId)
      .eq("opted_in", true)
      .is("unsubscribed_at", null)
      .gte("last_visit_at", cutoff120d);

    return NextResponse.json({ count: count ?? 0, category: null, label: "Tous les clients actifs" });
  }

  // Trouver les clients qui ont un visit avec ce tag + actifs + opt-in
  const { data: matchingVisits } = await admin
    .from("visits")
    .select("customer_id")
    .eq("shop_id", shopId)
    .contains("tags", [category]);

  const customerIds = [...new Set((matchingVisits ?? []).map((v: any) => v.customer_id))];

  if (customerIds.length === 0) {
    return NextResponse.json({ count: 0, category, label: `Clients "${category}"` });
  }

  // Filtrer : actifs + opt-in
  const { count } = await admin
    .from("customers")
    .select("id", { count: "exact", head: true })
    .eq("shop_id", shopId)
    .eq("opted_in", true)
    .is("unsubscribed_at", null)
    .gte("last_visit_at", cutoff120d)
    .in("id", customerIds);

  return NextResponse.json({
    count: count ?? 0,
    category,
    label: `Clientes qui achètent "${category}" et actives`,
  });
}
