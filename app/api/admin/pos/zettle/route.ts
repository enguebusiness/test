import { NextResponse } from "next/server";
import { cookies } from "next/headers";
import { randomBytes } from "crypto";
import { requireAdmin } from "@/lib/auth-guards";

/**
 * GET /api/admin/pos/zettle
 * Redirige vers la page d'autorisation OAuth Zettle (PayPal Zettle).
 * Un nonce CSRF est stocké en cookie httpOnly pour validation au retour.
 */
export async function GET() {
  const { error: authError, ctx } = await requireAdmin();
  if (authError) return authError;
  const { shopId } = ctx!;

  const clientId = process.env.ZETTLE_CLIENT_ID;
  if (!clientId) return NextResponse.json({ error: "ZETTLE_CLIENT_ID non configuré" }, { status: 500 });

  const appUrl = process.env.NEXT_PUBLIC_APP_URL ?? "https://hooklab.eu";
  const redirectUri = `${appUrl}/api/admin/pos/zettle/callback`;

  const nonce = randomBytes(16).toString("hex");
  const cookieStore = await cookies();
  cookieStore.set("zettle_oauth_nonce", nonce, {
    httpOnly: true,
    secure: true,
    maxAge: 600,
    sameSite: "lax",
  });

  const state = `${shopId}|${nonce}`;

  const params = new URLSearchParams({
    response_type: "code",
    client_id: clientId,
    redirect_uri: redirectUri,
    scope: "READ:PURCHASE WRITE:WEBHOOKS READ:USERINFO",
    state,
  });

  return NextResponse.redirect(`https://oauth.zettle.com/oauth/authorize?${params.toString()}`);
}
