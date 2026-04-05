import { NextRequest, NextResponse } from "next/server";
import { timingSafeEqual } from "crypto";
import { DeleteObjectCommand } from "@aws-sdk/client-s3";
import { getSupabaseAdminClient } from "@/lib/supabase/admin";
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

  const admin = getSupabaseAdminClient();
  const twoYearsAgo = new Date(Date.now() - 2 * 365.25 * 86_400_000).toISOString();

  // Trouver les RDV avec photos, terminés il y a plus de 2 ans
  const { data: appointments, error } = await (admin as any)
    .from("appointments")
    .select("id, session_photo_url, session_photo_before_url")
    .eq("status", "completed")
    .lt("completed_at", twoYearsAgo)
    .or("session_photo_url.not.is.null,session_photo_before_url.not.is.null")
    .limit(100); // batch de 100 par exécution pour éviter les timeouts

  if (error) {
    console.error("[photo-cleanup] query error:", error.message);
    return NextResponse.json({ error: error.message }, { status: 500 });
  }

  if (!appointments?.length) {
    return NextResponse.json({ deleted: 0 });
  }

  let deleted = 0;
  const errors: string[] = [];

  for (const appt of appointments) {
    const urls: string[] = [appt.session_photo_url, appt.session_photo_before_url].filter(Boolean);

    // Supprimer chaque fichier de Minio
    for (const url of urls) {
      try {
        // URL format: /api/image/products/1234567890.webp → key: products/1234567890.webp
        const key = url.replace(/^\/api\/image\//, "");
        if (key && key !== url) {
          await s3.send(new DeleteObjectCommand({ Bucket: BUCKET, Key: key }));
        }
      } catch (e) {
        // Ne pas bloquer si le fichier n'existe déjà plus
        console.warn(`[photo-cleanup] delete failed for ${url}:`, e);
      }
    }

    // NULLifier les colonnes photo
    const { error: updateErr } = await admin
      .from("appointments")
      .update({ session_photo_url: null, session_photo_before_url: null })
      .eq("id", appt.id);

    if (updateErr) {
      errors.push(`appt ${appt.id}: ${updateErr.message}`);
    } else {
      deleted++;
    }
  }

  return NextResponse.json({
    deleted,
    total: appointments.length,
    errors: errors.length ? errors : undefined,
  });
}
