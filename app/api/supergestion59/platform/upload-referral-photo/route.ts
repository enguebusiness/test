import { NextRequest, NextResponse } from "next/server";
import { PutObjectCommand } from "@aws-sdk/client-s3";
import sharp from "sharp";
import { s3, BUCKET } from "@/lib/minio";
import { requireSuperRole } from "@/lib/supergestion59-guard";
import { setPlatformConfig } from "@/lib/db/superadmin";

const ALLOWED_TYPES = ["image/jpeg", "image/png", "image/webp", "image/avif", "image/heic"];

export async function POST(request: NextRequest) {
  const { response } = await requireSuperRole(request);
  if (response) return response;

  const formData = await request.formData();
  const file = formData.get("file") as File | null;

  if (!file) return NextResponse.json({ error: "Aucun fichier fourni" }, { status: 400 });
  if (!ALLOWED_TYPES.includes(file.type)) {
    return NextResponse.json({ error: "Type non supporté." }, { status: 400 });
  }

  const buffer = Buffer.from(await file.arrayBuffer());

  const webp = await sharp(buffer)
    .resize(400, 400, { fit: "cover", position: "attention" })
    .webp({ quality: 85 })
    .toBuffer();

  const key = "platform/referral-photo.webp";

  await s3.send(new PutObjectCommand({
    Bucket: BUCKET,
    Key: key,
    Body: webp,
    ContentType: "image/webp",
  }));

  const url = `/api/image/${key}`;
  setPlatformConfig("referral_photo_url", url);

  return NextResponse.json({ url });
}
