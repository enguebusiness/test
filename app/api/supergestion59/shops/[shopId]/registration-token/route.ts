import { getAppUrl } from "@/lib/utils";
import { NextRequest, NextResponse } from "next/server";
import { getDb } from "@/lib/db/client";
import { getShop } from "@/lib/db/superadmin";
import { requireSuperRole } from "@/lib/supergestion59-guard";
import { randomBytes, createHash } from "crypto";

function makeId(): string {
  return createHash("md5").update(randomBytes(16)).digest("hex");
}

function makeToken(): string {
  return randomBytes(32).toString("hex");
}

interface Params { params: Promise<{ shopId: string }> }

export async function POST(_req: NextRequest, { params }: Params) {
  const { response } = await requireSuperRole();
  if (response) return response;

  const { shopId } = await params;

  const shop = getShop(shopId);
  if (!shop) return NextResponse.json({ error: "Boutique introuvable" }, { status: 404 });

  try {
    const db = getDb(shopId);

    // Invalider les anciens tokens admin non utilisés
    db.prepare(`
      UPDATE registration_tokens
      SET used_at = strftime('%Y-%m-%dT%H:%M:%SZ','now')
      WHERE shop_id = ? AND role = 'admin' AND used_at IS NULL
    `).run(shopId);

    // Créer un nouveau token (expire dans 7 jours)
    const token = makeToken();
    const expiresAt = new Date(Date.now() + 7 * 24 * 60 * 60 * 1000).toISOString();
    db.prepare(`
      INSERT INTO registration_tokens (id, shop_id, token, role, expires_at)
      VALUES (?, ?, ?, 'admin', ?)
    `).run(makeId(), shopId, token, expiresAt);

    const appUrl = getAppUrl();
    return NextResponse.json({
      registrationUrl: `${appUrl}/register?token=${token}`,
    });
  } catch (err: unknown) {
    const msg = err instanceof Error ? err.message : String(err);
    return NextResponse.json({ error: msg }, { status: 500 });
  }
}
