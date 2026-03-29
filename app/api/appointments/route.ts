import { NextRequest, NextResponse } from "next/server";
import { getSupabaseServerClient, getShopId } from "@/lib/supabase/server";
import { getSupabaseAdminClient } from "@/lib/supabase/admin";

/** GET /api/appointments?from=ISO&to=ISO */
export async function GET(request: NextRequest) {
  const supabase = await getSupabaseServerClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) return NextResponse.json({ error: "Non authentifié" }, { status: 401 });

  const shopId = await getShopId();
  if (!shopId) return NextResponse.json({ error: "Boutique non configurée" }, { status: 403 });

  const from = request.nextUrl.searchParams.get("from");
  const to   = request.nextUrl.searchParams.get("to");

  const admin = getSupabaseAdminClient();
  let query = admin
    .from("appointments")
    .select(`
      *,
      customer:customers(id, first_name, last_name, email),
      pet:pets(id, name, breed, coat_type)
    `)
    .eq("shop_id", shopId)
    .order("starts_at");

  if (from) query = query.gte("starts_at", from);
  if (to)   query = query.lte("starts_at", to);

  const { data, error } = await query;
  if (error) return NextResponse.json({ error: error.message }, { status: 500 });
  return NextResponse.json(data ?? []);
}

/** POST /api/appointments */
export async function POST(request: NextRequest) {
  const supabase = await getSupabaseServerClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) return NextResponse.json({ error: "Non authentifié" }, { status: 401 });

  const shopId = await getShopId();
  if (!shopId) return NextResponse.json({ error: "Boutique non configurée" }, { status: 403 });

  const body = await request.json();
  const { customerId, petId, service, startsAt, endsAt, notes, status = "scheduled" } = body;

  if (!startsAt || !endsAt) {
    return NextResponse.json({ error: "startsAt et endsAt requis" }, { status: 400 });
  }
  if (new Date(endsAt) <= new Date(startsAt)) {
    return NextResponse.json({ error: "endsAt doit être après startsAt" }, { status: 400 });
  }

  const admin = getSupabaseAdminClient();
  const { data, error } = await admin
    .from("appointments")
    .insert({
      shop_id:     shopId,
      customer_id: customerId || null,
      pet_id:      petId || null,
      seller_id:   user.id,
      service:     service || null,
      starts_at:   startsAt,
      ends_at:     endsAt,
      notes:       notes?.trim() || null,
      status,
    })
    .select(`
      *,
      customer:customers(id, first_name, last_name, email),
      pet:pets(id, name, breed, coat_type)
    `)
    .single();

  if (error) return NextResponse.json({ error: error.message }, { status: 500 });
  return NextResponse.json(data, { status: 201 });
}
