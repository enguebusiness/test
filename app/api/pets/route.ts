import { NextRequest, NextResponse } from "next/server";
import { getSupabaseServerClient, getShopId } from "@/lib/supabase/server";
import { getSupabaseAdminClient } from "@/lib/supabase/admin";

export async function GET(request: NextRequest) {
  const supabase = await getSupabaseServerClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) return NextResponse.json({ error: "Non authentifié" }, { status: 401 });

  const shopId = await getShopId();
  if (!shopId) return NextResponse.json({ error: "Boutique non configurée" }, { status: 403 });

  const customerId = request.nextUrl.searchParams.get("customerId");
  const admin = getSupabaseAdminClient();

  let query = admin
    .from("pets")
    .select("*")
    .eq("shop_id", shopId)
    .order("name");

  if (customerId) query = query.eq("customer_id", customerId);

  const { data, error } = await query;
  if (error) return NextResponse.json({ error: error.message }, { status: 500 });
  return NextResponse.json(data ?? []);
}

export async function POST(request: NextRequest) {
  const supabase = await getSupabaseServerClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) return NextResponse.json({ error: "Non authentifié" }, { status: 401 });

  const shopId = await getShopId();
  if (!shopId) return NextResponse.json({ error: "Boutique non configurée" }, { status: 403 });

  const body = await request.json();
  const { customerId, name, breed, coat_type, notes, birth_date } = body;

  if (!customerId || !name?.trim()) {
    return NextResponse.json({ error: "customerId et name requis" }, { status: 400 });
  }

  const admin = getSupabaseAdminClient();
  const { data, error } = await admin
    .from("pets")
    .insert({
      shop_id: shopId,
      customer_id: customerId,
      name: name.trim(),
      breed: breed?.trim() || null,
      coat_type: coat_type || null,
      notes: notes?.trim() || null,
      birth_date: birth_date || null,
    })
    .select()
    .single();

  if (error) return NextResponse.json({ error: error.message }, { status: 500 });
  return NextResponse.json(data, { status: 201 });
}
