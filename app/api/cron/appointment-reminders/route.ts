import { NextRequest, NextResponse } from "next/server";
import { timingSafeEqual } from "crypto";
import { getSupabaseAdminClient } from "@/lib/supabase/admin";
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

  const admin = getSupabaseAdminClient();

  // Fenêtre : demain 00:00 → demain 23:59 (heure de Paris, DST-aware)
  const todayParis = parisYMD();
  // "Demain" = today + 1 day (use noon UTC to avoid DST edge cases)
  const tomorrowNoon = new Date(Date.UTC(todayParis.year, todayParis.month - 1, todayParis.day + 1, 12));
  const tmr = parisYMD(tomorrowNoon);
  const tomorrowStart = parisMidnight(tmr.year, tmr.month, tmr.day);
  // Day after tomorrow's midnight − 1ms = tomorrow 23:59:59.999 Paris time
  const datNoon = new Date(Date.UTC(tmr.year, tmr.month - 1, tmr.day + 1, 12));
  const dat = parisYMD(datNoon);
  const tomorrowEnd = new Date(parisMidnight(dat.year, dat.month, dat.day).getTime() - 1);

  // Récupérer tous les RDV de demain (scheduled ou confirmed) pour les boutiques grooming
  const { data: appointments } = await admin
    .from("appointments")
    .select(`
      id, starts_at, ends_at, service,
      customer:customers(id, first_name, email, unsubscribed_at, sms_opted_in, phone_normalized),
      pet:pets(name),
      shop:shops!inner(id, name, address, shop_type, rebooking_phone, email_header_bg_color, email_header_logo_url, email_header_banner_url)
    `)
    .eq("shop.shop_type", "grooming")
    .in("status", ["scheduled", "confirmed"])
    .gte("starts_at", tomorrowStart.toISOString())
    .lte("starts_at", tomorrowEnd.toISOString());

  if (!appointments?.length) {
    return NextResponse.json({ sent: 0, message: "Aucun RDV demain" });
  }

  let sent = 0;
  const errors: string[] = [];

  for (const appt of appointments) {
    const shop = (appt as any).shop;
    if (shop?.shop_type !== "grooming") continue;

    const customer = (appt as any).customer;
    const hasEmail = customer?.email && !customer?.unsubscribed_at;
    const hasSms   = customer?.sms_opted_in && customer?.phone_normalized;
    if (!hasEmail && !hasSms) continue;

    const pet = (appt as any).pet;
    const dateLabel = new Date(appt.starts_at).toLocaleDateString("fr-FR", {
      weekday: "long", day: "numeric", month: "long", timeZone: PARIS_TZ,
    });
    const timeLabel = new Date(appt.starts_at).toLocaleTimeString("fr-FR", {
      hour: "2-digit", minute: "2-digit", timeZone: PARIS_TZ,
    });

    try {
      // Email reminder (si non désabonné)
      if (customer?.email && !customer?.unsubscribed_at) {
        const appUrl = process.env.NEXT_PUBLIC_APP_URL ?? "";
        const optinToken = await signOptinToken(shop.id, customer.email, process.env.OPTIN_SECRET ?? "");
        await sendAppointmentReminderEmail({
          to:             customer.email,
          firstName:      customer.first_name ?? "",
          shopName:       shop.name ?? "",
          petName:        pet?.name ?? null,
          service:        appt.service ?? null,
          dateLabel,
          timeLabel,
          shopAddress:    shop.address ?? null,
          rebookingPhone: (shop as any).rebooking_phone          ?? null,
          unsubscribeUrl: `${appUrl}/unsubscribe?token=${optinToken}`,
          headerBgColor:   (shop as any).email_header_bg_color   ?? null,
          headerLogoUrl:   (shop as any).email_header_logo_url   ?? null,
          headerBannerUrl: (shop as any).email_header_banner_url ?? null,
        });
        sent++;
      }

      // SMS reminder (si opt-in et numéro normalisé)
      if (customer?.sms_opted_in && customer?.phone_normalized) {
        const petPart = pet?.name ? ` pour ${pet.name}` : "";
        await sendSms({
          shopId:      (shop as any).id,
          customerId:  (customer as any).id ?? null,
          to:          customer.phone_normalized,
          messageType: "appointment_reminder",
          message:     `Bonjour ${customer.first_name ?? ""}, rappel : RDV demain à ${timeLabel}${petPart} chez ${shop.name ?? "votre toiletteuse"}. À demain !`,
          senderName:  (shop.name ?? "Recurrence").replace(/[^a-zA-Z0-9]/g, "").slice(0, 11) || "Recurrence",
        });
      }
    } catch (e) {
      errors.push(`${appt.id}: ${e}`);
    }
  }

  return NextResponse.json({ sent, errors: errors.length ? errors : undefined });
}
