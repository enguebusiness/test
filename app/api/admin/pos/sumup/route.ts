import { NextResponse } from "next/server";
import { cookies } from "next/headers";
import { randomBytes } from "crypto";
import { requireAdmin } from "@/lib/auth-guards";

/**
 * GET /api/admin/pos/sumup
 * Redirige vers la page d'autorisation OAuth SumUp.
 * Le gérant clique "Connecter SumUp" → atterrit ici → redirigé vers SumUp.
 * Un nonce CSRF est généré et stocké en cookie httpOnly pour validation au retour.
 */
export async function GET() {
  const { error: authError, ctx } = await requireAdmin();
  if (authError) return authError;
  const { shopId } = ctx!;

  const clientId = process.env.SUMUP_CLIENT_ID;
  if (!clientId) return NextResponse.json({ error: "SUMUP_CLIENT_ID non configuré" }, { status: 500 });

  const appUrl = process.env.NEXT_PUBLIC_APP_URL ?? "https://hooklab.eu";
  const redirectUri = `${appUrl}/api/admin/pos/sumup/callback`;

  // Générer un nonce CSRF et le stocker en cookie httpOnly (durée 10 min)
  const nonce = randomBytes(16).toString("hex");
  const cookieStore = await cookies();
  cookieStore.set("sumup_oauth_nonce", nonce, {
    httpOnly: true,
    secure: true,
    maxAge: 600,
    sameSite: "lax",
  });

  // Inclure le nonce dans le state : shopId|nonce
  const state = `${shopId}|${nonce}`;

  const params = new URLSearchParams({
    response_type: "code",
    client_id: clientId,
    redirect_uri: redirectUri,
    scope: "transactions.history user.app-settings user.profile_readonly",
    state,
  });

  return NextResponse.redirect(`https://api.sumup.com/authorize?${params.toString()}`);
}
