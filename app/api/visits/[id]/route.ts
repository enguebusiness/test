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
