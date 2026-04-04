import { NextRequest, NextResponse } from "next/server";
import { getSupabaseServerClient, getShopId } from "@/lib/supabase/server";
import { getSupabaseAdminClient } from "@/lib/supabase/admin";

/**
 * POST /api/admin/pos/disconnect
 * Body: { provider: "sumup" | "zettle" | "dish" }
 * Désactive la connexion POS pour cette boutique.
 */
export async function POST(request: NextRequest) {
  const supabase = await getSupabaseServerClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user || user.app_metadata?.role !== "admin") {
    return NextResponse.json({ error: "Non autorisé" }, { status: 403 });
  }

  const shopId = await getShopId();
  if (!shopId) return NextResponse.json({ error: "Boutique non configurée" }, { status: 403 });

  const { provider } = await request.json();
  if (!provider) return NextResponse.json({ error: "Provider requis" }, { status: 400 });

  const admin = getSupabaseAdminClient();
  await (admin as any)
    .from("pos_connections")
    .update({ active: false, access_token: null, refresh_token: null, updated_at: new Date().toISOString() })
    .eq("shop_id", shopId)
    .eq("provider", provider);

  return NextResponse.json({ success: true });
}
