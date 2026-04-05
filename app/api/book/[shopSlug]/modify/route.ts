import { NextRequest, NextResponse } from "next/server";
import { getShopBySlug } from "@/lib/db/superadmin";
import { getDb } from "@/lib/db/client";
import { shopKey, decrypt } from "@/lib/db/crypto";
import { sendAppointmentConfirmEmail } from "@/lib/email/resend";
import { sendNewBookingEmail } from "@/lib/email/resend";

function fmtDate(iso: string) {
  return new Date(iso).toLocaleDateString("fr-FR", { weekday: "long", day: "numeric", month: "long", timeZone: "Europe/Paris" });
}
function fmtTime(iso: string) {
  return new Date(iso).toLocaleTimeString("fr-FR", { hour: "2-digit", minute: "2-digit", timeZone: "Europe/Paris" });
}
function fmtDuration(s: string, e: string) {
  const min = Math.round((new Date(e).getTime() - new Date(s).getTime()) / 60000);
  const h = Math.floor(min / 60); const m = min % 60;
  return h > 0 ? (m > 0 ? `${h}h${String(m).padStart(2,"0")}` : `${h}h`) : `${m} min`;
}

/**
 * GET /api/book/[shopSlug]/modify?token=xxx
 * Retourne les infos du RDV pour affichage avant modification.
 */
export async function GET(
  request: NextRequest,
  { params }: { params: Promise<{ shopSlug: string }> }
) {
  const { shopSlug } = await params;
  const token = request.nextUrl.searchParams.get("token");
  if (!token) return NextResponse.json({ error: "Token requis" }, { status: 400 });

  const shop = getShopBySlug(shopSlug);
  if (!shop) return NextResponse.json({ error: "Boutique introuvable" }, { status: 404 });

  const db  = getDb(shop.id);
  const key = shopKey(shop.id);

  const appt = db.prepare(`
    SELECT a.id, a.service, a.starts_at, a.ends_at, a.status, a.modification_token,
           c.first_name as c_first_name, c.last_name as c_last_name, c.email as c_email,
           p.name as p_name
    FROM appointments a
    LEFT JOIN customers c ON c.id = a.customer_id
    LEFT JOIN pets p ON p.id = a.pet_id
    WHERE a.shop_id = ? AND a.modification_token = ?
      AND a.status NOT IN ('cancelled','no_show','done','completed')
    LIMIT 1
  `).get(shop.id, token) as any;

  if (!appt) return NextResponse.json({ error: "Rendez-vous introuvable ou déjà passé." }, { status: 404 });

  const startsAt = new Date(appt.starts_at);
  const now = new Date();
  if (startsAt <= new Date(now.getTime() + 2 * 60 * 60 * 1000)) {
    return NextResponse.json({ error: "Modification impossible moins de 2h avant le RDV." }, { status: 403 });
  }

  return NextResponse.json({
    appointmentId: appt.id,
    service:       appt.service,
    starts_at:     appt.starts_at,
    ends_at:       appt.ends_at,
    firstName:     appt.c_first_name ? decrypt(appt.c_first_name, key) : null,
    lastName:      appt.c_last_name  ? decrypt(appt.c_last_name,  key) : null,
    email:         appt.c_email      ? decrypt(appt.c_email,      key) : null,
    petName:       appt.p_name ?? null,
    shopName:      shop.name,
    shopSlug:      shop.slug,
  });
}

/**
 * PATCH /api/book/[shopSlug]/modify
 * Modifie le créneau d'un RDV via token.
 */
export async function PATCH(
  request: NextRequest,
  { params }: { params: Promise<{ shopSlug: string }> }
) {
  const { shopSlug } = await params;
  const body = await request.json();
  const { token, newStartsAt, duration } = body;

  if (!token || !newStartsAt) return NextResponse.json({ error: "Données manquantes" }, { status: 400 });

  const shop = getShopBySlug(shopSlug);
  if (!shop) return NextResponse.json({ error: "Boutique introuvable" }, { status: 404 });

  const db     = getDb(shop.id);
  const key    = shopKey(shop.id);
  const shopId = shop.id;

  const appt = db.prepare(`
    SELECT a.id, a.service, a.starts_at, a.ends_at, a.status, a.modification_token, a.customer_id,
           c.first_name as c_first_name, c.last_name as c_last_name, c.email as c_email,
           p.name as p_name
    FROM appointments a
    LEFT JOIN customers c ON c.id = a.customer_id
    LEFT JOIN pets p ON p.id = a.pet_id
    WHERE a.shop_id = ? AND a.modification_token = ?
      AND a.status NOT IN ('cancelled','no_show','done','completed')
    LIMIT 1
  `).get(shopId, token) as any;

  if (!appt) return NextResponse.json({ error: "Rendez-vous introuvable." }, { status: 404 });

  const startsAt = new Date(appt.starts_at);
  if (startsAt <= new Date(new Date().getTime() + 2 * 60 * 60 * 1000)) {
    return NextResponse.json({ error: "Modification impossible moins de 2h avant le RDV." }, { status: 403 });
  }

  const durationMin = duration ?? Math.round((new Date(appt.ends_at).getTime() - new Date(appt.starts_at).getTime()) / 60000);
  const newEndsAt   = new Date(new Date(newStartsAt).getTime() + durationMin * 60000).toISOString();

  // Vérifier disponibilité du nouveau créneau
  const conflict = db.prepare(`
    SELECT id FROM appointments
    WHERE shop_id = ? AND id != ?
      AND status NOT IN ('cancelled','no_show','pending_payment')
      AND starts_at < ? AND ends_at > ?
    LIMIT 1
  `).get(shopId, appt.id, newEndsAt, newStartsAt);

  if (conflict) {
    return NextResponse.json({ error: "Ce créneau n'est plus disponible. Choisissez-en un autre." }, { status: 409 });
  }

  // Mettre à jour le RDV
  db.prepare("UPDATE appointments SET starts_at = ?, ends_at = ? WHERE id = ?")
    .run(newStartsAt, newEndsAt, appt.id);

  const customerEmail = appt.c_email      ? decrypt(appt.c_email,      key) : null;
  const firstName     = appt.c_first_name ? decrypt(appt.c_first_name, key) : "";
  const lastName      = appt.c_last_name  ? decrypt(appt.c_last_name,  key) : null;
  const petName       = appt.p_name ?? null;

  // Email de confirmation au client
  const shopRow = db.prepare(
    "SELECT address, email_header_bg_color, email_header_logo_url, email_header_banner_url FROM shops WHERE id = ?"
  ).get(shopId) as any;

  if (customerEmail) {
    sendAppointmentConfirmEmail({
      to:                customerEmail,
      firstName:         firstName ?? "",
      shopName:          shop.name,
      petName,
      service:           appt.service ?? null,
      dateLabel:         `${fmtDate(newStartsAt)} à ${fmtTime(newStartsAt)}`,
      durationLabel:     fmtDuration(newStartsAt, newEndsAt),
      shopAddress:       shopRow?.address ?? null,
      modificationToken: String(token),
      shopSlug,
      headerBgColor:     shopRow?.email_header_bg_color   ?? null,
      headerLogoUrl:     shopRow?.email_header_logo_url   ?? null,
      headerBannerUrl:   shopRow?.email_header_banner_url ?? null,
    }).catch(console.error);
  }

  // Email de notification à la gérante
  try {
    const ownerRow = db.prepare(
      "SELECT email FROM admin_users WHERE shop_id = ? LIMIT 1"
    ).get(shopId) as { email: string } | undefined;
    if (ownerRow?.email) {
      const ownerEmail = decrypt(ownerRow.email, key);
      if (ownerEmail) {
        sendNewBookingEmail({
          to:            ownerEmail,
          shopName:      shop.name,
          firstName:     firstName ?? "",
          lastName,
          petName,
          service:       appt.service ?? null,
          dateLabel:     `${fmtDate(newStartsAt)} à ${fmtTime(newStartsAt)} (modifié par le client)`,
          durationLabel: fmtDuration(newStartsAt, newEndsAt),
          notes:         `Ancien créneau : ${fmtDate(appt.starts_at)} à ${fmtTime(appt.starts_at)}`,
        }).catch(console.error);
      }
    }
  } catch { /* silently ignore */ }

  return NextResponse.json({ ok: true, starts_at: newStartsAt, ends_at: newEndsAt });
}
