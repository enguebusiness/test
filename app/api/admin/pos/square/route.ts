import { NextResponse } from "next/server";
import { cookies } from "next/headers";
import { randomBytes } from "crypto";
import { requireAdmin } from "@/lib/auth-guards";

/**
 * GET /api/admin/pos/square
 * Redirige vers la page d'autorisation OAuth Square.
 * Un nonce CSRF est stocké en cookie httpOnly pour validation au retour.
 */
export async function GET() {
  const { error: authError, ctx } = await requireAdmin();
  if (authError) return authError;
  const { shopId } = ctx!;

  const clientId = process.env.SQUARE_APP_ID;
  if (!clientId) return NextResponse.json({ error: "SQUARE_APP_ID non configuré" }, { status: 500 });

  const appUrl = process.env.NEXT_PUBLIC_APP_URL ?? "https://hooklab.eu";
  const redirectUri = `${appUrl}/api/admin/pos/square/callback`;

  const nonce = randomBytes(16).toString("hex");
  const cookieStore = await cookies();
  cookieStore.set("square_oauth_nonce", nonce, {
    httpOnly: true,
    secure: true,
    maxAge: 600,
    sameSite: "lax",
  });

  const state = `${shopId}|${nonce}`;

  const params = new URLSearchParams({
    client_id: clientId,
    scope: "PAYMENTS_READ ORDERS_READ CUSTOMERS_READ",
    session: "false",
    state,
  });

  return NextResponse.redirect(`https://connect.squareup.com/oauth2/authorize?${params.toString()}`);
}
