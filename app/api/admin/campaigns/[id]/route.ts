import { NextRequest, NextResponse } from "next/server";
import { getSupabaseServerClient, getShopId } from "@/lib/supabase/server";
import { getSupabaseAdminClient } from "@/lib/supabase/admin";

/**
 * PATCH /api/admin/campaigns/[id] — met à jour une campagne
 * DELETE /api/admin/campaigns/[id] — supprime une campagne
 */
export async function PATCH(request: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const supabase = await getSupabaseServerClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user || user.app_metadata?.role !== "admin") {
    return NextResponse.json({ error: "Non autorisé" }, { status: 403 });
  }

  const shopId = await getShopId();
  if (!shopId) return NextResponse.json({ error: "Boutique non configurée" }, { status: 403 });

  const body = await request.json();
  const patch: Record<string, unknown> = { updated_at: new Date().toISOString() };

  if (body.name !== undefined) patch.name = body.name.trim();
  if (body.type !== undefined) patch.type = body.type;
  if (body.objective !== undefined) patch.objective = body.objective;
  if (body.status !== undefined) patch.status = body.status;
  if (body.segment_type !== undefined) patch.segment_type = body.segment_type;
  if (body.segment_rules !== undefined) patch.segment_rules = body.segment_rules;
  if (body.offer !== undefined) patch.offer = body.offer;
  if (body.channels !== undefined) patch.channels = body.channels;
  if (body.timing !== undefined) patch.timing = body.timing;

  const admin = getSupabaseAdminClient();
  const { data, error } = await (admin as any)
    .from("campaigns")
    .update(patch)
    .eq("id", id)
    .eq("shop_id", shopId)
    .select("*")
    .single();

  if (error) return NextResponse.json({ error: error.message }, { status: 500 });
  return NextResponse.json(data);
}

export async function DELETE(_request: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const supabase = await getSupabaseServerClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user || user.app_metadata?.role !== "admin") {
    return NextResponse.json({ error: "Non autorisé" }, { status: 403 });
  }

  const shopId = await getShopId();
  if (!shopId) return NextResponse.json({ error: "Boutique non configurée" }, { status: 403 });

  const admin = getSupabaseAdminClient();
  const { error } = await (admin as any)
    .from("campaigns")
    .delete()
    .eq("id", id)
    .eq("shop_id", shopId);

  if (error) return NextResponse.json({ error: error.message }, { status: 500 });
  return NextResponse.json({ success: true });
}
