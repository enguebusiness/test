import { NextRequest, NextResponse } from "next/server";
import { getSupabaseAdminClient } from "@/lib/supabase/admin";
import { sendAppointmentReminderEmail } from "@/lib/email/resend";
import { sendSms } from "@/lib/sms/send";
import { signOptinToken } from "@/lib/utils";

/**
 * GET /api/cron/appointment-reminders
 * À appeler chaque soir (ex: 20h) via Vercel Cron ou cron externe.
 * Envoie un rappel email aux clientes qui ont un RDV demain.
 */
export async function GET(request: NextRequest) {
  const secret = request.headers.get("x-cron-secret");
  if (secret !== process.env.CRON_SECRET) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const admin = getSupabaseAdminClient();

  // Fenêtre : demain 00:00 → demain 23:59
  const tomorrow = new Date();
  tomorrow.setDate(tomorrow.getDate() + 1);
  tomorrow.setHours(0, 0, 0, 0);
  const tomorrowEnd = new Date(tomorrow);
  tomorrowEnd.setHours(23, 59, 59, 999);

  // Récupérer tous les RDV de demain (scheduled ou confirmed) pour les boutiques grooming
  const { data: appointments } = await admin
    .from("appointments")
    .select(`
      id, starts_at, ends_at, service,
      customer:customers(id, first_name, email, unsubscribed_at, sms_opted_in, phone_normalized),
      pet:pets(name),
      shop:shops(id, name, address, shop_type)
    `)
    .in("status", ["scheduled", "confirmed"])
    .gte("starts_at", tomorrow.toISOString())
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
      weekday: "long", day: "numeric", month: "long",
    });
    const timeLabel = new Date(appt.starts_at).toLocaleTimeString("fr-FR", {
      hour: "2-digit", minute: "2-digit",
    });

    try {
      // Email reminder (si non désabonné)
      if (customer?.email && !customer?.unsubscribed_at) {
        const appUrl = process.env.NEXT_PUBLIC_APP_URL ?? "";
        const optinToken = await signOptinToken(shop.id, customer.email, process.env.OPTIN_SECRET ?? "fallback-secret");
        await sendAppointmentReminderEmail({
          to:             customer.email,
          firstName:      customer.first_name ?? "",
          shopName:       shop.name ?? "",
          petName:        pet?.name ?? null,
          service:        appt.service ?? null,
          dateLabel,
          timeLabel,
          shopAddress:    shop.address ?? null,
          unsubscribeUrl: `${appUrl}/unsubscribe?token=${optinToken}`,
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
