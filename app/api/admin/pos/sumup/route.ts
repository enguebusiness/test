import { NextResponse } from "next/server";
import { getSupabaseServerClient, getShopId } from "@/lib/supabase/server";

/**
 * GET /api/admin/pos/sumup
 * Redirige vers la page d'autorisation OAuth SumUp.
 * Le gérant clique "Connecter SumUp" → atterrit ici → redirigé vers SumUp.
 */
export async function GET() {
  const supabase = await getSupabaseServerClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user || user.app_metadata?.role !== "admin") {
    return NextResponse.json({ error: "Non autorisé" }, { status: 403 });
  }

  const shopId = await getShopId();
  if (!shopId) return NextResponse.json({ error: "Boutique non configurée" }, { status: 403 });

  const clientId = process.env.SUMUP_CLIENT_ID;
  if (!clientId) return NextResponse.json({ error: "SUMUP_CLIENT_ID non configuré" }, { status: 500 });

  const appUrl = process.env.NEXT_PUBLIC_APP_URL ?? "https://hooklab.eu";
  const redirectUri = `${appUrl}/api/admin/pos/sumup/callback`;

  const params = new URLSearchParams({
    response_type: "code",
    client_id: clientId,
    redirect_uri: redirectUri,
    scope: "transactions.history user.app-settings user.profile_readonly",
    state: shopId, // permet de retrouver le shop dans le callback
  });

  return NextResponse.redirect(`https://api.sumup.com/authorize?${params.toString()}`);
}
