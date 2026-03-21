import { NextRequest, NextResponse } from "next/server";
import { getSupabaseServerClient, getShopId } from "@/lib/supabase/server";
import { getSupabaseAdminClient } from "@/lib/supabase/admin";

export async function POST(request: NextRequest) {
  try {
    const { customerId, note } = await request.json();
    if (!customerId) return NextResponse.json({ error: "customerId requis" }, { status: 400 });

    const supabase = await getSupabaseServerClient();
    const { data: { user } } = await supabase.auth.getUser();
    if (!user) return NextResponse.json({ error: "Non authentifié" }, { status: 401 });

    const shopId = await getShopId();
    if (!shopId) return NextResponse.json({ error: "Boutique non configurée" }, { status: 403 });

    const admin = getSupabaseAdminClient();
    const { data: customer } = await admin
      .from("customers")
      .select("id")
      .eq("id", customerId)
      .eq("shop_id", shopId)
      .single();

    if (!customer) return NextResponse.json({ error: "Client introuvable" }, { status: 404 });

    const { data, error } = await admin
      .from("custom_promo_requests")
      .insert({
        shop_id: shopId,
        customer_id: customerId,
        requested_by: user.id,
        note: note?.trim() || null,
      })
      .select("id")
      .single();

    if (error) throw error;
    return NextResponse.json({ id: data.id });
  } catch (e) {
    console.error("[POST /api/custom-promos/request]", e);
    return NextResponse.json({ error: "Erreur serveur" }, { status: 500 });
  }
}
