import { NextResponse } from "next/server";
import { getSupabaseServerClient, getShopId } from "@/lib/supabase/server";
import { getSupabaseAdminClient } from "@/lib/supabase/admin";
import { STANDARD_CATALOG } from "@/lib/grooming/catalog-templates";

export async function POST() {
  const supabase = await getSupabaseServerClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) return NextResponse.json({ error: "Non authentifié" }, { status: 401 });

  const shopId = await getShopId();
  if (!shopId) return NextResponse.json({ error: "Boutique non configurée" }, { status: 403 });

  const admin = getSupabaseAdminClient();

  // Refuse d'importer si des produits existent déjà pour éviter les doublons
  const { count } = await admin
    .from("shop_products")
    .select("id", { count: "exact", head: true })
    .eq("shop_id", shopId);

  if (count && count > 0) {
    return NextResponse.json(
      { error: "Des produits existent déjà pour cette boutique." },
      { status: 409 }
    );
  }

  const rows = STANDARD_CATALOG.map((p) => ({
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
