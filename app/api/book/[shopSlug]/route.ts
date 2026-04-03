import { NextRequest, NextResponse } from "next/server";
import { getSupabaseAdminClient } from "@/lib/supabase/admin";
import { sendAppointmentConfirmEmail, sendNewBookingEmail } from "@/lib/email/resend";

const SERVICES: Record<string, string> = {
  toilettage_complet: "Toilettage complet", bain_coupe: "Bain + Coupe",
  bain_seul: "Bain seul", coupe_seule: "Coupe seule",
  griffes: "Coupe griffes", autre: "Prestation",
};

function fmtDate(iso: string) {
  return new Date(iso).toLocaleDateString("fr-FR", { weekday: "long", day: "numeric", month: "long", timeZone: "Europe/Paris" });
}
function fmtTime(iso: string) {
  return new Date(iso).toLocaleTimeString("fr-FR", { hour: "2-digit", minute: "2-digit", timeZone: "Europe/Paris" });
}
function fmtDuration(startsAt: string, endsAt: string) {
  const min = Math.round((new Date(endsAt).getTime() - new Date(startsAt).getTime()) / 60000);
  const h = Math.floor(min / 60); const m = min % 60;
  return h > 0 ? (m > 0 ? `${h}h${String(m).padStart(2,"0")}` : `${h}h`) : `${m} min`;
}

/**
 * POST /api/book/[shopSlug] — réservation publique (sans auth)
 */
export async function POST(
  request: NextRequest,
  { params }: { params: Promise<{ shopSlug: string }> }
) {
  const { shopSlug } = await params;
  const admin = getSupabaseAdminClient();

  const { data: shop, error: shopError } = await admin
    .from("shops")
    .select("id, name, address, shop_type, active, slug, email_header_bg_color, email_header_logo_url, email_header_banner_url")
    .eq("slug", shopSlug)
    .single();

  if (shopError || !shop) {
    return NextResponse.json({ error: `Shop non trouvé (slug: ${shopSlug}, err: ${shopError?.message})` }, { status: 404 });
  }
  if (!(shop as any).active) {
    return NextResponse.json({ error: `Shop inactif (slug: ${shopSlug})` }, { status: 404 });
  }

  const body = await request.json();
  const { firstName, lastName, email, phone, petName, service, startsAt, duration = 60, notes, referralCode } = body;

  if (!email || !startsAt) {
    return NextResponse.json({ error: "email et startsAt requis" }, { status: 400 });
  }

  const shopId  = (shop as any).id;
  const endsAt  = new Date(new Date(startsAt).getTime() + duration * 60000).toISOString();

  // Anti-double booking
  const { data: conflicts } = await admin
    .from("appointments")
    .select("id")
    .eq("shop_id", shopId)
    .not("status", "in", '("cancelled","no_show")')
    .lt("starts_at", endsAt)
    .gt("ends_at", startsAt);

  if (conflicts && conflicts.length > 0) {
    return NextResponse.json({ error: "Ce créneau n'est plus disponible. Veuillez en choisir un autre." }, { status: 409 });
  }

  // Upsert customer
  const { data: customer } = await admin
    .from("customers")
    .upsert(
      { shop_id: shopId, email: email.toLowerCase().trim(), first_name: firstName?.trim() || null, last_name: lastName?.trim() || null, phone: phone?.trim() || null },
      { onConflict: "shop_id,email", ignoreDuplicates: false }
    )
    .select("id, first_name")
    .single();

  // Blocage no-shows (≥ 2 no-shows → réservation en ligne désactivée)
  if (customer) {
    const { count: noShowCount } = await admin
      .from("appointments")
      .select("id", { count: "exact", head: true })
      .eq("shop_id", shopId)
      .eq("customer_id", customer.id)
      .eq("status", "no_show");
    if ((noShowCount ?? 0) >= 2) {
      return NextResponse.json(
        { error: "Réservation en ligne désactivée pour ce compte. Contactez la boutique directement." },
        { status: 403 }
      );
    }
  }

  // Quick-create pet if name provided and customer exists
  let petId: string | null = null;
  if (petName?.trim() && customer) {
    const { data: existingPet } = await admin
      .from("pets")
      .select("id")
      .eq("shop_id", shopId)
      .eq("customer_id", customer.id)
      .ilike("name", petName.trim())
      .maybeSingle();

    if (existingPet) {
      petId = existingPet.id;
    } else {
      const { data: newPet } = await admin
        .from("pets")
        .insert({ shop_id: shopId, customer_id: customer.id, name: petName.trim() })
        .select("id")
        .single();
      petId = newPet?.id ?? null;
    }
  }

  // Valider le code de parrainage si fourni (doit appartenir à cette boutique)
  let validatedReferralCode: string | null = null;
  if (referralCode && typeof referralCode === "string" && referralCode.trim()) {
    const refCode = referralCode.trim().toUpperCase();
    const { data: refRow } = await (admin as any)
      .from("referral_codes")
      .select("id")
      .eq("code", refCode)
      .eq("shop_id", shopId)
      .maybeSingle();
    if (refRow) validatedReferralCode = refCode;
  }

  // Create appointment
  const { data: appt, error } = await admin
    .from("appointments")
    .insert({
      shop_id:       shopId,
      customer_id:   customer?.id ?? null,
      pet_id:        petId,
      service:       service || null,
      starts_at:     startsAt,
      ends_at:       endsAt,
      notes:         notes?.trim() || null,
      status:        "scheduled",
      referral_code: validatedReferralCode,
    } as any)
    .select("id")
    .single();

  if (error) return NextResponse.json({ error: error.message }, { status: 500 });

  // Notification au propriétaire de la boutique
  try {
    const { data: { users } } = await admin.auth.admin.listUsers({ perPage: 1000 });
    const ownerUser = users.find(
      (u) => u.app_metadata?.shop_id === shopId && u.app_metadata?.role === "admin"
    );
    if (ownerUser?.email) {
      sendNewBookingEmail({
        to:            ownerUser.email,
        shopName:      (shop as any).name,
        firstName:     firstName ?? "",
        lastName:      lastName ?? null,
        petName:       petName ?? null,
        service:       service ?? null,
        dateLabel:     `${fmtDate(startsAt)} à ${fmtTime(startsAt)}`,
        durationLabel: fmtDuration(startsAt, endsAt),
        notes:         notes ?? null,
      }).catch(console.error);
    }
  } catch { /* silently ignore */ }

  // Send confirmation email
  sendAppointmentConfirmEmail({
    to:             email,
    firstName:      firstName ?? "",
    shopName:       (shop as any).name,
    petName:        petName ?? null,
    service:        service ?? null,
    dateLabel:      `${fmtDate(startsAt)} à ${fmtTime(startsAt)}`,
    durationLabel:  fmtDuration(startsAt, endsAt),
    shopAddress:    (shop as any).address ?? null,
    headerBgColor:   (shop as any).email_header_bg_color   ?? null,
    headerLogoUrl:   (shop as any).email_header_logo_url   ?? null,
    headerBannerUrl: (shop as any).email_header_banner_url ?? null,
  }).catch(console.error);

  return NextResponse.json({ appointmentId: appt.id }, { status: 201 });
}
