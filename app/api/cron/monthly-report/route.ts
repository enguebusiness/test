import { NextRequest, NextResponse } from "next/server";
import { timingSafeEqual } from "crypto";
import { getDb, allShopIds } from "@/lib/db/client";
import { shopKey, decrypt } from "@/lib/db/crypto";
import { sendMonthlyReport } from "@/lib/email/resend";
import { parisYMD, parisMidnight, PARIS_TZ } from "@/lib/paris-date";

/**
 * GET /api/cron/monthly-report
 * À appeler le 1er de chaque mois (ex: 08h00) via Vercel Cron.
 * Envoie à chaque gérant(e) un résumé du mois écoulé.
 */
function timingSafeCompare(a: string, b: string): boolean {
  try {
    const ba = Buffer.from(a); const bb = Buffer.from(b);
    if (ba.length !== bb.length) return false;
    return timingSafeEqual(ba, bb);
  } catch { return false; }
}

export async function GET(request: NextRequest) {
  const cronSecret = process.env.CRON_SECRET;
  const incoming = request.headers.get("x-cron-secret") ?? "";
  if (!cronSecret || !timingSafeCompare(cronSecret, incoming)) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  // Mois dernier (heure de Paris, DST-aware)
  const { year, month } = parisYMD();
  const lmNoon   = new Date(Date.UTC(year, month - 2, 1, 12));
  const { year: lmY, month: lmM } = parisYMD(lmNoon);
  const startIso = parisMidnight(lmY, lmM, 1).toISOString();
  const endIso   = parisMidnight(year, month, 1).toISOString();
  const monthLabel = new Date(startIso).toLocaleDateString("fr-FR", {
    month: "long", year: "numeric", timeZone: PARIS_TZ,
  });

  const shopIds = allShopIds();
  let totalSent = 0;
  const errors: string[] = [];

  for (const shopId of shopIds) {
    const db  = getDb(shopId);
    const key = shopKey(shopId);

    const shop = db.prepare(
      "SELECT id, name, active FROM shops WHERE id = ? LIMIT 1"
    ).get(shopId) as any;

    if (!shop || !shop.active) continue;

    // Email admin depuis admin_users
    const rawAdmin = db.prepare(
      "SELECT email FROM admin_users WHERE shop_id = ? LIMIT 1"
    ).get(shopId) as any;
    if (!rawAdmin) continue;

    const ownerEmail = decrypt(rawAdmin.email, key);
    if (!ownerEmail) continue;

    const newCustomers = (db.prepare(
      "SELECT COUNT(*) as n FROM customers WHERE shop_id = ? AND created_at >= ? AND created_at < ?"
    ).get(shopId, startIso, endIso) as any).n ?? 0;

    const totalVisits = (db.prepare(
      "SELECT COUNT(*) as n FROM visits WHERE shop_id = ? AND created_at >= ? AND created_at < ?"
    ).get(shopId, startIso, endIso) as any).n ?? 0;

    const vouchersIssued = (db.prepare(
      "SELECT COUNT(*) as n FROM vouchers WHERE shop_id = ? AND created_at >= ? AND created_at < ?"
    ).get(shopId, startIso, endIso) as any).n ?? 0;

    const vouchersRedeemed = (db.prepare(
      "SELECT COUNT(*) as n FROM vouchers WHERE shop_id = ? AND redeemed_at IS NOT NULL AND redeemed_at >= ? AND redeemed_at < ?"
    ).get(shopId, startIso, endIso) as any).n ?? 0;

    try {
      await sendMonthlyReport({
        to:               ownerEmail,
        shopName:         shop.name,
        month:            monthLabel,
        newCustomers,
        totalVisits,
        vouchersIssued,
        vouchersRedeemed,
      });
      totalSent++;
    } catch (e) {
      errors.push(`${shopId}: ${e}`);
    }
  }

  return NextResponse.json({ sent: totalSent, errors: errors.length ? errors : undefined });
}
