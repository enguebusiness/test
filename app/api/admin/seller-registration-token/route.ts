import { NextResponse } from "next/server";
import { getSupabaseServerClient, getShopId } from "@/lib/supabase/server";
import { getSupabaseAdminClient } from "@/lib/supabase/admin";

/**
 * POST /api/admin/seller-registration-token
 * La gérante génère un lien d'inscription à usage unique pour le compte vendeuse partagé.
 * Valable 7 jours — après quoi un nouveau lien peut être régénéré.
 */
export async function POST() {
  const supabase = await getSupabaseServerClient();
  const { data: { user } } = await supabase.auth.getUser();

  if (!user || user.app_metadata?.role !== "admin") {
    return NextResponse.json({ error: "Accès réservé à la gérante" }, { status: 403 });
  }

  const shopId = await getShopId();
  if (!shopId) return NextResponse.json({ error: "Boutique non configurée" }, { status: 403 });

  const admin = getSupabaseAdminClient();

  // Invalider les anciens tokens seller non utilisés pour cette boutique
  await admin
    .from("registration_tokens")
    .update({ used_at: new Date().toISOString() })
    .eq("shop_id", shopId)
    .eq("role", "seller")
    .is("used_at", null);

  // Créer un nouveau token
  const { data: tokenData, error } = await admin
    .from("registration_tokens")
    .insert({ shop_id: shopId, role: "seller" })
    .select("token")
    .single();

  if (error) return NextResponse.json({ error: error.message }, { status: 500 });

  const appUrl = process.env.NEXT_PUBLIC_APP_URL ?? "";
  return NextResponse.json({
    registrationUrl: `${appUrl}/register?token=${tokenData.token}`,
  });
}
