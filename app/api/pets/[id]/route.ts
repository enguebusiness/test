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
  const { name, breed, coat_type, notes, birth_date, photo_url } = body;

  const admin = getSupabaseAdminClient();
  const { data, error } = await (admin as any)
    .from("pets")
    .update({
      ...(name !== undefined    ? { name: name.trim() }          : {}),
      ...(breed !== undefined   ? { breed: breed?.trim() || null } : {}),
      ...(coat_type !== undefined ? { coat_type: coat_type || null } : {}),
      ...(notes !== undefined   ? { notes: notes?.trim() || null } : {}),
      ...(birth_date !== undefined ? { birth_date: birth_date || null } : {}),
      ...(photo_url !== undefined ? { photo_url: photo_url || null } : {}),
      updated_at: new Date().toISOString(),
    })
    .eq("id", id)
    .eq("shop_id", shopId)
    .select()
    .single();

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
  const { error } = await admin.from("pets").delete().eq("id", id).eq("shop_id", shopId);
  if (error) return NextResponse.json({ error: error.message }, { status: 500 });
  return NextResponse.json({ success: true });
}
