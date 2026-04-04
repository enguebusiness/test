import { NextRequest, NextResponse } from "next/server";
import { PutObjectCommand } from "@aws-sdk/client-s3";
import sharp from "sharp";
import { s3, BUCKET } from "@/lib/minio";
import { getSupabaseServerClient } from "@/lib/supabase/server";

const ALLOWED_TYPES = ["image/jpeg", "image/png", "image/webp", "image/gif", "image/avif", "image/heic"];
const MAX_SIZE_MB = 10;

// Dimensions cibles selon le type d'asset
const DIMENSIONS: Record<string, { width: number; height: number; fit: "cover" | "inside" | "contain" }> = {
  strip:  { width: 1125, height: 432,  fit: "cover" },   // Apple Wallet strip image
  banner: { width: 1200, height: 400,  fit: "cover" },   // Email banner
  logo:   { width: 320,  height: 160,  fit: "inside" },  // Logo boutique
};

/**
 * POST /api/admin/upload-template-asset?type=strip|banner|logo
 * Upload d'un asset image pour les templates de campagnes.
 * Stocké dans Minio sous templates/{type}/{timestamp}.webp
 */
export async function POST(req: NextRequest) {
  const supabase = await getSupabaseServerClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user || user.app_metadata?.role !== "admin") {
    return NextResponse.json({ error: "Non autorisé" }, { status: 403 });
  }

  const type = req.nextUrl.searchParams.get("type") ?? "banner";
  const dim = DIMENSIONS[type] ?? DIMENSIONS.banner;

  try {
    const formData = await req.formData();
    const file = formData.get("file") as File | null;

    if (!file) return NextResponse.json({ error: "Aucun fichier fourni" }, { status: 400 });
    if (!ALLOWED_TYPES.includes(file.type)) {
      return NextResponse.json({ error: "Type non supporté. Utilisez JPEG, PNG ou WebP." }, { status: 400 });
    }
    if (file.size > MAX_SIZE_MB * 1024 * 1024) {
      return NextResponse.json({ error: `Fichier trop lourd (max ${MAX_SIZE_MB} Mo)` }, { status: 400 });
    }

    const buffer = Buffer.from(await file.arrayBuffer());
    const ts = Date.now();

    const compressed = await sharp(buffer)
      .resize(dim.width, dim.height, { fit: dim.fit, withoutEnlargement: true })
      .webp({ quality: 82 })
      .toBuffer();

    const key = `templates/${type}/${ts}.webp`;

    await s3.send(new PutObjectCommand({
      Bucket: BUCKET,
      Key: key,
      Body: compressed,
      ContentType: "image/webp",
    }));

    return NextResponse.json({ url: `/api/image/${key}` });
  } catch (err) {
    const message = err instanceof Error ? err.message : String(err);
    console.error("[upload-template-asset]", message);
    return NextResponse.json({ error: message }, { status: 500 });
  }
}
