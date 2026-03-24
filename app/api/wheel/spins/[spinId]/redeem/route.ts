import { NextRequest, NextResponse } from "next/server";
import { getSupabaseServerClient, getShopId } from "@/lib/supabase/server";
import { getSupabaseAdminClient } from "@/lib/supabase/admin";

/** POST /api/wheel/spins/[spinId]/redeem — marque un lot comme utilisé */
export async function POST(
  _req: NextRequest,
  { params }: { params: Promise<{ spinId: string }> }
) {
  const supabase = await getSupabaseServerClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) return NextResponse.json({ error: "Non authentifié" }, { status: 401 });

  const shopId = await getShopId();
  if (!shopId) return NextResponse.json({ error: "Boutique non configurée" }, { status: 403 });

  const { spinId } = await params;
  const admin = getSupabaseAdminClient();

  const { data, error } = await admin
    .from("wheel_spins")
    .update({ redeemed_at: new Date().toISOString() })
    .eq("id", spinId)
    .eq("shop_id", shopId)
    .is("redeemed_at", null)
    .select("id")
    .single();

  if (error || !data) {
    return NextResponse.json({ error: "Lot introuvable ou déjà utilisé" }, { status: 404 });
  }

  return NextResponse.json({ success: true });
}
