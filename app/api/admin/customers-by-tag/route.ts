import { NextRequest, NextResponse } from "next/server";
import { getSupabaseServerClient, getShopId } from "@/lib/supabase/server";
import { getSupabaseAdminClient } from "@/lib/supabase/admin";

/**
 * GET /api/admin/customers-by-tag?tag=Maille&days=30
 * Retourne les clients ayant acheté dans cette catégorie.
 */
export async function GET(request: NextRequest) {
  const supabase = await getSupabaseServerClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user || user.app_metadata?.role !== "admin") {
    return NextResponse.json({ error: "Non autorisé" }, { status: 403 });
  }

  const shopId = await getShopId();
  if (!shopId) return NextResponse.json({ error: "Boutique non configurée" }, { status: 403 });

  const tag = request.nextUrl.searchParams.get("tag");
  if (!tag) return NextResponse.json({ error: "tag requis" }, { status: 400 });

  const days = parseInt(request.nextUrl.searchParams.get("days") ?? "30", 10);
  const since = new Date(Date.now() - days * 86_400_000).toISOString();

  const admin = getSupabaseAdminClient();

  // Visites contenant ce tag (parent) ces N derniers jours
  const { data: visits } = await (admin as any)
    .from("visits")
    .select("customer_id, created_at, tags, customer:customers(id, first_name, last_name, email, visit_count)")
    .eq("shop_id", shopId)
    .gte("created_at", since)
    .not("tags", "is", null);

  // Filtre côté JS : tag parent correspond
  const matchingVisits = ((visits ?? []) as any[]).filter((v) => {
    const tags: string[] = v.tags ?? [];
    return tags.some((t: string) => t.split(/\s*>\s*/)[0].trim() === tag);
  });

  // Dédoublonnage par client (garde la visite la plus récente)
  const byCustomer = new Map<string, { id: string; first_name: string | null; last_name: string | null; email: string; visit_count: number; last_seen: string }>();
  for (const v of matchingVisits) {
    if (!v.customer) continue;
    const cid = v.customer.id as string;
    if (!byCustomer.has(cid) || v.created_at > (byCustomer.get(cid)!.last_seen)) {
      byCustomer.set(cid, {
        id: cid,
        first_name: v.customer.first_name,
        last_name: v.customer.last_name,
        email: v.customer.email,
        visit_count: v.customer.visit_count ?? 0,
        last_seen: v.created_at,
      });
    }
  }

  const customers = [...byCustomer.values()]
    .sort((a, b) => b.visit_count - a.visit_count)
    .slice(0, 50);

  return NextResponse.json({ customers, total: customers.length, tag });
}
