import { NextRequest, NextResponse } from "next/server";
import { getSupabaseServerClient, getShopId } from "@/lib/supabase/server";
import { getSupabaseAdminClient } from "@/lib/supabase/admin";

export async function POST(request: NextRequest) {
  try {
    const { voucherId } = await request.json();

    if (!voucherId) {
      return NextResponse.json({ error: "voucherId requis" }, { status: 400 });
    }

    const supabase = await getSupabaseServerClient();
    const { data: { user } } = await supabase.auth.getUser();
    if (!user) {
      return NextResponse.json({ error: "Non authentifié" }, { status: 401 });
    }

    const shopId = await getShopId();
    if (!shopId) {
      return NextResponse.json({ error: "Boutique non configurée" }, { status: 403 });
    }

    const admin = getSupabaseAdminClient();

    // Vérification que le bon appartient à cette boutique et est valide
    const { data: voucher, error } = await admin
      .from("vouchers")
      .select("*")
      .eq("id", voucherId)
      .eq("shop_id", shopId)
      .is("redeemed_at", null)
      .gte("expires_at", new Date().toISOString())
      .single();

    if (error || !voucher) {
      return NextResponse.json(
        { error: "Bon introuvable, déjà utilisé ou expiré" },
        { status: 404 }
      );
    }

    // Consommation du bon
    const { error: updateError } = await admin
      .from("vouchers")
      .update({ redeemed_at: new Date().toISOString() })
      .eq("id", voucherId);

    if (updateError) throw updateError;

    return NextResponse.json({ success: true });
  } catch (error) {
    console.error("[POST /api/vouchers/redeem]", error);
    return NextResponse.json({ error: "Erreur serveur" }, { status: 500 });
  }
}
