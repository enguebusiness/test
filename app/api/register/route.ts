import { NextRequest, NextResponse } from "next/server";
import { getDb, allShopIds } from "@/lib/db/client";
import { getShop } from "@/lib/db/superadmin";
import { createAdminUser } from "@/lib/db/auth";

/**
 * GET /api/register?token=xxx
 * Valide le token et retourne les infos nécessaires au formulaire.
 * Public — pas d'auth requise.
 */
export async function GET(request: NextRequest) {
  const token = request.nextUrl.searchParams.get("token");
  if (!token) return NextResponse.json({ error: "Token manquant" }, { status: 400 });

  // Registration tokens are stored in the shop DB identified by the token itself.
  // We must search across all shops, but tokens encode shopId — try to find it.
  // The token is just stored in each shop's DB, so we must try all shops.
  for (const shopId of allShopIds()) {
    try {
      const db = getDb(shopId);
      const data = db.prepare(`
        SELECT id, role, email, expires_at, used_at, shop_id
        FROM registration_tokens
        WHERE token = ?
      `).get(token) as {
        id: string; role: string; email: string | null;
        expires_at: string; used_at: string | null; shop_id: string;
      } | undefined;

      if (!data) continue;

      if (data.used_at) return NextResponse.json({ error: "Ce lien a déjà été utilisé" }, { status: 410 });
      if (new Date(data.expires_at) < new Date()) return NextResponse.json({ error: "Ce lien a expiré" }, { status: 410 });

      const shop = getShop(shopId);
      const shopName = shop?.name ?? "";

      return NextResponse.json({
        role: data.role,
        email: data.email ?? null,
        shopName,
        shopId,
      });
    } catch {
      // Continue to next shop
    }
  }

  return NextResponse.json({ error: "Lien invalide ou expiré" }, { status: 404 });
}

/**
 * POST /api/register
 * Crée le compte (admin ou seller) et invalide le token.
 * Public — pas d'auth requise.
 */
export async function POST(request: NextRequest) {
  const { token, email, password } = await request.json();

  if (!token || !email || !password) {
    return NextResponse.json({ error: "token, email et password requis" }, { status: 400 });
  }

  if (password.length < 8) {
    return NextResponse.json({ error: "Mot de passe trop court (8 caractères minimum)" }, { status: 400 });
  }

  const { allShopIds } = await import("@/lib/db/client");

  // 1. Find the token across all shops
  let foundShopId: string | null = null;
  let tokenData: { id: string; role: string; shop_id: string; used_at: string | null; expires_at: string } | null = null;

  for (const shopId of allShopIds()) {
    try {
      const db = getDb(shopId);
      const row = db.prepare(`
        SELECT id, role, shop_id, used_at, expires_at
        FROM registration_tokens
        WHERE token = ?
      `).get(token) as {
        id: string; role: string; shop_id: string; used_at: string | null; expires_at: string;
      } | undefined;

      if (row) {
        foundShopId = shopId;
        tokenData = row;
        break;
      }
    } catch {
      // Continue
    }
  }

  if (!tokenData || !foundShopId) {
    return NextResponse.json({ error: "Lien invalide" }, { status: 404 });
  }
  if (tokenData.used_at) {
    return NextResponse.json({ error: "Ce lien a déjà été utilisé" }, { status: 410 });
  }
  if (new Date(tokenData.expires_at) < new Date()) {
    return NextResponse.json({ error: "Ce lien a expiré" }, { status: 410 });
  }

  const { role } = tokenData;
  const shopId = foundShopId;
  const db = getDb(shopId);
  const normalizedEmail = email.trim().toLowerCase();

  // 2. Créer le compte dans la DB du shop
  try {
    await createAdminUser(db, shopId, normalizedEmail, password);
  } catch (err: any) {
    if (err?.message?.includes("UNIQUE") || err?.message?.includes("already registered")) {
      return NextResponse.json({ error: "Cette adresse email est déjà utilisée" }, { status: 409 });
    }
    if (err?.message?.includes("Mot de passe insuffisant")) {
      return NextResponse.json({ error: err.message }, { status: 400 });
    }
    return NextResponse.json({ error: err?.message ?? "Erreur serveur" }, { status: 500 });
  }

  // 3. Marquer le token comme utilisé
  db.prepare("UPDATE registration_tokens SET used_at = ? WHERE id = ?")
    .run(new Date().toISOString(), tokenData.id);

  const shop = getShop(shopId);
  return NextResponse.json({ success: true, role, slug: shop?.slug ?? null });
}
