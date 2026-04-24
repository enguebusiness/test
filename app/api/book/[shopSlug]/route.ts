import { NextRequest, NextResponse } from "next/server";
import { getShopBySlug } from "@/lib/db/superadmin";
import { getDb } from "@/lib/db/client";
import { shopKey, encrypt, decrypt } from "@/lib/db/crypto";
import { sendAppointmentConfirmEmail, sendNewBookingEmail } from "@/lib/email/resend";
import { checkRateLimit } from "@/lib/rate-limit";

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

  const shop = getShopBySlug(shopSlug);
  if (!shop) {
    return NextResponse.json({ error: `Shop non trouvé (slug: ${shopSlug})` }, { status: 404 });
  }
  if (!shop.active) {
    return NextResponse.json({ error: `Shop inactif (slug: ${shopSlug})` }, { status: 404 });
  }

  const body = await request.json();
  const { firstName, lastName, email, phone, petName, service, startsAt, duration = 60, notes, referralCode } = body;

  if (!email || !startsAt) {
    return NextResponse.json({ error: "email et startsAt requis" }, { status: 400 });
  }

  const ip = request.headers.get("x-forwarded-for")?.split(",")[0]?.trim() ?? "unknown";
  const { allowed } = checkRateLimit(`book:${shop.id}:${ip}`, 10, 60_000);
  if (!allowed) {
    return NextResponse.json({ error: "Trop de tentatives. Réessayez dans une minute." }, { status: 429 });
  }

  const shopId = shop.id;
  const db     = getDb(shopId);
  const key    = shopKey(shopId);
  const endsAt = new Date(new Date(startsAt).getTime() + duration * 60000).toISOString();

  // Anti-double booking
  const conflict = db.prepare(`
    SELECT id FROM appointments
    WHERE shop_id = ? AND status NOT IN ('cancelled','no_show')
      AND starts_at < ? AND ends_at > ?
    LIMIT 1
  `).get(shopId, endsAt, startsAt);

  if (conflict) {
    return NextResponse.json({ error: "Ce créneau n'est plus disponible. Veuillez en choisir un autre." }, { status: 409 });
  }

  // Upsert customer
  const emailLower = email.toLowerCase().trim();
  const emailEnc   = encrypt(emailLower, key);
  const firstEnc   = firstName?.trim() ? encrypt(firstName.trim(), key) : null;
  const lastEnc    = lastName?.trim()  ? encrypt(lastName.trim(), key)  : null;
  const phoneEnc   = phone?.trim()     ? encrypt(phone.trim(), key)     : null;

  // Find or create customer
  let customer: { id: string; first_name: string | null } | undefined;
  const existing = db.prepare(
    "SELECT id, first_name FROM customers WHERE shop_id = ? AND email = ? LIMIT 1"
  ).get(shopId, emailEnc) as { id: string; first_name: string | null } | undefined;

  if (existing) {
    db.prepare(`
      UPDATE customers SET first_name = COALESCE(?, first_name), last_name = COALESCE(?, last_name), phone = COALESCE(?, phone)
      WHERE id = ?
    `).run(firstEnc, lastEnc, phoneEnc, existing.id);
    customer = existing;
  } else {
    const newId = require("crypto").randomUUID().replace(/-/g, "");
    db.prepare(`
      INSERT INTO customers (id, shop_id, email, first_name, last_name, phone)
      VALUES (?, ?, ?, ?, ?, ?)
    `).run(newId, shopId, emailEnc, firstEnc, lastEnc, phoneEnc);
    customer = { id: newId, first_name: firstEnc };
  }

  // Blocage no-shows (≥ 2 no-shows → réservation en ligne désactivée)
  if (customer) {
    const noShowCount = (db.prepare(
      "SELECT COUNT(*) as n FROM appointments WHERE shop_id = ? AND customer_id = ? AND status = 'no_show'"
    ).get(shopId, customer.id) as any).n as number;
    if (noShowCount >= 2) {
      return NextResponse.json(
        { error: "Réservation en ligne désactivée pour ce compte. Contactez la boutique directement." },
        { status: 403 }
      );
    }
  }

  // Quick-create pet if name provided
  let petId: string | null = null;
  if (petName?.trim() && customer) {
    const existingPet = db.prepare(
      "SELECT id FROM pets WHERE shop_id = ? AND customer_id = ? AND name LIKE ? COLLATE NOCASE LIMIT 1"
    ).get(shopId, customer.id, petName.trim()) as { id: string } | undefined;

    if (existingPet) {
      petId = existingPet.id;
    } else {
      const newPetId = require("crypto").randomUUID().replace(/-/g, "");
      db.prepare("INSERT INTO pets (id, shop_id, customer_id, name) VALUES (?, ?, ?, ?)")
        .run(newPetId, shopId, customer.id, petName.trim());
      petId = newPetId;
    }
  }

  // Valider le code de parrainage si fourni
  let validatedReferralCode: string | null = null;
  if (referralCode && typeof referralCode === "string" && referralCode.trim()) {
    const refCode = referralCode.trim().toUpperCase();
    const refRow  = db.prepare(
      "SELECT id FROM referral_codes WHERE code = ? AND shop_id = ? LIMIT 1"
    ).get(refCode, shopId) as { id: string } | undefined;
    if (refRow) validatedReferralCode = refCode;
  }

  // Create appointment
  const apptId = require("crypto").randomUUID().replace(/-/g, "");
  try {
    db.prepare(`
      INSERT INTO appointments (id, shop_id, customer_id, pet_id, service, starts_at, ends_at, notes, status, referral_code)
      VALUES (?, ?, ?, ?, ?, ?, ?, ?, 'scheduled', ?)
    `).run(apptId, shopId, customer?.id ?? null, petId, service || null, startsAt, endsAt, notes?.trim() || null, validatedReferralCode);
  } catch (error: any) {
    return NextResponse.json({ error: error.message }, { status: 500 });
  }

  // Notification au propriétaire — email stocké dans admin_users de la shop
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
          lastName:      lastName ?? null,
          petName:       petName ?? null,
          service:       service ?? null,
          dateLabel:     `${fmtDate(startsAt)} à ${fmtTime(startsAt)}`,
          durationLabel: fmtDuration(startsAt, endsAt),
          notes:         notes ?? null,
        }).catch(console.error);
      }
    }
  } catch { /* silently ignore */ }

  // Send confirmation email
  const shopRow = db.prepare(
    "SELECT address, email_header_bg_color, email_header_logo_url, email_header_banner_url FROM shops WHERE id = ?"
  ).get(shopId) as any;

  sendAppointmentConfirmEmail({
    to:             email,
    firstName:      firstName ?? "",
    shopName:       shop.name,
    petName:        petName ?? null,
    service:        service ?? null,
    dateLabel:      `${fmtDate(startsAt)} à ${fmtTime(startsAt)}`,
    durationLabel:  fmtDuration(startsAt, endsAt),
    shopAddress:    shopRow?.address ?? null,
    headerBgColor:   shopRow?.email_header_bg_color   ?? null,
    headerLogoUrl:   shopRow?.email_header_logo_url   ?? null,
    headerBannerUrl: shopRow?.email_header_banner_url ?? null,
  }).catch(console.error);

  return NextResponse.json({ appointmentId: apptId }, { status: 201 });
}
