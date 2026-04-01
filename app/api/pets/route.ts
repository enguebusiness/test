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

  const pets = data ?? [];
  if (pets.length === 0) return NextResponse.json([]);

  // Enrich with last completed session per pet
  const petIds = pets.map((p: any) => p.id);
  const { data: lastAppts } = await admin
    .from("appointments")
    .select("pet_id, starts_at, session_notes, service")
    .in("pet_id", petIds)
    .lt("starts_at", new Date().toISOString())
    .in("status", ["done", "completed"])
    .order("starts_at", { ascending: false });

  const lastByPet: Record<string, { starts_at: string; session_notes: string | null; service: string | null }> = {};
  for (const appt of (lastAppts ?? []) as any[]) {
    if (!lastByPet[appt.pet_id]) lastByPet[appt.pet_id] = appt;
  }

  const enriched = pets.map((p: any) => ({
    ...p,
    last_session_at:      lastByPet[p.id]?.starts_at      ?? null,
    last_session_notes:   lastByPet[p.id]?.session_notes  ?? null,
    last_session_service: lastByPet[p.id]?.service        ?? null,
  }));

  return NextResponse.json(enriched);
}

export async function POST(request: NextRequest) {
  const supabase = await getSupabaseServerClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) return NextResponse.json({ error: "Non authentifié" }, { status: 401 });

  const shopId = await getShopId();
  if (!shopId) return NextResponse.json({ error: "Boutique non configurée" }, { status: 403 });

  const body = await request.json();
  const { customerId, name, breed, coat_type, notes, birth_date, photo_url } = body;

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
      photo_url: photo_url || null,
    })
    .select()
    .single();

  if (error) return NextResponse.json({ error: error.message }, { status: 500 });
  return NextResponse.json(data, { status: 201 });
}
