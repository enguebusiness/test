import { NextRequest, NextResponse } from "next/server";
import { timingSafeEqual } from "crypto";
import { getDb, allShopIds } from "@/lib/db/client";
import { dispatchQueuedEmail } from "@/lib/campaigns/dispatch";

function timingSafeCompare(a: string, b: string): boolean {
  try {
    const ba = Buffer.from(a); const bb = Buffer.from(b);
    if (ba.length !== bb.length) return false;
    return timingSafeEqual(ba, bb);
  } catch { return false; }
}

/**
 * GET /api/cron/process-email-queue
 * Libère la file d'attente email : envoie les emails différés dont
 * le client est repassé sous le cap de fréquence.
 * Appelé quotidiennement par le runner (schedule.ts).
 */
export async function GET(request: NextRequest) {
  const cronSecret = process.env.CRON_SECRET;
  const incoming   = request.headers.get("x-cron-secret") ?? "";
  if (!cronSecret || !timingSafeCompare(cronSecret, incoming)) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const shopIds = allShopIds();
  let totalSent = 0;
  let totalSkipped = 0;

  for (const shopId of shopIds) {
    try {
      const { sent, skipped } = await processQueueForShop(shopId);
      totalSent    += sent;
      totalSkipped += skipped;
    } catch (e) {
      console.error("[process-email-queue] shop", shopId, e);
    }
  }

  return NextResponse.json({ sent: totalSent, skipped: totalSkipped, shops: shopIds.length });
}

async function processQueueForShop(shopId: string) {
  const db = getDb(shopId);

  const shopRow = db.prepare("SELECT frequency_cap_30d FROM shops WHERE id = ? LIMIT 1").get(shopId) as any;
  const cap = shopRow?.frequency_cap_30d ?? 3;
  const now = new Date().toISOString();

  // Expirer les entrées dépassées
  db.prepare(
    "UPDATE email_queue SET status = 'expired' WHERE shop_id = ? AND status = 'queued' AND expires_at < ?"
  ).run(shopId, now);

  // Récupérer les items en attente — plus anciens en premier
  const queued = db.prepare(`
    SELECT id, campaign_id, customer_id
    FROM email_queue
    WHERE shop_id = ? AND status = 'queued'
    ORDER BY queued_at ASC
  `).all(shopId) as { id: string; campaign_id: string; customer_id: string }[];

  let sent = 0;
  let skipped = 0;
  const processedCustomers = new Set<string>();

  for (const item of queued) {
    // Un seul email par client par run
    if (processedCustomers.has(item.customer_id)) continue;

    const { cnt } = db.prepare(
      "SELECT COUNT(*) as cnt FROM campaign_sends WHERE customer_id = ? AND shop_id = ? AND sent_at > datetime('now', '-30 days')"
    ).get(item.customer_id, shopId) as { cnt: number };

    if (cnt >= cap) { skipped++; continue; }

    try {
      const ok = await dispatchQueuedEmail(item.campaign_id, item.customer_id, shopId);
      if (ok) {
        db.prepare("UPDATE email_queue SET status = 'sent', sent_at = ? WHERE id = ?").run(now, item.id);
        sent++;
        processedCustomers.add(item.customer_id);
      }
    } catch (e) {
      console.error("[process-email-queue] item", item.id, e);
    }
  }

  return { sent, skipped };
}
