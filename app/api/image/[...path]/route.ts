import { NextRequest, NextResponse } from "next/server";
import { GetObjectCommand } from "@aws-sdk/client-s3";
import sharp from "sharp";
import { s3, BUCKET } from "@/lib/minio";

/**
 * GET /api/image/[...path]
 * Proxy qui sert les images stockées dans Minio.
 *
 * Params optionnels pour le cadrage email :
 *   ratio=16:9|4:3|1:1   — ratio cible
 *   zoom=1.5              — facteur de zoom (>1 = plus zoomé)
 *   ox=50                 — position horizontale du cadrage (0-100)
 *   oy=50                 — position verticale du cadrage (0-100)
 */
export async function GET(
  req: NextRequest,
  { params }: { params: Promise<{ path: string[] }> }
) {
  const { path } = await params;
  const key = path.join("/");

  // Prévenir path traversal et caractères dangereux
  if (/\.\./.test(key) || /[^a-zA-Z0-9/_.\-]/.test(key)) {
    return NextResponse.json({ error: "Chemin invalide" }, { status: 400 });
  }

  try {
    const res = await s3.send(new GetObjectCommand({ Bucket: BUCKET, Key: key }));
    const bytes = await res.Body?.transformToByteArray();
    if (!bytes) return NextResponse.json({ error: "Not found" }, { status: 404 });

    const sp = req.nextUrl.searchParams;
    const ratioParam = sp.get("ratio"); // "16:9" | "4:3" | "1:1"
    const forcePng = sp.get("format") === "png";
    const zoom = Math.min(3, Math.max(0.1, parseFloat(sp.get("zoom") ?? "1")));
    const ox = Math.min(100, Math.max(0, parseFloat(sp.get("ox") ?? "50"))) / 100;
    const oy = Math.min(100, Math.max(0, parseFloat(sp.get("oy") ?? "50"))) / 100;

    // Only process if crop or format params are present
    if (ratioParam || Math.abs(zoom - 1) > 0.01 || forcePng) {
      const buf = Buffer.from(bytes);
      const meta = await sharp(buf).metadata();
      const origW = meta.width ?? 600;
      const origH = meta.height ?? 400;

      // Parse target ratio
      let targetRatio = origW / origH;
      if (ratioParam) {
        const [rw, rh] = ratioParam.split(":").map(Number);
        if (rw > 0 && rh > 0) targetRatio = rw / rh;
      }

      // Base crop box that fills the target ratio at zoom=1
      let cropW: number, cropH: number;
      if (origW / origH > targetRatio) {
        cropH = origH;
        cropW = Math.round(origH * targetRatio);
      } else {
        cropW = origW;
        cropH = Math.round(origW / targetRatio);
      }

      // Zoom in/out: clamp to original dimensions so Sharp never overflows (no letterboxing)
      const zoomedW = Math.max(1, Math.min(origW, Math.round(cropW / zoom)));
      const zoomedH = Math.max(1, Math.min(origH, Math.round(cropH / zoom)));

      // Position: center the zoom at (ox, oy) of the original image,
      // matching CSS background-size:cover + transform:scale(zoom) + transformOrigin:ox% oy%
      // The pixel at (ox*origW, oy*origH) is the fixed center — crop box is centered there.
      const left = Math.max(0, Math.min(origW - zoomedW, Math.round(ox * origW - zoomedW / 2)));
      const top  = Math.max(0, Math.min(origH - zoomedH, Math.round(oy * origH - zoomedH / 2)));

      // Output dimensions for email (600px wide standard)
      const outW = 600;
      const outH = Math.round(outW / targetRatio);

      const pipeline = sharp(buf)
        .extract({ left, top, width: zoomedW, height: zoomedH })
        .resize(outW, outH, { fit: "fill" });
      const cropped = await (forcePng ? pipeline.png() : pipeline.webp({ quality: 85 })).toBuffer();

      return new Response(cropped.buffer as ArrayBuffer, {
        headers: {
          "Content-Type": forcePng ? "image/png" : "image/webp",
          "Cache-Control": "public, max-age=31536000, immutable",
        },
      });
    }

    if (forcePng) {
      const png = await sharp(Buffer.from(bytes)).png().toBuffer();
      return new Response(png.buffer as ArrayBuffer, {
        headers: { "Content-Type": "image/png", "Cache-Control": "public, max-age=31536000, immutable" },
      });
    }

    return new Response(bytes.buffer as ArrayBuffer, {
      headers: {
        "Content-Type": res.ContentType ?? "image/webp",
        "Cache-Control": "public, max-age=31536000, immutable",
      },
    });
  } catch {
    return NextResponse.json({ error: "Not found" }, { status: 404 });
  }
}
