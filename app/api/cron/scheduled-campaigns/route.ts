import { NextResponse } from "next/server";
import { timingSafeEqual } from "crypto";
import { getDb, allShopIds } from "@/lib/db/client";
import { dispatchCampaign } from "@/lib/campaigns/dispatch";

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
  let processed = 0;
  let total = 0;

  for (const shopId of allShopIds()) {
    try {
      const db = getDb(shopId);

      const campaigns = db.prepare(`
        SELECT id, timing FROM campaigns
        WHERE shop_id = ? AND status = 'active'
      `).all(shopId) as { id: string; timing: string }[];

      for (const campaign of campaigns) {
        let timing: {
          immediate?: boolean;
          scheduledDate?: string;
          scheduledTime?: string;
          capDecision?: "queue" | "override" | "exclude";
          capExpiresAt?: string;
        } = {};
        try { timing = JSON.parse(campaign.timing ?? "{}"); } catch { continue; }

        if (timing.immediate !== false) continue;
        if (!timing.scheduledDate) continue;

        const scheduledAt = timing.scheduledTime
          ? `${timing.scheduledDate}T${timing.scheduledTime}:00`
          : `${timing.scheduledDate}T00:00:00`;

        if (scheduledAt > now) continue;

        total++;
        try {
          // Utilise le même dispatchCampaign que l'envoi immédiat —
          // frequency cap, template Maily, segment_type, capDecision tous respectés.
          await dispatchCampaign(campaign.id, shopId, {
            capDecision: timing.capDecision ?? "queue",
            expiresAt:   timing.capExpiresAt,
          });
          processed++;
        } catch (err) {
          console.error(`[cron/scheduled-campaigns] campaign ${campaign.id}:`, err);
        }
      }
    } catch (err) {
      console.error(`[cron/scheduled-campaigns] shopId=${shopId}:`, err);
    }
  }

  return NextResponse.json({ processed, total });
}
