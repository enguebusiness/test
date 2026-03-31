import { NextRequest, NextResponse } from "next/server";
import { getSupabaseAdminClient } from "@/lib/supabase/admin";
import { getStripeForShop } from "@/lib/stripe";

/** GET — liste les plans actifs de la boutique (public) */
export async function GET(
  _req: NextRequest,
  { params }: { params: Promise<{ shopSlug: string }> }
) {
  const { shopSlug } = await params;
  const db = getSupabaseAdminClient() as any;
  const { data: shop } = await db.from("shops").select("id, name").eq("slug", shopSlug).single();
  if (!shop) return NextResponse.json({ error: "Boutique introuvable" }, { status: 404 });

  const { data: plans } = await db
    .from("subscription_plans")
    .select("id, name, description, price_cents, interval_weeks, stripe_price_id")
    .eq("shop_id", shop.id)
    .eq("active", true)
    .order("price_cents");

  return NextResponse.json({ shopName: shop.name, plans: plans ?? [] });
}

/** POST — crée une session Stripe Checkout abonnement */
export async function POST(
  request: NextRequest,
  { params }: { params: Promise<{ shopSlug: string }> }
) {
  const { shopSlug } = await params;
  const body = await request.json();
  const { planId, firstName, lastName, email, petName } = body;

  if (!planId || !email?.trim()) {
    return NextResponse.json({ error: "planId et email requis" }, { status: 400 });
  }

  const db = getSupabaseAdminClient() as any;

  const { data: shop } = await db
    .from("shops")
    .select("id, name, stripe_secret_key, slug")
    .eq("slug", shopSlug)
    .single();
  if (!shop) return NextResponse.json({ error: "Boutique introuvable" }, { status: 404 });
  if (!shop.stripe_secret_key) {
    return NextResponse.json({ error: "Paiement non configuré pour cette boutique." }, { status: 400 });
  }

  const { data: plan } = await db
    .from("subscription_plans")
    .select("id, name, stripe_price_id, interval_weeks")
    .eq("id", planId)
    .eq("shop_id", shop.id)
    .eq("active", true)
    .single();
  if (!plan) return NextResponse.json({ error: "Plan introuvable" }, { status: 404 });
  if (!plan.stripe_price_id) {
    return NextResponse.json({ error: "Ce plan n'est pas encore configuré pour le paiement en ligne." }, { status: 400 });
  }

  const appUrl = process.env.NEXT_PUBLIC_APP_URL ?? "https://app.hooklab.fr";
  const stripe = getStripeForShop(shop.stripe_secret_key);

  const session = await stripe.checkout.sessions.create({
    mode: "subscription",
    payment_method_types: ["card"],
    customer_email: email.trim(),
    line_items: [{ price: plan.stripe_price_id, quantity: 1 }],
    success_url: `${appUrl}/book/${shopSlug}/abonnement/success?session_id={CHECKOUT_SESSION_ID}`,
    cancel_url:  `${appUrl}/book/${shopSlug}/abonnement`,
    metadata: {
      shop_id:        shop.id,
      plan_id:        plan.id,
      shop_slug:      shopSlug,
      first_name:     firstName?.trim() ?? "",
      last_name:      lastName?.trim()  ?? "",
      pet_name:       petName?.trim()   ?? "",
      interval_weeks: String(plan.interval_weeks),
    },
    subscription_data: {
      metadata: {
        shop_id:  shop.id,
        plan_id:  plan.id,
        pet_name: petName?.trim() ?? "",
      },
    },
  });

  return NextResponse.json({ url: session.url });
}
