import { NextRequest, NextResponse } from "next/server";
import { timingSafeEqual } from "crypto";
import { getDb, allShopIds } from "@/lib/db/client";

/**
 * GET /api/cron/purge-logs
 * Purge des logs applicatifs anciens (RGPD — durées de conservation).
 *   - audit_logs        : > 12 mois
 *   - sms_logs          : > 90 jours
 *   - campaign_sends    : > 24 mois
 *   - deletion_requests : résolues (approved/rejected) > 3 ans
 * À appeler une fois par semaine (lundi 02:00 via schedule.ts).
 */
export async function GET(request: NextRequest) {
  const cronSecret = process.env.CRON_SECRET ?? "";
  const incoming   = request.headers.get("x-cron-secret") ?? "";
  try {
    if (!cronSecret || !timingSafeEqual(Buffer.from(cronSecret), Buffer.from(incoming)))
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  } catch {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const shopIds = allShopIds();
  let purged = { audit_logs: 0, sms_logs: 0, campaign_sends: 0, deletion_requests: 0 };

  for (const shopId of shopIds) {
    const db = getDb(shopId);

    const r1 = db.prepare(
      "DELETE FROM audit_logs WHERE created_at < datetime('now', '-12 months')"
    ).run();
    purged.audit_logs += r1.changes;

    try {
      const r2 = db.prepare(
        "DELETE FROM sms_logs WHERE sent_at < datetime('now', '-90 days')"
      ).run();
      purged.sms_logs += r2.changes;
    } catch { /* table absente sur certaines DB */ }

    try {
      const r3 = db.prepare(
        "DELETE FROM campaign_sends WHERE sent_at < datetime('now', '-24 months')"
      ).run();
      purged.campaign_sends += r3.changes;
    } catch { /* table absente */ }

    try {
      const r4 = db.prepare(
        `DELETE FROM deletion_requests
         WHERE status IN ('approved', 'rejected')
         AND updated_at < datetime('now', '-3 years')`
      ).run();
      purged.deletion_requests += r4.changes;
    } catch { /* table absente */ }
  }

  console.log("[cron/purge-logs]", purged);
  return NextResponse.json({ ok: true, purged });
}
