import { NextRequest, NextResponse } from "next/server";
import { getSupabaseAdminClient } from "@/lib/supabase/admin";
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
  const admin = getSupabaseAdminClient() as any;

  const { data: shop } = await admin
    .from("shops")
    .select("id, name, shop_type, active, slug, stripe_secret_key, stripe_publishable_key")
    .eq("slug", shopSlug)
    .single();

  if (!shop?.active) {
    return NextResponse.json({ error: "Boutique introuvable" }, { status: 404 });
  }
  if (!shop.stripe_secret_key) {
    return NextResponse.json({ error: "Paiement en ligne non configuré" }, { status: 400 });
  }

  const body = await request.json();
  const { firstName, lastName, email, petName, service, startsAt, duration = 60, referralCode } = body;

  if (!email || !startsAt || !service) {
    return NextResponse.json({ error: "Données manquantes" }, { status: 400 });
  }

  const shopId = shop.id;
  const endsAt = new Date(new Date(startsAt).getTime() + duration * 60000).toISOString();

  // Vérifier le créneau
  const { data: conflicts } = await (getSupabaseAdminClient())
    .from("appointments")
    .select("id")
    .eq("shop_id", shopId)
    .not("status", "in", '("cancelled","no_show","pending_payment")')
    .lt("starts_at", endsAt)
    .gt("ends_at", startsAt);

  if (conflicts && conflicts.length > 0) {
    return NextResponse.json({ error: "Ce créneau n'est plus disponible." }, { status: 409 });
  }

  // Récupérer le prix
  const { data: priceRow } = await admin
    .from("booking_prices")
    .select("price_cents")
    .eq("shop_id", shopId)
    .eq("service", service)
    .maybeSingle();

  const priceCents: number = priceRow?.price_cents ?? 0;
  if (priceCents <= 0) {
    return NextResponse.json({ error: "Prix non configuré pour cette prestation" }, { status: 400 });
  }

  // Upsert client
  const { data: customer } = await (getSupabaseAdminClient())
    .from("customers")
    .upsert(
      { shop_id: shopId, email: email.toLowerCase().trim(), first_name: firstName?.trim() || null, last_name: lastName?.trim() || null },
      { onConflict: "shop_id,email", ignoreDuplicates: false }
    )
    .select("id")
    .single();

  // Créer le RDV en status "pending_payment"
  const { data: appt } = await (getSupabaseAdminClient() as any)
    .from("appointments")
    .insert({
      shop_id:       shopId,
      customer_id:   customer?.id ?? null,
      service:       service || null,
      starts_at:     startsAt,
      ends_at:       endsAt,
      status:        "pending_payment",
      payment_status: "pending",
      referral_code: referralCode || null,
    })
    .select("id, modification_token")
    .single();

  if (!appt) return NextResponse.json({ error: "Erreur création RDV" }, { status: 500 });

  const appUrl = process.env.NEXT_PUBLIC_APP_URL
    ?? (process.env.VERCEL_URL ? `https://${process.env.VERCEL_URL}` : "https://app.hooklab.fr");

  const stripe = getStripeForShop(shop.stripe_secret_key);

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
      appointmentId:      appt.id,
      shopId,
      shopSlug,
      firstName:          firstName ?? "",
      lastName:           lastName  ?? "",
      petName:            petName   ?? "",
      service,
      startsAt,
      endsAt,
      referralCode:       referralCode ?? "",
      modificationToken:  String(appt.modification_token ?? ""),
    },
    success_url: `${appUrl}/book/${shopSlug}/success?session_id={CHECKOUT_SESSION_ID}`,
    cancel_url:  `${appUrl}/book/${shopSlug}`,
    expires_at:  Math.floor(Date.now() / 1000) + 30 * 60, // 30 min
  });

  // Stocker l'ID de session
  await (getSupabaseAdminClient())
    .from("appointments")
    .update({ stripe_checkout_session_id: session.id } as any)
    .eq("id", appt.id);

  return NextResponse.json({ url: session.url });
}
