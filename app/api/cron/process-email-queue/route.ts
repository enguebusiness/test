import { NextRequest, NextResponse } from "next/server";
import { getDb } from "@/lib/db/client";
import { dispatchQueuedEmail } from "@/lib/campaigns/dispatch";

// Called by a cron job (e.g. daily). Accepts a shopId in the body.
export async function POST(request: NextRequest) {
  const cronSecret = process.env.CRON_SECRET ?? "";
  const authHeader = request.headers.get("x-cron-secret");
  if (cronSecret && authHeader !== cronSecret) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const body = await request.json().catch(() => ({}));
  const shopId = body.shopId as string | undefined;

  if (!shopId) {
    return NextResponse.json({ error: "shopId requis" }, { status: 400 });
  }

  const result = await processQueueForShop(shopId);
  return NextResponse.json(result);
}

async function processQueueForShop(shopId: string) {
  const db = getDb(shopId);

  const shopRow = db.prepare("SELECT frequency_cap_30d FROM shops WHERE id = ? LIMIT 1").get(shopId) as any;
  const cap = shopRow?.frequency_cap_30d ?? 3;
  const now = new Date().toISOString();

  // Expire old items first
  db.prepare(
    "UPDATE email_queue SET status = 'expired' WHERE shop_id = ? AND status = 'queued' AND expires_at < ?"
  ).run(shopId, now);

  // Get queued items — oldest first
  const queued = db.prepare(`
    SELECT eq.id, eq.campaign_id, eq.customer_id, eq.estimated_send_at
    FROM email_queue eq
    WHERE eq.shop_id = ? AND eq.status = 'queued'
    ORDER BY eq.queued_at ASC
  `).all(shopId) as { id: string; campaign_id: string; customer_id: string; estimated_send_at: string | null }[];

  let sent = 0;
  let skipped = 0;

  // Don't send 2 queued emails to the same customer in the same run
  const processedCustomers = new Set<string>();

  for (const item of queued) {
    if (processedCustomers.has(item.customer_id)) continue;

    const countRow = db.prepare(
      "SELECT COUNT(*) as cnt FROM campaign_sends WHERE customer_id = ? AND shop_id = ? AND sent_at > datetime('now', '-30 days')"
    ).get(item.customer_id, shopId) as { cnt: number };

    if (countRow.cnt >= cap) {
      skipped++;
      continue;
    }

    try {
      const ok = await dispatchQueuedEmail(item.campaign_id, item.customer_id, shopId);
      if (ok) {
        db.prepare("UPDATE email_queue SET status = 'sent', sent_at = ? WHERE id = ?").run(now, item.id);
        sent++;
        processedCustomers.add(item.customer_id);
      }
    } catch (e) {
      console.error("[process-email-queue] error for item", item.id, e);
    }
  }

  return { sent, skipped };
}
