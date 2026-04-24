import { NextRequest, NextResponse } from "next/server";
import { allShopIds } from "@/lib/db/client";
import { getShop } from "@/lib/db/superadmin";
import { getDb } from "@/lib/db/client";
import { loginStep1 } from "@/lib/db/auth";
import { checkRateLimit } from "@/lib/rate-limit";

const COOKIE_OPTS = {
  httpOnly: true,
  secure:   process.env.NODE_ENV === "production",
  sameSite: "lax" as const,
  path:     "/",
};

/**
 * POST /api/auth/login — email + password
 * Cherche l'utilisateur dans tous les shops actifs.
 * Si TOTP activé → renvoie tempToken (valable 5 min)
 * Sinon         → pose le cookie admin_session directement
 */
export async function POST(request: NextRequest) {
  const body = await request.json() as { email?: string; password?: string };
  const email    = (body.email    ?? "").trim().toLowerCase();
  const password = (body.password ?? "");

  // Délai minimum constant (anti-timing, anti-énumération)
  const minDelay = new Promise(r => setTimeout(r, 200));

  const ip = request.headers.get("x-forwarded-for")?.split(",")[0]?.trim() ?? "unknown";
  const { allowed } = checkRateLimit(`login:${ip}`, 10, 60_000);
  if (!allowed) {
    await minDelay;
    return NextResponse.json({ error: "Trop de tentatives. Réessayez dans une minute." }, { status: 429 });
  }

  if (!email || !password) {
    await minDelay;
    return NextResponse.json({ error: "Email et mot de passe requis" }, { status: 400 });
  }

  let found: Awaited<ReturnType<typeof loginStep1>> | null = null;
  let foundShopId: string | null = null;

  for (const shopId of allShopIds()) {
    const shop = getShop(shopId);
    if (!shop?.active) continue;

    try {
      const db     = getDb(shopId);
      const result = await loginStep1(db, shopId, email, password);
      if (result.ok) {
        found       = result;
        foundShopId = shopId;
        break;
      }
    } catch {
      // Continue vers le prochain shop
    }
  }

  await minDelay;

  if (!found || !foundShopId) {
    return NextResponse.json({ error: "Identifiants incorrects" }, { status: 401 });
  }

  if (found.requires_totp) {
    return NextResponse.json({ requires_totp: true, tempToken: found.tempToken, shopId: foundShopId });
  }

  const response = NextResponse.json({ ok: true });
  response.cookies.set("admin_session", found.sessionToken, {
    ...COOKIE_OPTS,
    maxAge: 7 * 24 * 3_600,
  });
  return response;
}
