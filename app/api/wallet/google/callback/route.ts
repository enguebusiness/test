import { NextRequest, NextResponse } from "next/server";
import { timingSafeEqual } from "crypto";
import { getDb, allShopIds } from "@/lib/db/client";

export const runtime = "nodejs";

function timingSafeCompare(a: string, b: string): boolean {
  try {
    const ba = Buffer.from(a); const bb = Buffer.from(b);
    if (ba.length !== bb.length) return false;
    return timingSafeEqual(ba, bb);
  } catch { return false; }
}

/**
 * POST /api/wallet/google/callback?secret=...
 *
 * Google Wallet envoie ce callback (JWT signé RS256) quand un utilisateur
 * sauvegarde ("save") ou supprime ("del") un pass depuis son téléphone.
 * On s'en sert pour ne marquer google_wallet_object_id qu'après la vraie sauvegarde.
 *
 * Sécurité : URL protégée par CRON_SECRET (stocké dans callbackOptions de la classe).
 * On décode le payload JWT sans vérification de signature (l'URL secrète suffit).
 */
export async function POST(request: NextRequest) {
  const secret   = process.env.CRON_SECRET ?? "";
  const incoming = request.nextUrl.searchParams.get("secret") ?? "";
  if (!secret || !timingSafeCompare(secret, incoming)) {
    return new NextResponse(null, { status: 401 });
  }

  const body = await request.text();
  // Google envoie un JWT : header.payload.signature
  const parts = body.trim().split(".");
  if (parts.length < 2) return new NextResponse(null, { status: 400 });

  let payload: { objectId?: string; eventType?: string };
  try {
    payload = JSON.parse(Buffer.from(parts[1], "base64url").toString("utf8"));
  } catch {
    return new NextResponse(null, { status: 400 });
  }

  const { objectId, eventType } = payload;
  if (!objectId || !eventType) return new NextResponse(null, { status: 400 });

  // objectId format: ${ISSUER_ID}.${customerId}
  const issuerId = process.env.GOOGLE_WALLET_ISSUER_ID ?? "";
  if (!objectId.startsWith(`${issuerId}.`)) return new NextResponse(null, { status: 400 });

  const customerId = objectId.slice(issuerId.length + 1);

  for (const shopId of allShopIds()) {
    const db = getDb(shopId);
    const exists = db.prepare("SELECT id FROM customers WHERE id = ? AND shop_id = ? LIMIT 1")
      .get(customerId, shopId);
    if (!exists) continue;

    if (eventType === "save") {
      db.prepare("UPDATE customers SET google_wallet_object_id = ? WHERE id = ? AND shop_id = ?")
        .run(objectId, customerId, shopId);
    } else if (eventType === "del") {
      db.prepare("UPDATE customers SET google_wallet_object_id = NULL WHERE id = ? AND shop_id = ?")
        .run(customerId, shopId);
    }
    return NextResponse.json({ ok: true });
  }

  return new NextResponse(null, { status: 404 });
}
