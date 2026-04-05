import { NextRequest, NextResponse } from "next/server";
import { timingSafeEqual } from "crypto";
import { getDb, allShopIds } from "@/lib/db/client";
import { shopKey, decrypt } from "@/lib/db/crypto";
import { sendGroomingReengagementEmail } from "@/lib/email/resend";
import { signOptinToken } from "@/lib/utils";
import { renderTemplateBlockEmail } from "@/lib/campaigns/templateBlocks";
import { Resend } from "resend";

/**
 * GET /api/cron/grooming-reengagement
 * À appeler chaque matin via Vercel Cron ou cron externe.
 * Relance les clientes grooming absentes depuis ~30j ou ~45j (±3j).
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

  const shopIds = allShopIds();
  const appUrl  = process.env.NEXT_PUBLIC_APP_URL ?? "";
  let totalSent = 0;
  const errors: string[] = [];
  const now = Date.now();

  // Fenêtres cibles : 28-32j (≈30j) et 43-47j (≈45j)
  const WINDOWS = [
    { min: 28, max: 32, days: 30 },
    { min: 43, max: 47, days: 45 },
  ];

  for (const shopId of shopIds) {
    const db  = getDb(shopId);
    const key = shopKey(shopId);

    const shop = db.prepare(
      "SELECT id, name, slug, shop_type, active, rebooking_phone, email_header_bg_color, email_header_logo_url, email_header_banner_url FROM shops WHERE id = ? LIMIT 1"
    ).get(shopId) as any;

    if (!shop || shop.shop_type !== "grooming" || !shop.active) continue;

    for (const window of WINDOWS) {
      const minDate = new Date(now - window.max * 86_400_000).toISOString();
      const maxDate = new Date(now - window.min * 86_400_000).toISOString();

      const rawCustomers = db.prepare(`
        SELECT id, email, first_name, last_visit_at, unsubscribed_at
        FROM customers
        WHERE shop_id = ?
          AND opted_in = 1
          AND unsubscribed_at IS NULL
          AND last_visit_at IS NOT NULL
          AND last_visit_at >= ?
          AND last_visit_at <= ?
      `).all(shopId, minDate, maxDate) as any[];

      for (const rawCustomer of rawCustomers) {
        const customerEmail     = decrypt(rawCustomer.email, key);
        const customerFirstName = decrypt(rawCustomer.first_name, key);

        if (!customerEmail) continue;

        // Vérifier qu'il n'y a pas de RDV futur
        const futureAppt = db.prepare(`
          SELECT id FROM appointments
          WHERE shop_id = ?
            AND customer_id = ?
            AND starts_at >= ?
            AND status NOT IN ('cancelled','no_show')
          LIMIT 1
        `).get(shopId, rawCustomer.id, new Date().toISOString()) as any;

        if (futureAppt) continue;

        // Dernier animal du client
        const rawPet = db.prepare(
          "SELECT name FROM pets WHERE shop_id = ? AND customer_id = ? ORDER BY created_at DESC LIMIT 1"
        ).get(shopId, rawCustomer.id) as any;
        const petName = rawPet ? decrypt(rawPet.name, key) : null;

        const bookingUrl    = `${appUrl}/book/${shop.slug}`;
        const optinToken    = await signOptinToken(shopId, customerEmail, process.env.OPTIN_SECRET ?? "");
        const unsubscribeUrl = `${appUrl}/unsubscribe?token=${optinToken}`;

        try {
          const blocksHtml = await renderTemplateBlockEmail(shopId, "reengagement", {
            firstName: customerFirstName ?? "",
            shopName: shop.name,
            unsubscribeUrl,
          });
          if (blocksHtml) {
            const from = process.env.RESEND_FROM_EMAIL ?? "noreply@hooklab.eu";
            await new Resend(process.env.RESEND_API_KEY ?? "").emails.send({
              from: `"${shop.name.replace(/"/g, "'")}" <${from}>`,
              to: customerEmail,
              subject: `On ne vous a pas vu depuis un moment…`,
              html: blocksHtml,
            });
          } else {
            await sendGroomingReengagementEmail({
              to:             customerEmail,
              firstName:      customerFirstName ?? "",
              shopName:       shop.name,
              petName,
              daysSinceLast:  window.days,
              bookingUrl,
              rebookingPhone: shop.rebooking_phone ?? null,
              unsubscribeUrl,
              headerBgColor:  shop.email_header_bg_color   ?? null,
              headerLogoUrl:  shop.email_header_logo_url   ?? null,
              headerBannerUrl: shop.email_header_banner_url ?? null,
            });
          }
          totalSent++;
        } catch (e) {
          errors.push(`${rawCustomer.id}: ${e}`);
        }
      }
    }
  }

  return NextResponse.json({ sent: totalSent, errors: errors.length ? errors : undefined });
}
