import { NextRequest, NextResponse } from "next/server";
import { getSupabaseServerClient, getShopId } from "@/lib/supabase/server";
import { getSupabaseAdminClient } from "@/lib/supabase/admin";

/**
 * GET /api/admin/customers?q=marie&limit=10   — recherche par nom / email
 * GET /api/admin/customers?id=uuid             — récupère un client par son ID
 */
export async function GET(request: NextRequest) {
  const supabase = await getSupabaseServerClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user || user.app_metadata?.role !== "admin") {
    return NextResponse.json({ error: "Non autorisé" }, { status: 403 });
  }

  const shopId = await getShopId();
  if (!shopId) return NextResponse.json({ error: "Boutique non configurée" }, { status: 403 });

  const admin = getSupabaseAdminClient();
  const { searchParams } = request.nextUrl;
  const id    = searchParams.get("id")?.trim() ?? "";
  const q     = searchParams.get("q")?.trim()  ?? "";
  const limit = Math.min(20, parseInt(searchParams.get("limit") ?? "10", 10));

  // Récupération par ID unique
  if (id) {
    const { data } = await (admin as any)
      .from("customers")
      .select("id, first_name, last_name, email, points_balance, visit_count")
      .eq("shop_id", shopId)
      .eq("id", id)
      .limit(1);
    return NextResponse.json({ customers: data ?? [] });
  }

  // Recherche textuelle (minimum 2 caractères)
  if (q.length < 2) {
    return NextResponse.json({ customers: [] });
  }

  const pattern = `%${q}%`;
  const { data } = await (admin as any)
    .from("customers")
    .select("id, first_name, last_name, email, points_balance, visit_count")
    .eq("shop_id", shopId)
    .or(`first_name.ilike.${pattern},last_name.ilike.${pattern},email.ilike.${pattern}`)
    .order("last_visit_at", { ascending: false, nullsFirst: false })
    .limit(limit);

  return NextResponse.json({ customers: data ?? [] });
}
