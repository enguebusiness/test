import { NextRequest, NextResponse } from "next/server";
import { getSupabaseServerClient, getShopId } from "@/lib/supabase/server";
import { getSupabaseAdminClient } from "@/lib/supabase/admin";

/** DELETE /api/visits/[id] — annulation rapide (undo 5s) */
export async function DELETE(_request: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const supabase = await getSupabaseServerClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) return NextResponse.json({ error: "Non authentifié" }, { status: 401 });
  const shopId = await getShopId();
  if (!shopId) return NextResponse.json({ error: "Boutique non configurée" }, { status: 403 });

  const admin = getSupabaseAdminClient();
  // Sécurité : vérifier que la visite appartient à cette boutique et est récente (<2 min)
  const { data: visit } = await admin
    .from("visits")
    .select("id, created_at, shop_id")
    .eq("id", id)
    .eq("shop_id", shopId)
    .maybeSingle();

  if (!visit) return NextResponse.json({ error: "Visite introuvable" }, { status: 404 });

  const ageMs = Date.now() - new Date(visit.created_at).getTime();
  if (ageMs > 2 * 60 * 1000) {
    return NextResponse.json({ error: "Délai d'annulation dépassé" }, { status: 409 });
  }

  const { error } = await admin.from("visits").delete().eq("id", id).eq("shop_id", shopId);
  if (error) return NextResponse.json({ error: error.message }, { status: 500 });
  return NextResponse.json({ success: true });
}

export async function PATCH(request: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const supabase = await getSupabaseServerClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) return NextResponse.json({ error: "Non authentifié" }, { status: 401 });
  const shopId = await getShopId();
  if (!shopId) return NextResponse.json({ error: "Boutique non configurée" }, { status: 403 });

  const body = await request.json();
  const patch: Record<string, unknown> = {};
  if (body.grooming_notes !== undefined) patch.grooming_notes = body.grooming_notes || null;
  if (body.coat_condition !== undefined) patch.coat_condition = body.coat_condition || null;

  const admin = getSupabaseAdminClient();
  const { data, error } = await admin
    .from("visits")
    .update(patch)
    .eq("id", id)
    .eq("shop_id", shopId)
    .select()
    .single();

  if (error) return NextResponse.json({ error: error.message }, { status: 500 });
  return NextResponse.json(data);
}
