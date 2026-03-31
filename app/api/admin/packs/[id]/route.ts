import { NextRequest, NextResponse } from "next/server";
import { getSupabaseServerClient, getShopId } from "@/lib/supabase/server";
import { getSupabaseAdminClient } from "@/lib/supabase/admin";

/** PATCH /api/admin/packs/[id] */
export async function PATCH(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  const { id } = await params;
  const supabase = await getSupabaseServerClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user || user.app_metadata?.role !== "admin") {
    return NextResponse.json({ error: "Non autorisé" }, { status: 403 });
  }

  const shopId = await getShopId();
  if (!shopId) return NextResponse.json({ error: "Non autorisé" }, { status: 403 });

  const body = await request.json();
  const { notes, paidAt, sessionsUsed } = body;

  const patch: Record<string, unknown> = {};
  if (notes        !== undefined) patch.notes         = notes?.trim() || null;
  if (paidAt       !== undefined) patch.paid_at        = paidAt || null;
  if (sessionsUsed !== undefined) patch.sessions_used  = Math.max(0, Number(sessionsUsed));

  const db = getSupabaseAdminClient() as any;
  const { data, error } = await db
    .from("customer_packs")
    .update(patch)
    .eq("id", id)
    .eq("shop_id", shopId)
    .select(`
      id, sessions_total, sessions_used, price_cents, paid_at, notes, created_at,
      customer:customers(id, first_name, last_name, email)
    `)
    .single();

  if (error) return NextResponse.json({ error: error.message }, { status: 500 });
  return NextResponse.json(data);
}

/** DELETE /api/admin/packs/[id] */
export async function DELETE(
  _req: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  const { id } = await params;
  const supabase = await getSupabaseServerClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user || user.app_metadata?.role !== "admin") {
    return NextResponse.json({ error: "Non autorisé" }, { status: 403 });
  }

  const shopId = await getShopId();
  if (!shopId) return NextResponse.json({ error: "Non autorisé" }, { status: 403 });

  const db = getSupabaseAdminClient() as any;
  const { error } = await db
    .from("customer_packs")
    .delete()
    .eq("id", id)
    .eq("shop_id", shopId);

  if (error) return NextResponse.json({ error: error.message }, { status: 500 });
  return NextResponse.json({ success: true });
}
