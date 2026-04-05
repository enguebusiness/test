import { NextRequest, NextResponse } from "next/server";
import { timingSafeEqual } from "crypto";
import { getDb, allShopIds } from "@/lib/db/client";
import { shopKey, decrypt } from "@/lib/db/crypto";
import { sendAppointmentReminderEmail } from "@/lib/email/resend";
import { sendSms } from "@/lib/sms/send";
import { signOptinToken } from "@/lib/utils";
import { parisYMD, parisMidnight, PARIS_TZ } from "@/lib/paris-date";

/**
 * GET /api/cron/appointment-reminders
 * À appeler chaque soir (ex: 20h) via Vercel Cron ou cron externe.
 * Envoie un rappel email aux clientes qui ont un RDV demain.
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

  // Fenêtre : demain 00:00 → demain 23:59 (heure de Paris, DST-aware)
  const todayParis = parisYMD();
  const tomorrowNoon = new Date(Date.UTC(todayParis.year, todayParis.month - 1, todayParis.day + 1, 12));
  const tmr = parisYMD(tomorrowNoon);
  const tomorrowStart = parisMidnight(tmr.year, tmr.month, tmr.day);
  const datNoon = new Date(Date.UTC(tmr.year, tmr.month - 1, tmr.day + 1, 12));
  const dat = parisYMD(datNoon);
  const tomorrowEnd = new Date(parisMidnight(dat.year, dat.month, dat.day).getTime() - 1);

  const tomorrowStartISO = tomorrowStart.toISOString();
  const tomorrowEndISO   = tomorrowEnd.toISOString();

  const shopIds = allShopIds();
  let sent = 0;
  const errors: string[] = [];

  for (const shopId of shopIds) {
    const db = getDb(shopId);
    const key = shopKey(shopId);

    const shop = db.prepare(
      "SELECT id, name, address, shop_type, rebooking_phone, email_header_bg_color, email_header_logo_url, email_header_banner_url FROM shops WHERE id = ? LIMIT 1"
    ).get(shopId) as any;

    if (!shop || shop.shop_type !== "grooming") continue;

    const appointments = db.prepare(`
      SELECT a.id, a.starts_at, a.ends_at, a.service, a.customer_id, a.pet_id
      FROM appointments a
      WHERE a.shop_id = ?
        AND a.status IN ('scheduled','confirmed')
        AND a.starts_at >= ?
        AND a.starts_at <= ?
    `).all(shopId, tomorrowStartISO, tomorrowEndISO) as any[];

    for (const appt of appointments) {
      if (!appt.customer_id) continue;

      const rawCustomer = db.prepare(
        "SELECT id, email, first_name, unsubscribed_at, sms_opted_in, phone_normalized FROM customers WHERE id = ? AND shop_id = ? LIMIT 1"
      ).get(appt.customer_id, shopId) as any;

      if (!rawCustomer) continue;

      const customerEmail    = decrypt(rawCustomer.email, key);
      const customerFirstName = decrypt(rawCustomer.first_name, key);

      const hasEmail = customerEmail && !rawCustomer.unsubscribed_at;
      const hasSms   = rawCustomer.sms_opted_in && rawCustomer.phone_normalized;
      if (!hasEmail && !hasSms) continue;

      let petName: string | null = null;
      if (appt.pet_id) {
        const rawPet = db.prepare(
          "SELECT name FROM pets WHERE id = ? AND shop_id = ? LIMIT 1"
        ).get(appt.pet_id, shopId) as any;
        if (rawPet) petName = decrypt(rawPet.name, key);
      }

      const dateLabel = new Date(appt.starts_at).toLocaleDateString("fr-FR", {
        weekday: "long", day: "numeric", month: "long", timeZone: PARIS_TZ,
      });
      const timeLabel = new Date(appt.starts_at).toLocaleTimeString("fr-FR", {
        hour: "2-digit", minute: "2-digit", timeZone: PARIS_TZ,
      });

      try {
        if (customerEmail && !rawCustomer.unsubscribed_at) {
          const appUrl = process.env.NEXT_PUBLIC_APP_URL ?? "";
          const optinToken = await signOptinToken(shop.id, customerEmail, process.env.OPTIN_SECRET ?? "");
          await sendAppointmentReminderEmail({
            to:             customerEmail,
            firstName:      customerFirstName ?? "",
            shopName:       shop.name ?? "",
            petName,
            service:        appt.service ?? null,
            dateLabel,
            timeLabel,
            shopAddress:    shop.address ?? null,
            rebookingPhone: shop.rebooking_phone ?? null,
            unsubscribeUrl: `${appUrl}/unsubscribe?token=${optinToken}`,
            headerBgColor:   shop.email_header_bg_color   ?? null,
            headerLogoUrl:   shop.email_header_logo_url   ?? null,
            headerBannerUrl: shop.email_header_banner_url ?? null,
          });
          sent++;
        }

        if (rawCustomer.sms_opted_in && rawCustomer.phone_normalized) {
          const petPart = petName ? ` pour ${petName}` : "";
          await sendSms({
            shopId,
            customerId:  rawCustomer.id,
            to:          rawCustomer.phone_normalized,
            messageType: "appointment_reminder",
            message:     `Bonjour ${customerFirstName ?? ""}, rappel : RDV demain à ${timeLabel}${petPart} chez ${shop.name ?? "votre toiletteuse"}. À demain !`,
            senderName:  (shop.name ?? "Recurrence").replace(/[^a-zA-Z0-9]/g, "").slice(0, 11) || "Recurrence",
          });
        }
      } catch (e) {
        errors.push(`${appt.id}: ${e}`);
      }
    }
  }

  return NextResponse.json({ sent, errors: errors.length ? errors : undefined });
}
