import { NextRequest, NextResponse } from "next/server";
import { getShopBySlug } from "@/lib/db/superadmin";
import { getDb } from "@/lib/db/client";
import { shopKey, encrypt } from "@/lib/db/crypto";
import { getStripeForShop } from "@/lib/stripe";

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

/**
 * POST /api/book/[shopSlug]/checkout
 * Crée une session Stripe Checkout pour un RDV payant.
 * Retourne { url: "https://checkout.stripe.com/..." }
 */
export async function POST(
  request: NextRequest,
  { params }: { params: Promise<{ shopSlug: string }> }
) {
  const { shopSlug } = await params;

  const shop = getShopBySlug(shopSlug);
  if (!shop?.active) {
    return NextResponse.json({ error: "Boutique introuvable" }, { status: 404 });
  }

  const db     = getDb(shop.id);
  const key    = shopKey(shop.id);
  const shopId = shop.id;

  // Lire la clé Stripe depuis la DB du shop
  const shopSettings = db.prepare(
    "SELECT stripe_secret_key FROM shops WHERE id = ? LIMIT 1"
  ).get(shopId) as { stripe_secret_key: string | null } | undefined;

  if (!shopSettings?.stripe_secret_key) {
    return NextResponse.json({ error: "Paiement en ligne non configuré" }, { status: 400 });
  }

  const body = await request.json();
  const { firstName, lastName, email, petName, service, startsAt, duration = 60, referralCode } = body;

  if (!email || !startsAt || !service) {
    return NextResponse.json({ error: "Données manquantes" }, { status: 400 });
  }

  const endsAt = new Date(new Date(startsAt).getTime() + duration * 60000).toISOString();

  // Vérifier le créneau
  const conflict = db.prepare(`
    SELECT id FROM appointments
    WHERE shop_id = ? AND status NOT IN ('cancelled','no_show','pending_payment')
      AND starts_at < ? AND ends_at > ?
    LIMIT 1
  `).get(shopId, endsAt, startsAt);

  if (conflict) {
    return NextResponse.json({ error: "Ce créneau n'est plus disponible." }, { status: 409 });
  }

  // Récupérer le prix
  const priceRow = db.prepare(
    "SELECT price_cents FROM booking_prices WHERE shop_id = ? AND service = ? LIMIT 1"
  ).get(shopId, service) as { price_cents: number } | undefined;

  const priceCents: number = priceRow?.price_cents ?? 0;
  if (priceCents <= 0) {
    return NextResponse.json({ error: "Prix non configuré pour cette prestation" }, { status: 400 });
  }

  // Upsert customer
  const emailLower = email.toLowerCase().trim();
  const emailEnc   = encrypt(emailLower, key);
  const firstEnc   = firstName?.trim() ? encrypt(firstName.trim(), key) : null;
  const lastEnc    = lastName?.trim()  ? encrypt(lastName.trim(), key)  : null;

  let customerId: string | null = null;
  const existingCustomer = db.prepare(
    "SELECT id FROM customers WHERE shop_id = ? AND email = ? LIMIT 1"
  ).get(shopId, emailEnc) as { id: string } | undefined;

  if (existingCustomer) {
    customerId = existingCustomer.id;
    db.prepare("UPDATE customers SET first_name = COALESCE(?, first_name), last_name = COALESCE(?, last_name) WHERE id = ?")
      .run(firstEnc, lastEnc, customerId);
  } else {
    customerId = require("crypto").randomUUID().replace(/-/g, "");
    db.prepare("INSERT INTO customers (id, shop_id, email, first_name, last_name) VALUES (?, ?, ?, ?, ?)")
      .run(customerId, shopId, emailEnc, firstEnc, lastEnc);
  }

  // Créer le RDV en status "pending_payment"
  const apptId = require("crypto").randomUUID().replace(/-/g, "");
  db.prepare(`
    INSERT INTO appointments (id, shop_id, customer_id, service, starts_at, ends_at, status, payment_status, referral_code)
    VALUES (?, ?, ?, ?, ?, ?, 'pending_payment', 'pending', ?)
  `).run(apptId, shopId, customerId, service || null, startsAt, endsAt, referralCode || null);

  const modificationToken = (db.prepare("SELECT modification_token FROM appointments WHERE id = ?").get(apptId) as any)?.modification_token ?? "";

  const appUrl = process.env.NEXT_PUBLIC_APP_URL
    ?? (process.env.VERCEL_URL ? `https://${process.env.VERCEL_URL}` : "https://app.hooklab.fr");

  const stripe  = getStripeForShop(shopSettings.stripe_secret_key);

  const session = await stripe.checkout.sessions.create({
    mode: "payment",
    customer_email: email,
    line_items: [{
      quantity: 1,
      price_data: {
        currency: "eur",
        unit_amount: priceCents,
        product_data: {
          name: `${SERVICES[service] ?? service} — ${shop.name}`,
          description: `RDV le ${fmtDate(startsAt)} à ${fmtTime(startsAt)} — ${petName ? `pour ${petName}` : ""}`,
        },
      },
    }],
    metadata: {
      appointmentId:      apptId,
      shopId,
      shopSlug,
      firstName:          firstName ?? "",
      lastName:           lastName  ?? "",
      petName:            petName   ?? "",
      service,
      startsAt,
      endsAt,
      referralCode:       referralCode ?? "",
      modificationToken:  String(modificationToken),
    },
    success_url: `${appUrl}/book/${shopSlug}/success?session_id={CHECKOUT_SESSION_ID}`,
    cancel_url:  `${appUrl}/book/${shopSlug}`,
    expires_at:  Math.floor(Date.now() / 1000) + 30 * 60, // 30 min
  });

  // Stocker l'ID de session Stripe
  db.prepare("UPDATE appointments SET stripe_checkout_session_id = ? WHERE id = ?")
    .run(session.id, apptId);

  return NextResponse.json({ url: session.url });
}
