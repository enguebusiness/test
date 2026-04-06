import { getAppUrl } from "@/lib/utils";
import { NextResponse } from "next/server";
import { requireAdmin } from "@/lib/auth-guards";
import { getDb } from "@/lib/db/client";
import { randomBytes, createHash } from "crypto";

function opaqueId() {
  return createHash("md5").update(randomBytes(16)).digest("hex");
}

/**
 * POST /api/admin/seller-registration-token
 * La gérante génère un lien d'inscription à usage unique pour le compte vendeuse partagé.
 * Valable 7 jours — après quoi un nouveau lien peut être régénéré.
 */
export async function POST() {
  const { error: authError, ctx } = await requireAdmin();
  if (authError) return authError;
  const { shopId } = ctx!;

  const db = getDb(shopId);

  // Invalider les anciens tokens seller non utilisés pour cette boutique
  db.prepare(
    "UPDATE registration_tokens SET used_at = ? WHERE shop_id = ? AND role = 'seller' AND used_at IS NULL"
  ).run(new Date().toISOString(), shopId);

  // Créer un nouveau token
  const id = opaqueId();
  const token = randomBytes(32).toString("hex");
  const now = new Date().toISOString();
  const expiresAt = new Date(Date.now() + 7 * 24 * 60 * 60 * 1000).toISOString();

  try {
    db.prepare(
      "INSERT INTO registration_tokens (id, shop_id, token, role, created_at, expires_at) VALUES (?, ?, ?, 'seller', ?, ?)"
    ).run(id, shopId, token, now, expiresAt);
  } catch (e: any) {
    return NextResponse.json({ error: e.message }, { status: 500 });
  }

  const appUrl = getAppUrl();
  return NextResponse.json({
    registrationUrl: `${appUrl}/register?token=${token}`,
  });
}
