import { getAppUrl } from "@/lib/utils";
import { NextResponse } from "next/server";
import { timingSafeEqual } from "crypto";
import { getDb, allShopIds } from "@/lib/db/client";

/**
 * GET /api/cron/scheduled-campaigns
 * Déclenché toutes les heures par le scheduler externe (Dokploy/cron).
 * Envoie les campagnes planifiées dont la date est passée.
 */
function timingSafeCompare(a: string, b: string): boolean {
  try {
    const ba = Buffer.from(a); const bb = Buffer.from(b);
    if (ba.length !== bb.length) return false;
    return timingSafeEqual(ba, bb);
  } catch { return false; }
}

export async function GET(request: import("next/server").NextRequest) {
  const cronSecret = process.env.CRON_SECRET;
  const incoming = request.headers.get("x-cron-secret") ?? "";
  if (!cronSecret || !timingSafeCompare(cronSecret, incoming)) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const now = new Date().toISOString();
  const appUrl = getAppUrl();
  let processed = 0;
  let total = 0;

  const shopIds = allShopIds();
  for (const shopId of shopIds) {
    try {
      const db = getDb(shopId);

      // Find campaigns with status='active', timing->immediate=false, whose scheduled date is past
      const campaigns = db.prepare(`
        SELECT id, shop_id, timing FROM campaigns
        WHERE shop_id = ? AND status = 'active'
      `).all(shopId) as { id: string; shop_id: string; timing: string }[];

      for (const campaign of campaigns) {
        let timing: { immediate?: boolean; scheduledDate?: string; scheduledTime?: string } = {};
        try { timing = JSON.parse(campaign.timing ?? "{}"); } catch { continue; }

        if (timing.immediate !== false) continue;
        if (!timing.scheduledDate) continue;

        const scheduledAt = timing.scheduledTime
          ? `${timing.scheduledDate}T${timing.scheduledTime}:00`
          : `${timing.scheduledDate}T00:00:00`;

        if (scheduledAt > now) continue;

        total++;
        try {
          const res = await fetch(`${appUrl}/api/marketing/send`, {
            method: "POST",
            headers: {
              "Content-Type": "application/json",
              "x-cron-secret": cronSecret,
            },
            body: JSON.stringify({ campaignId: campaign.id, shopId }),
          });
          if (res.ok) processed++;
        } catch (err) {
          console.error(`[cron/scheduled-campaigns] Failed for campaign ${campaign.id}:`, err);
        }
      }
    } catch (err) {
      console.error(`[cron/scheduled-campaigns] shopId=${shopId}:`, err);
    }
  }

  return NextResponse.json({ processed, total });
}
