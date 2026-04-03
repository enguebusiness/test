import { NextRequest, NextResponse } from "next/server";
import { getSupabaseAdminClient } from "@/lib/supabase/admin";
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

  const admin = getSupabaseAdminClient();
  const { data: shop } = await admin.from("shops").select("id, name, slug").eq("slug", shopSlug).single();
  if (!shop) return NextResponse.json({ error: "Boutique introuvable" }, { status: 404 });

  const { data: appt } = await (admin as any)
    .from("appointments")
    .select(`
      id, service, starts_at, ends_at, status, modification_token,
      customer:customers(first_name, last_name, email),
      pet:pets(name)
    `)
    .eq("shop_id", (shop as any).id)
    .eq("modification_token", token)
    .not("status", "in", '("cancelled","no_show","done","completed")')
    .maybeSingle();

  if (!appt) return NextResponse.json({ error: "Rendez-vous introuvable ou déjà passé." }, { status: 404 });

  // Vérifier que le RDV est dans le futur + 48h avant
  const startsAt = new Date(appt.starts_at);
  const now = new Date();
  if (startsAt <= new Date(now.getTime() + 2 * 60 * 60 * 1000)) {
    return NextResponse.json({ error: "Modification impossible moins de 2h avant le RDV." }, { status: 403 });
  }

  return NextResponse.json({
    appointmentId:  appt.id,
    service:        appt.service,
    starts_at:      appt.starts_at,
    ends_at:        appt.ends_at,
    firstName:      appt.customer?.first_name ?? null,
    lastName:       appt.customer?.last_name  ?? null,
    email:          appt.customer?.email      ?? null,
    petName:        appt.pet?.name            ?? null,
    shopName:       (shop as any).name,
    shopSlug:       (shop as any).slug,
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

  const admin = getSupabaseAdminClient();
  const { data: shop } = await admin.from("shops").select("id, name, address, slug, email_header_bg_color, email_header_logo_url, email_header_banner_url").eq("slug", shopSlug).single();
  if (!shop) return NextResponse.json({ error: "Boutique introuvable" }, { status: 404 });

  const shopId = (shop as any).id;

  // Trouver le RDV
  const { data: appt } = await (admin as any)
    .from("appointments")
    .select(`
      id, service, starts_at, ends_at, status, modification_token,
      customer:customers(first_name, last_name, email),
      pet:pets(name)
    `)
    .eq("shop_id", shopId)
    .eq("modification_token", token)
    .not("status", "in", '("cancelled","no_show","done","completed")')
    .maybeSingle();

  if (!appt) return NextResponse.json({ error: "Rendez-vous introuvable." }, { status: 404 });

  const startsAt = new Date(appt.starts_at);
  if (startsAt <= new Date(new Date().getTime() + 2 * 60 * 60 * 1000)) {
    return NextResponse.json({ error: "Modification impossible moins de 2h avant le RDV." }, { status: 403 });
  }

  // Calculer la durée (keep existing or use provided)
  const durationMin = duration ?? Math.round((new Date(appt.ends_at).getTime() - new Date(appt.starts_at).getTime()) / 60000);
  const newEndsAt   = new Date(new Date(newStartsAt).getTime() + durationMin * 60000).toISOString();

  // Vérifier disponibilité du nouveau créneau
  const { data: conflicts } = await admin
    .from("appointments")
    .select("id")
    .eq("shop_id", shopId)
    .neq("id", appt.id)
    .not("status", "in", '("cancelled","no_show","pending_payment")')
    .lt("starts_at", newEndsAt)
    .gt("ends_at", newStartsAt);

  if (conflicts && conflicts.length > 0) {
    return NextResponse.json({ error: "Ce créneau n'est plus disponible. Choisissez-en un autre." }, { status: 409 });
  }

  // Mettre à jour le RDV
  await admin
    .from("appointments")
    .update({ starts_at: newStartsAt, ends_at: newEndsAt })
    .eq("id", appt.id);

  const customerEmail = appt.customer?.email;
  const firstName     = appt.customer?.first_name ?? "";
  const lastName      = appt.customer?.last_name  ?? null;
  const petName       = appt.pet?.name            ?? null;

  // Email de confirmation au client
  if (customerEmail) {
    sendAppointmentConfirmEmail({
      to:                customerEmail,
      firstName,
      shopName:          (shop as any).name,
      petName,
      service:           appt.service ?? null,
      dateLabel:         `${fmtDate(newStartsAt)} à ${fmtTime(newStartsAt)}`,
      durationLabel:     fmtDuration(newStartsAt, newEndsAt),
      shopAddress:       (shop as any).address ?? null,
      modificationToken: String(token),
      shopSlug,
      headerBgColor:     (shop as any).email_header_bg_color   ?? null,
      headerLogoUrl:     (shop as any).email_header_logo_url   ?? null,
      headerBannerUrl:   (shop as any).email_header_banner_url ?? null,
    }).catch(console.error);
  }

  // Email de notification à la gérante
  try {
    const { data: { users } } = await admin.auth.admin.listUsers({ perPage: 1000 });
    const ownerUser = users.find(
      (u) => u.app_metadata?.shop_id === shopId && u.app_metadata?.role === "admin"
    );
    if (ownerUser?.email) {
      sendNewBookingEmail({
        to:            ownerUser.email,
        shopName:      (shop as any).name,
        firstName,
        lastName,
        petName,
        service:       appt.service ?? null,
        dateLabel:     `${fmtDate(newStartsAt)} à ${fmtTime(newStartsAt)} (modifié par le client)`,
        durationLabel: fmtDuration(newStartsAt, newEndsAt),
        notes:         `Ancien créneau : ${fmtDate(appt.starts_at)} à ${fmtTime(appt.starts_at)}`,
      }).catch(console.error);
    }
  } catch { /* silently ignore */ }

  return NextResponse.json({ ok: true, starts_at: newStartsAt, ends_at: newEndsAt });
}
