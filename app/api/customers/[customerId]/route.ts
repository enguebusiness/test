import { NextRequest, NextResponse } from "next/server";
import { getSupabaseServerClient, getShopId } from "@/lib/supabase/server";
import { getSupabaseAdminClient } from "@/lib/supabase/admin";

/** PATCH /api/customers/[customerId] — mise à jour des notes, prénom, nom */
export async function PATCH(
  request: NextRequest,
  { params }: { params: Promise<{ customerId: string }> }
) {
  const { customerId } = await params;
  const supabase = await getSupabaseServerClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) return NextResponse.json({ error: "Non authentifié" }, { status: 401 });

  const shopId = await getShopId();
  if (!shopId) return NextResponse.json({ error: "Boutique non configurée" }, { status: 403 });

  const body = await request.json();
  const patch: Record<string, unknown> = {};
  if (body.notes      !== undefined) patch.notes      = body.notes?.trim()      || null;
  if (body.first_name !== undefined) patch.first_name = body.first_name?.trim() || null;
  if (body.last_name  !== undefined) patch.last_name  = body.last_name?.trim()  || null;

  if (Object.keys(patch).length === 0) {
    return NextResponse.json({ error: "Aucun champ à mettre à jour" }, { status: 400 });
  }

  const admin = getSupabaseAdminClient();
  const { data, error } = await (admin as any)
    .from("customers")
    .update(patch)
    .eq("id", customerId)
    .eq("shop_id", shopId)
    .select("id, notes, first_name, last_name")
    .single();

  if (error) return NextResponse.json({ error: error.message }, { status: 500 });
  return NextResponse.json(data);
}
