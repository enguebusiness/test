import { NextRequest, NextResponse } from "next/server";
import { getSupabaseServerClient, getShopId } from "@/lib/supabase/server";
import { getSupabaseAdminClient } from "@/lib/supabase/admin";

/**
 * GET /api/admin/pos/mapping-rules — liste les règles de mapping produit → catégorie
 * PUT /api/admin/pos/mapping-rules — remplace toutes les règles (upsert batch)
 */
export async function GET() {
  const supabase = await getSupabaseServerClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) return NextResponse.json({ error: "Non authentifié" }, { status: 401 });

  const shopId = await getShopId();
  if (!shopId) return NextResponse.json({ error: "Boutique non configurée" }, { status: 403 });

  const admin = getSupabaseAdminClient();
  const { data, error } = await (admin as any)
    .from("product_category_rules")
    .select("category, keywords")
    .eq("shop_id", shopId)
    .order("category");

  if (error) return NextResponse.json({ error: error.message }, { status: 500 });
  return NextResponse.json(data ?? []);
}

export async function PUT(request: NextRequest) {
  const supabase = await getSupabaseServerClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user || user.app_metadata?.role !== "admin") {
    return NextResponse.json({ error: "Non autorisé" }, { status: 403 });
  }

  const shopId = await getShopId();
  if (!shopId) return NextResponse.json({ error: "Boutique non configurée" }, { status: 403 });

  const { rules } = await request.json() as { rules: Array<{ category: string; keywords: string[] }> };
  if (!Array.isArray(rules)) return NextResponse.json({ error: "rules requis" }, { status: 400 });

  const admin = getSupabaseAdminClient();

  // Supprimer toutes les règles existantes pour ce shop
  await (admin as any).from("product_category_rules").delete().eq("shop_id", shopId);

  // Insérer les nouvelles
  if (rules.length > 0) {
    const rows = rules
      .filter(r => r.category && r.keywords.length > 0)
      .map(r => ({
        shop_id: shopId,
        category: r.category,
        keywords: r.keywords.map(k => k.toLowerCase().trim()).filter(Boolean),
      }));

    if (rows.length > 0) {
      const { error } = await (admin as any)
        .from("product_category_rules")
        .insert(rows);
      if (error) return NextResponse.json({ error: error.message }, { status: 500 });
    }
  }

  return NextResponse.json({ success: true, count: rules.length });
}
