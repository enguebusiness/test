import { NextRequest, NextResponse } from "next/server";
import { getSupabaseAdminClient } from "@/lib/supabase/admin";
import { sendAppointmentReminderEmail } from "@/lib/email/resend";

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
      customer:customers(first_name, email, unsubscribed_at),
      pet:pets(name),
      shop:shops(name, address, shop_type)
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
    if (!customer?.email || customer?.unsubscribed_at) continue;

    const pet = (appt as any).pet;
    const dateLabel = new Date(appt.starts_at).toLocaleDateString("fr-FR", {
      weekday: "long", day: "numeric", month: "long",
    });
    const timeLabel = new Date(appt.starts_at).toLocaleTimeString("fr-FR", {
      hour: "2-digit", minute: "2-digit",
    });

    try {
      await sendAppointmentReminderEmail({
        to:          customer.email,
        firstName:   customer.first_name ?? "",
        shopName:    shop.name ?? "",
        petName:     pet?.name ?? null,
        service:     appt.service ?? null,
        dateLabel,
        timeLabel,
        shopAddress: shop.address ?? null,
      });
      sent++;
    } catch (e) {
      errors.push(`${appt.id}: ${e}`);
    }
  }

  return NextResponse.json({ sent, errors: errors.length ? errors : undefined });
}
