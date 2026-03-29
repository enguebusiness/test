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
  const { customerId, petId, service, startsAt, endsAt, notes, status } = body;

  const patch: Record<string, unknown> = { updated_at: new Date().toISOString() };
  if (customerId !== undefined) patch.customer_id = customerId || null;
  if (petId      !== undefined) patch.pet_id      = petId || null;
  if (service    !== undefined) patch.service     = service || null;
  if (startsAt   !== undefined) patch.starts_at   = startsAt;
  if (endsAt     !== undefined) patch.ends_at     = endsAt;
  if (notes      !== undefined) patch.notes       = notes?.trim() || null;
  if (status     !== undefined) patch.status      = status;

  if (patch.starts_at && patch.ends_at && new Date(patch.ends_at as string) <= new Date(patch.starts_at as string)) {
    return NextResponse.json({ error: "endsAt doit être après startsAt" }, { status: 400 });
  }

  const admin = getSupabaseAdminClient();
  const { data, error } = await admin
    .from("appointments")
    .update(patch)
    .eq("id", id)
    .eq("shop_id", shopId)
    .select(`
      *,
      customer:customers(id, first_name, last_name, email),
      pet:pets(id, name, breed, coat_type)
    `)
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
  const { error } = await admin
    .from("appointments")
    .delete()
    .eq("id", id)
    .eq("shop_id", shopId);

  if (error) return NextResponse.json({ error: error.message }, { status: 500 });
  return NextResponse.json({ success: true });
}
