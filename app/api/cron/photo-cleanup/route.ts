import { NextRequest, NextResponse } from "next/server";
import { timingSafeEqual } from "crypto";
import { DeleteObjectCommand } from "@aws-sdk/client-s3";
import { getDb, allShopIds } from "@/lib/db/client";
import { s3, BUCKET } from "@/lib/minio";

/**
 * GET /api/cron/photo-cleanup
 * À appeler chaque jour via Vercel Cron.
 * Supprime les photos de séance (avant/après) des RDV terminés depuis > 2 ans.
 * Conforme RGPD : conservation proportionnée à la finalité (preuve litige = 2 ans).
 * Ne touche pas aux photos de profil animal ni aux photos produits.
 */
function timingSafeCompare(a: string, b: string): boolean {
  try {
    const ba = Buffer.from(a); const bb = Buffer.from(b);
    if (ba.length !== bb.length) return false;
    return timingSafeEqual(ba, bb);
  } catch { return false; }
}

export async function GET(request: NextRequest) {
  const cronSecret = process.env.CRON_SECRET;
  const incoming = request.headers.get("x-cron-secret") ?? "";
  if (!cronSecret || !timingSafeCompare(cronSecret, incoming)) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const twoYearsAgo = new Date(Date.now() - 2 * 365.25 * 86_400_000).toISOString();
  const shopIds = allShopIds();
  let deleted = 0;
  let total   = 0;
  const errors: string[] = [];

  for (const shopId of shopIds) {
    const db = getDb(shopId);

    // batch de 100 par boutique par exécution
    const appointments = db.prepare(`
      SELECT id, session_photo_url, session_photo_before_url
      FROM appointments
      WHERE shop_id = ?
        AND status = 'completed'
        AND completed_at < ?
        AND (session_photo_url IS NOT NULL OR session_photo_before_url IS NOT NULL)
      LIMIT 100
    `).all(shopId, twoYearsAgo) as any[];

    total += appointments.length;

    for (const appt of appointments) {
      const urls: string[] = [appt.session_photo_url, appt.session_photo_before_url].filter(Boolean);

      for (const url of urls) {
        try {
          const key = url.replace(/^\/api\/image\//, "");
          if (key && key !== url) {
            await s3.send(new DeleteObjectCommand({ Bucket: BUCKET, Key: key }));
          }
        } catch (e) {
          console.warn(`[photo-cleanup] delete failed for ${url}:`, e);
        }
      }

      try {
        db.prepare(
          "UPDATE appointments SET session_photo_url = NULL, session_photo_before_url = NULL WHERE id = ?"
        ).run(appt.id);
        deleted++;
      } catch (e) {
        errors.push(`appt ${appt.id}: ${e}`);
      }
    }
  }

  return NextResponse.json({
    deleted,
    total,
    errors: errors.length ? errors : undefined,
  });
}
