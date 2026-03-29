import { NextRequest, NextResponse } from "next/server";
import { getSupabaseServerClient, getShopId } from "@/lib/supabase/server";
import { getSupabaseAdminClient } from "@/lib/supabase/admin";

export async function GET(_req: NextRequest) {
  const supabase = await getSupabaseServerClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) return NextResponse.json({ error: "Non authentifié" }, { status: 401 });
  const shopId = await getShopId();
  if (!shopId) return NextResponse.json({ error: "Boutique non configurée" }, { status: 403 });

  const admin = getSupabaseAdminClient();
  const { data } = await admin
    .from("shop_products")
    .select("*")
    .eq("shop_id", shopId)
    .order("name");

  return NextResponse.json(data ?? []);
}

export async function POST(request: NextRequest) {
  const supabase = await getSupabaseServerClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) return NextResponse.json({ error: "Non authentifié" }, { status: 401 });
  const shopId = await getShopId();
  if (!shopId) return NextResponse.json({ error: "Boutique non configurée" }, { status: 403 });

  const { name, description, price_cents, trigger_needs, photo_url, coat_types, related_product_ids } = await request.json();
  if (!name?.trim()) return NextResponse.json({ error: "name requis" }, { status: 400 });

  const admin = getSupabaseAdminClient();
  const { data, error } = await admin
    .from("shop_products")
    .insert({
      shop_id: shopId, name: name.trim(),
      description: description || null, price_cents: price_cents || null,
      trigger_needs: trigger_needs ?? [],
      photo_url: photo_url || null,
      coat_types: coat_types ?? [],
      related_product_ids: related_product_ids ?? [],
    })
    .select().single();

  if (error) return NextResponse.json({ error: error.message }, { status: 500 });
  return NextResponse.json(data, { status: 201 });
}
