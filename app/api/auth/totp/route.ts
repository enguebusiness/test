import { NextRequest, NextResponse } from "next/server";
import { getDb } from "@/lib/db/client";
import { loginStep2 } from "@/lib/db/auth";

const COOKIE_OPTS = {
  httpOnly: true,
  secure:   process.env.NODE_ENV === "production",
  sameSite: "lax" as const,
  path:     "/",
};

/**
 * POST /api/auth/totp — étape 2 : vérifie le code TOTP et pose le cookie session
 */
export async function POST(request: NextRequest) {
  const { shopId, tempToken, code } = await request.json() as {
    shopId: string; tempToken: string; code: string;
  };

  if (!shopId || !tempToken || !code) {
    return NextResponse.json({ error: "Paramètres manquants" }, { status: 400 });
  }

  const db     = getDb(shopId);
  const result = loginStep2(db, shopId, tempToken, code.replace(/\s/g, ""));

  if (!result.ok) {
    return NextResponse.json({ error: "Code TOTP incorrect ou expiré" }, { status: 401 });
  }

  const response = NextResponse.json({ ok: true });
  response.cookies.set("admin_session", result.sessionToken, {
    ...COOKIE_OPTS,
    maxAge: 7 * 24 * 3_600,
  });
  return response;
}
