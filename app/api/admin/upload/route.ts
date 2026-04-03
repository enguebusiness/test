import { NextRequest, NextResponse } from "next/server";
import { PutObjectCommand } from "@aws-sdk/client-s3";
import sharp from "sharp";
import { s3, BUCKET } from "@/lib/minio";
import { getSupabaseServerClient } from "@/lib/supabase/server";

const ALLOWED_TYPES = ["image/jpeg", "image/png", "image/webp", "image/gif", "image/avif", "image/heic"];
const MAX_SIZE_MB = 10;

/**
 * POST /api/admin/upload
 * Body: multipart/form-data avec champ "file" (image)
 * Compresse en WebP via sharp, stocke dans Minio, retourne l'URL proxy.
 */
export async function POST(req: NextRequest) {
  const supabase = await getSupabaseServerClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) return NextResponse.json({ error: "Non authentifié" }, { status: 401 });

  try {
    const formData = await req.formData();
    const file = formData.get("file") as File | null;

    if (!file) {
      return NextResponse.json({ error: "Aucun fichier fourni" }, { status: 400 });
    }

    if (!ALLOWED_TYPES.includes(file.type)) {
      return NextResponse.json(
        { error: "Type non supporté. Utilisez JPEG, PNG, WebP ou GIF." },
        { status: 400 }
      );
    }

    if (file.size > MAX_SIZE_MB * 1024 * 1024) {
      return NextResponse.json({ error: `Fichier trop lourd (max ${MAX_SIZE_MB} Mo)` }, { status: 400 });
    }

    const buffer = Buffer.from(await file.arrayBuffer());
    const ts = Date.now();

    // Compression WebP — max 800px, qualité 72, strip EXIF
    const compressed = await sharp(buffer)
      .resize(800, 800, { fit: "inside", withoutEnlargement: true })
      .webp({ quality: 72 })
      .toBuffer();

    const key = `products/${ts}.webp`;

    await s3.send(new PutObjectCommand({
      Bucket: BUCKET,
      Key: key,
      Body: compressed,
      ContentType: "image/webp",
    }));

    // URL via le proxy interne — pas besoin de MINIO_PUBLIC_URL
    const url = `/api/image/${key}`;

    return NextResponse.json({ url });
  } catch (err) {
    const message = err instanceof Error ? err.message : String(err);
    console.error("[POST /api/admin/upload]", message);
    return NextResponse.json({ error: message }, { status: 500 });
  }
}
