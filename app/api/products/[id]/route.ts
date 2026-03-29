import { NextRequest, NextResponse } from "next/server";
import { getSupabaseServerClient, getShopId } from "@/lib/supabase/server";
import { getSupabaseAdminClient } from "@/lib/supabase/admin";

export async function PATCH(request: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const supabase = await getSupabaseServerClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) return NextResponse.json({ error: "Non authentifié" }, { status: 401 });
  const shopId = await getShopId();
  if (!shopId) return NextResponse.json({ error: "Boutique non configurée" }, { status: 403 });

  const body = await request.json();
  const patch: Record<string, unknown> = { updated_at: new Date().toISOString() };
  if (body.name                !== undefined) patch.name                 = body.name?.trim();
  if (body.description         !== undefined) patch.description           = body.description || null;
  if (body.price_cents         !== undefined) patch.price_cents           = body.price_cents || null;
  if (body.trigger_needs       !== undefined) patch.trigger_needs         = body.trigger_needs ?? [];
  if (body.active              !== undefined) patch.active                = body.active;
  if (body.photo_url           !== undefined) patch.photo_url             = body.photo_url || null;
  if (body.coat_types          !== undefined) patch.coat_types            = body.coat_types ?? [];
  if (body.related_product_ids !== undefined) patch.related_product_ids   = body.related_product_ids ?? [];

  const admin = getSupabaseAdminClient();
  const { data, error } = await admin.from("shop_products").update(patch).eq("id", id).eq("shop_id", shopId).select().single();
  if (error) return NextResponse.json({ error: error.message }, { status: 500 });
  return NextResponse.json(data);
}

export async function DELETE(_req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const supabase = await getSupabaseServerClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) return NextResponse.json({ error: "Non authentifié" }, { status: 401 });
  const shopId = await getShopId();
  if (!shopId) return NextResponse.json({ error: "Boutique non configurée" }, { status: 403 });

  const admin = getSupabaseAdminClient();
  const { error } = await admin.from("shop_products").delete().eq("id", id).eq("shop_id", shopId);
  if (error) return NextResponse.json({ error: error.message }, { status: 500 });
  return NextResponse.json({ success: true });
}
