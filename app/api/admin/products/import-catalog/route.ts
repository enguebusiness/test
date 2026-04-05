import { NextResponse } from "next/server";
import { getSupabaseAdminClient } from "@/lib/supabase/admin";
import { STANDARD_CATALOG } from "@/lib/grooming/catalog-templates";
import { requireAdmin } from "@/lib/auth-guards";

export async function POST() {
  const { error: authError, ctx } = await requireAdmin();
  if (authError) return authError;
  const { shopId } = ctx!;

  const admin = getSupabaseAdminClient();

  // Récupérer les noms des produits existants pour éviter les doublons
  const { data: existing } = await admin
    .from("shop_products")
    .select("name")
    .eq("shop_id", shopId);

  const existingNames = new Set((existing ?? []).map((p: any) => p.name.toLowerCase().trim()));

  // Filtrer les produits du catalogue qui n'existent pas encore
  const newProducts = STANDARD_CATALOG.filter(
    (p) => !existingNames.has(p.name.toLowerCase().trim())
  );

  if (newProducts.length === 0) {
    return NextResponse.json({ imported: 0, message: "Tous les produits du catalogue existent déjà." });
  }

  const rows = newProducts.map((p) => ({
    shop_id:       shopId,
    name:          p.name,
    description:   p.description,
    coat_types:    p.coat_types,
    trigger_needs: p.trigger_needs,
    price_cents:   null,
    photo_url:     null,
    active:        true,
  }));

  const { data, error } = await admin
    .from("shop_products")
    .insert(rows)
    .select("id");

  if (error) return NextResponse.json({ error: error.message }, { status: 500 });

  return NextResponse.json({ imported: data?.length ?? 0 }, { status: 201 });
}
