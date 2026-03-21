import { NextRequest, NextResponse } from "next/server";
import { getSupabaseServerClient } from "@/lib/supabase/server";
import { getSupabaseAdminClient } from "@/lib/supabase/admin";

/**
 * POST /api/auth/select-shop
 * Appelé depuis la page /shop-select pour les admins multi-boutiques.
 * Vérifie que l'utilisateur a bien accès au shopId demandé, puis pose
 * un cookie "selected_shop_id" lu par getShopId() côté serveur.
 */
export async function POST(request: NextRequest) {
  const supabase = await getSupabaseServerClient();
  const { data: { user } } = await supabase.auth.getUser();

  if (!user) {
    return NextResponse.json({ error: "Non authentifié" }, { status: 401 });
  }

  const { shopId } = await request.json();
  if (!shopId) {
    return NextResponse.json({ error: "shopId requis" }, { status: 400 });
  }

  // Vérifier que ce shopId est dans les shop_ids autorisés de l'utilisateur
  const shopIds: string[] = user.app_metadata?.shop_ids ?? [];
  const singleShopId: string | undefined = user.app_metadata?.shop_id;
  const allowed = shopIds.includes(shopId) || singleShopId === shopId;

  if (!allowed) {
    return NextResponse.json({ error: "Accès non autorisé à cette boutique" }, { status: 403 });
  }

  // Vérifier que la boutique est active
  const admin = getSupabaseAdminClient();
  const { data: shop } = await admin
    .from("shops")
    .select("id, active")
    .eq("id", shopId)
    .single();

  if (!shop?.active) {
    return NextResponse.json({ error: "Boutique suspendue" }, { status: 403 });
  }

  const response = NextResponse.json({ success: true });
  response.cookies.set("selected_shop_id", shopId, {
    httpOnly: true,
    sameSite: "lax",
    secure: process.env.NODE_ENV === "production",
    path: "/",
    // Expire à la fin de la session navigateur (pas de maxAge)
  });

  return response;
}

/**
 * DELETE /api/auth/select-shop
 * Efface la sélection (retour à la page /shop-select ou déconnexion).
 */
export async function DELETE() {
  const response = NextResponse.json({ success: true });
  response.cookies.delete("selected_shop_id");
  return response;
}
