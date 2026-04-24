import { NextRequest, NextResponse } from "next/server";
import { getDb } from "@/lib/db/client";
import { validatePasswordResetToken, consumePasswordResetToken } from "@/lib/db/auth";

/**
 * GET /api/auth/reset-password?token=xxx&shop=yyy
 * Vérifie la validité du token (sans le consommer) pour pré-valider la page.
 */
export async function GET(request: NextRequest) {
  const token  = request.nextUrl.searchParams.get("token") ?? "";
  const shopId = request.nextUrl.searchParams.get("shop") ?? "";

  if (!token || !shopId) {
    return NextResponse.json({ error: "Paramètres manquants" }, { status: 400 });
  }

  try {
    const db     = getDb(shopId);
    const result = validatePasswordResetToken(db, token);
    if (!result) {
      return NextResponse.json({ error: "Lien invalide ou expiré" }, { status: 410 });
    }
    return NextResponse.json({ ok: true });
  } catch {
    return NextResponse.json({ error: "Boutique introuvable" }, { status: 404 });
  }
}

/**
 * POST /api/auth/reset-password
 * Corps : { token, shopId, password }
 * Réinitialise le mot de passe et révoque toutes les sessions actives.
 */
export async function POST(request: NextRequest) {
  const body = await request.json().catch(() => ({})) as {
    token?: string;
    shopId?: string;
    password?: string;
  };

  const { token = "", shopId = "", password = "" } = body;

  if (!token || !shopId || !password) {
    return NextResponse.json({ error: "Paramètres manquants" }, { status: 400 });
  }

  try {
    const db     = getDb(shopId);
    const result = await consumePasswordResetToken(db, shopId, token, password);

    if (!result.ok) {
      return NextResponse.json({ error: result.error }, { status: 400 });
    }

    return NextResponse.json({ ok: true });
  } catch (err) {
    console.error("[reset-password]", err);
    return NextResponse.json({ error: "Erreur serveur" }, { status: 500 });
  }
}
