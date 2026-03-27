import { NextRequest, NextResponse } from "next/server";
import { getSupabaseServerClient, getShopId } from "@/lib/supabase/server";
import { getSupabaseAdminClient } from "@/lib/supabase/admin";

const PAGE_SIZE = 50;

/** GET /api/admin/customers/[customerId]/visits?offset=0 */
export async function GET(
  request: NextRequest,
  { params }: { params: Promise<{ customerId: string }> }
) {
  const supabase = await getSupabaseServerClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) return NextResponse.json({ error: "Non authentifié" }, { status: 401 });

  const role = user.app_metadata?.role as string | undefined;
  if (role !== "admin" && role !== "seller") {
    return NextResponse.json({ error: "Accès réservé" }, { status: 403 });
  }

  const shopId = await getShopId();
  if (!shopId) return NextResponse.json({ error: "Boutique non configurée" }, { status: 403 });

  const { customerId } = await params;
  const offset = Math.max(0, parseInt(request.nextUrl.searchParams.get("offset") ?? "0", 10));

  const admin = getSupabaseAdminClient();

  const [visitsRes, totalRes] = await Promise.all([
    admin
      .from("visits")
      .select("id, created_at, visit_count, tags, spend_range, added_by, store_location")
      .eq("customer_id", customerId)
      .eq("shop_id", shopId)
      .order("created_at", { ascending: false })
      .range(offset, offset + PAGE_SIZE - 1),
    admin
      .from("visits")
      .select("id", { count: "exact", head: true })
      .eq("customer_id", customerId)
      .eq("shop_id", shopId),
  ]);

  const total = totalRes.count ?? 0;

  return NextResponse.json({
    visits: visitsRes.data ?? [],
    pagination: {
      offset,
      pageSize: PAGE_SIZE,
      total,
      hasMore: offset + PAGE_SIZE < total,
    },
  });
}
