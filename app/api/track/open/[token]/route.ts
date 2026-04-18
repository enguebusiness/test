import { NextRequest, NextResponse } from "next/server";
import { getDb, allShopIds } from "@/lib/db/client";

// 1×1 transparent GIF
const PIXEL = Buffer.from(
  "R0lGODlhAQABAIAAAAAAAP///yH5BAEAAAAALAAAAAABAAEAAAIBRAA7",
  "base64"
);

export async function GET(
  _req: NextRequest,
  { params }: { params: Promise<{ token: string }> }
) {
  // Campaign IDs are MD5 hex (32 chars) or UUID (36 chars with dashes)
  const VALID_ID_RE = /^[0-9a-f-]{12,40}$/i;

  try {
    const { token } = await params;
    const campaignId = Buffer.from(token, "base64url").toString("utf8");

    if (campaignId && VALID_ID_RE.test(campaignId)) {
      // Fire and forget — find the campaign across shops and increment open count
      setImmediate(() => {
        try {
          for (const shopId of allShopIds()) {
            const db = getDb(shopId);
            const info = db.prepare(
              "UPDATE campaigns SET open_count = COALESCE(open_count, 0) + 1 WHERE id = ? AND shop_id = ?"
            ).run(campaignId, shopId);
            if (info.changes > 0) break;
          }
        } catch {
          // Ignore errors — tracking must never break delivery
        }
      });
    }
  } catch {
    // Ignore errors — always return the pixel
  }

  return new NextResponse(PIXEL, {
    status: 200,
    headers: {
      "Content-Type": "image/gif",
      "Cache-Control": "no-store, no-cache, must-revalidate, proxy-revalidate",
      "Pragma": "no-cache",
      "Expires": "0",
    },
  });
}
