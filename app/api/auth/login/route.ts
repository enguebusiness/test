import { NextRequest, NextResponse } from "next/server";
import { getShopBySlug } from "@/lib/db/superadmin";
import { getDb } from "@/lib/db/client";
import { loginStep1 } from "@/lib/db/auth";

const COOKIE_OPTS = {
  httpOnly: true,
  secure:   process.env.NODE_ENV === "production",
  sameSite: "lax" as const,
  path:     "/",
};

/**
 * POST /api/auth/login — étape 1 : slug + email + password
 * Si TOTP activé → renvoie tempToken (valable 5 min)
 * Sinon         → pose le cookie admin_session directement
 */
export async function POST(request: NextRequest) {
  const { slug, email, password } = await request.json() as {
    slug: string; email: string; password: string;
  };

  if (!slug?.trim() || !email?.trim() || !password) {
    return NextResponse.json({ error: "Tous les champs sont requis" }, { status: 400 });
  }

  const shop = getShopBySlug(slug.trim().toLowerCase());
  if (!shop || !shop.active) {
    // Timing constant pour éviter l'énumération des slugs
    await new Promise(r => setTimeout(r, 200));
    return NextResponse.json({ error: "Identifiants incorrects" }, { status: 401 });
  }

  const db = getDb(shop.id);

  const [result] = await Promise.all([
    loginStep1(db, shop.id, email.trim().toLowerCase(), password),
    new Promise(r => setTimeout(r, 200)), // timing safe
  ]);

  if (!result.ok) {
    return NextResponse.json({ error: "Identifiants incorrects" }, { status: 401 });
  }

  if (result.requires_totp) {
    return NextResponse.json({ requires_totp: true, tempToken: result.tempToken, shopId: shop.id });
  }

  // Connexion directe (pas de TOTP configuré) → cookie session
  const response = NextResponse.json({ ok: true });
  response.cookies.set("admin_session", result.sessionToken, {
    ...COOKIE_OPTS,
    maxAge: 7 * 24 * 3_600,
  });
  return response;
}
