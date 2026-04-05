import { NextRequest, NextResponse } from "next/server";
import { getShopBySlug } from "@/lib/db/superadmin";
import { getDb } from "@/lib/db/client";
import { getStripeForShop } from "@/lib/stripe";

/** GET — liste les plans actifs de la boutique (public) */
export async function GET(
  _req: NextRequest,
  { params }: { params: Promise<{ shopSlug: string }> }
) {
  const { shopSlug } = await params;

  const shop = getShopBySlug(shopSlug);
  if (!shop) return NextResponse.json({ error: "Boutique introuvable" }, { status: 404 });

  const db = getDb(shop.id);

  const plans = db.prepare(`
    SELECT id, name, description, price_cents, interval_weeks, stripe_price_id
    FROM subscription_plans
    WHERE shop_id = ? AND active = 1
    ORDER BY price_cents
  `).all(shop.id) as any[];

  return NextResponse.json({ shopName: shop.name, plans });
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

  const shop = getShopBySlug(shopSlug);
  if (!shop) return NextResponse.json({ error: "Boutique introuvable" }, { status: 404 });

  const db     = getDb(shop.id);
  const shopId = shop.id;

  const shopSettings = db.prepare(
    "SELECT stripe_secret_key FROM shops WHERE id = ? LIMIT 1"
  ).get(shopId) as { stripe_secret_key: string | null } | undefined;

  if (!shopSettings?.stripe_secret_key) {
    return NextResponse.json({ error: "Paiement non configuré pour cette boutique." }, { status: 400 });
  }

  const plan = db.prepare(`
    SELECT id, name, stripe_price_id, interval_weeks
    FROM subscription_plans
    WHERE id = ? AND shop_id = ? AND active = 1
    LIMIT 1
  `).get(planId, shopId) as { id: string; name: string; stripe_price_id: string | null; interval_weeks: number } | undefined;

  if (!plan) return NextResponse.json({ error: "Plan introuvable" }, { status: 404 });
  if (!plan.stripe_price_id) {
    return NextResponse.json({ error: "Ce plan n'est pas encore configuré pour le paiement en ligne." }, { status: 400 });
  }

  const appUrl = process.env.NEXT_PUBLIC_APP_URL ?? "https://app.hooklab.fr";
  const stripe = getStripeForShop(shopSettings.stripe_secret_key);

  const session = await stripe.checkout.sessions.create({
    mode: "subscription",
    payment_method_types: ["card"],
    customer_email: email.trim(),
    line_items: [{ price: plan.stripe_price_id, quantity: 1 }],
    success_url: `${appUrl}/book/${shopSlug}/abonnement/success?session_id={CHECKOUT_SESSION_ID}`,
    cancel_url:  `${appUrl}/book/${shopSlug}/abonnement`,
    metadata: {
      shop_id:        shopId,
      plan_id:        plan.id,
      shop_slug:      shopSlug,
      first_name:     firstName?.trim() ?? "",
      last_name:      lastName?.trim()  ?? "",
      pet_name:       petName?.trim()   ?? "",
      interval_weeks: String(plan.interval_weeks),
    },
    subscription_data: {
      metadata: {
        shop_id:  shopId,
        plan_id:  plan.id,
        pet_name: petName?.trim() ?? "",
      },
    },
  });

  return NextResponse.json({ url: session.url });
}
