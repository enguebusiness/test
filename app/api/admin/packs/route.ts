import { NextRequest, NextResponse } from "next/server";
import { getSupabaseServerClient, getShopId } from "@/lib/supabase/server";
import { getSupabaseAdminClient } from "@/lib/supabase/admin";

/** GET /api/admin/packs?customerId=xxx&activeOnly=true */
export async function GET(request: NextRequest) {
  const supabase = await getSupabaseServerClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user || user.app_metadata?.role !== "admin") {
    return NextResponse.json({ error: "Non autorisé" }, { status: 403 });
  }

  const shopId = await getShopId();
  if (!shopId) return NextResponse.json({ error: "Non autorisé" }, { status: 403 });

  const customerId = request.nextUrl.searchParams.get("customerId");
  const activeOnly = request.nextUrl.searchParams.get("activeOnly") === "true";

  const db = getSupabaseAdminClient() as any;
  let query = db
    .from("customer_packs")
    .select(`
      id, sessions_total, sessions_used, price_cents, paid_at, notes, created_at,
      customer:customers(id, first_name, last_name, email)
    `)
    .eq("shop_id", shopId)
    .order("created_at", { ascending: false });

  if (customerId) query = query.eq("customer_id", customerId);

  const { data, error } = await query;
  if (error) return NextResponse.json({ error: error.message }, { status: 500 });

  let packs = data ?? [];
  if (activeOnly) {
    packs = packs.filter((p: any) => p.sessions_used < p.sessions_total);
  }

  return NextResponse.json(packs);
}

/** POST /api/admin/packs — créer un nouveau pack pour un client */
export async function POST(request: NextRequest) {
  const supabase = await getSupabaseServerClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user || user.app_metadata?.role !== "admin") {
    return NextResponse.json({ error: "Non autorisé" }, { status: 403 });
  }

  const shopId = await getShopId();
  if (!shopId) return NextResponse.json({ error: "Non autorisé" }, { status: 403 });

  const body = await request.json();
  const { customerId, sessionsTotal, priceCents = 0, paidAt, notes } = body;

  if (!customerId) return NextResponse.json({ error: "customerId requis" }, { status: 400 });
  if (!sessionsTotal || sessionsTotal < 1) {
    return NextResponse.json({ error: "sessionsTotal invalide" }, { status: 400 });
  }

  const admin = getSupabaseAdminClient();
  const db = admin as any;

  const { data: customer } = await admin
    .from("customers")
    .select("id")
    .eq("id", customerId)
    .eq("shop_id", shopId)
    .maybeSingle();

  if (!customer) return NextResponse.json({ error: "Client introuvable" }, { status: 404 });

  const { data, error } = await db
    .from("customer_packs")
    .insert({
      shop_id:        shopId,
      customer_id:    customerId,
      sessions_total: sessionsTotal,
      sessions_used:  0,
      price_cents:    priceCents,
      paid_at:        paidAt || null,
      notes:          notes?.trim() || null,
    })
    .select(`
      id, sessions_total, sessions_used, price_cents, paid_at, notes, created_at,
      customer:customers(id, first_name, last_name, email)
    `)
    .single();

  if (error) return NextResponse.json({ error: error.message }, { status: 500 });
  return NextResponse.json(data, { status: 201 });
}
