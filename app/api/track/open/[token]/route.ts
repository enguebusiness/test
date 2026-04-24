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
    const decoded = Buffer.from(token, "base64url").toString("utf8");
    const [campaignId, customerId] = decoded.split(":");

    if (campaignId && VALID_ID_RE.test(campaignId)) {
      setImmediate(() => {
        try {
          for (const shopId of allShopIds()) {
            const db = getDb(shopId);
            if (customerId) {
              // Token nouveau format (campaignId:customerId) — on ne compte qu'une ouverture unique
              const exists = db.prepare("SELECT 1 FROM campaigns WHERE id = ? AND shop_id = ? LIMIT 1").get(campaignId, shopId);
              if (!exists) continue; // pas dans ce shop, on cherche dans le suivant
              const markInfo = db.prepare(
                "UPDATE campaign_sends SET opened_at = datetime('now') WHERE campaign_id = ? AND customer_id = ? AND shop_id = ? AND opened_at IS NULL"
              ).run(campaignId, customerId, shopId);
              if (markInfo.changes > 0) {
                // Première ouverture pour ce client → incrémenter le compteur unique
                db.prepare(
                  "UPDATE campaigns SET open_count = COALESCE(open_count, 0) + 1 WHERE id = ? AND shop_id = ?"
                ).run(campaignId, shopId);
              }
              break; // campaign trouvée dans ce shop (qu'elle soit déjà ouverte ou non)
            } else {
              // Ancien format (campaignId seul) — comportement legacy
              const info = db.prepare(
                "UPDATE campaigns SET open_count = COALESCE(open_count, 0) + 1 WHERE id = ? AND shop_id = ?"
              ).run(campaignId, shopId);
              if (info.changes > 0) break;
            }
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
