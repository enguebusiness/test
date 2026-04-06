import { NextRequest, NextResponse } from "next/server";
import { PutObjectCommand } from "@aws-sdk/client-s3";
import sharp from "sharp";
import { s3, BUCKET } from "@/lib/minio";
import { requireSuperRole } from "@/lib/supergestion59-guard";

interface Params { params: Promise<{ shopId: string }> }

const ALLOWED_TYPES = ["image/jpeg", "image/png", "image/webp", "image/gif", "image/avif"];
const MAX_SIZE_MB = 5;

export async function POST(request: NextRequest, { params }: Params) {
  const { response } = await requireSuperRole(request);
  if (response) return response;

  const { shopId } = await params;

  const formData = await request.formData();
  const file = formData.get("file") as File | null;

  if (!file) return NextResponse.json({ error: "Aucun fichier fourni" }, { status: 400 });
  if (!ALLOWED_TYPES.includes(file.type)) {
    return NextResponse.json({ error: "Type non supporté. Utilisez PNG, JPEG ou WebP." }, { status: 400 });
  }
  if (file.size > MAX_SIZE_MB * 1024 * 1024) {
    return NextResponse.json({ error: `Fichier trop lourd (max ${MAX_SIZE_MB} Mo)` }, { status: 400 });
  }

  const buffer = Buffer.from(await file.arrayBuffer());

  // Store as PNG to preserve transparency and ensure email client compatibility
  const png = await sharp(buffer)
    .resize(400, 130, { fit: "inside", withoutEnlargement: true })
    .png({ compressionLevel: 9 })
    .toBuffer();

  const key = `logos/${shopId}/logo.png`;

  await s3.send(new PutObjectCommand({
    Bucket: BUCKET,
    Key: key,
    Body: png,
    ContentType: "image/png",
  }));

  const url = `/api/image/${key}`;
  return NextResponse.json({ url });
}
