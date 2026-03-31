import { NextRequest, NextResponse } from "next/server";
import { getSupabaseServerClient, getShopId } from "@/lib/supabase/server";
import { getSupabaseAdminClient } from "@/lib/supabase/admin";
import { getStripeForShop } from "@/lib/stripe";

async function getShopStripeKey(shopId: string) {
  const db = getSupabaseAdminClient() as any;
  const { data } = await db.from("shops").select("stripe_secret_key, name").eq("id", shopId).single();
  return { secretKey: data?.stripe_secret_key as string | null, shopName: data?.name as string ?? "" };
}

/** GET — retourne les plans d'abonnement de la boutique */
export async function GET() {
  const supabase = await getSupabaseServerClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user || user.app_metadata?.role !== "admin") {
    return NextResponse.json({ error: "Non autorisé" }, { status: 403 });
  }
  const shopId = await getShopId();
  if (!shopId) return NextResponse.json({ error: "Non autorisé" }, { status: 403 });

  const db = getSupabaseAdminClient() as any;
  const { data } = await db.from("subscription_plans").select("*").eq("shop_id", shopId).order("created_at");
  return NextResponse.json(data ?? []);
}

/** POST — crée un plan + Stripe Product/Price */
export async function POST(request: NextRequest) {
  const supabase = await getSupabaseServerClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user || user.app_metadata?.role !== "admin") {
    return NextResponse.json({ error: "Non autorisé" }, { status: 403 });
  }
  const shopId = await getShopId();
  if (!shopId) return NextResponse.json({ error: "Non autorisé" }, { status: 403 });

  const { name, description, price_cents, interval_weeks = 6 } = await request.json();
  if (!name?.trim() || !price_cents || price_cents <= 0) {
    return NextResponse.json({ error: "Nom et prix requis" }, { status: 400 });
  }

  const { secretKey, shopName } = await getShopStripeKey(shopId);
  let stripePriceId: string | null = null;

  if (secretKey) {
    try {
      const stripe = getStripeForShop(secretKey);
      const product = await stripe.products.create({
        name: `${name} — ${shopName}`,
        description: description ?? undefined,
      });
      const price = await stripe.prices.create({
        product: product.id,
        unit_amount: price_cents,
        currency: "eur",
        recurring: { interval: "month" },
      });
      stripePriceId = price.id;
    } catch (e: any) {
      return NextResponse.json({ error: `Erreur Stripe: ${e.message}` }, { status: 400 });
    }
  }

  const db = getSupabaseAdminClient() as any;
  const { data, error } = await db.from("subscription_plans").insert({
    shop_id:        shopId,
    name:           name.trim(),
    description:    description?.trim() || null,
    price_cents,
    interval_weeks,
    stripe_price_id: stripePriceId,
    active:         true,
  }).select("*").single();

  if (error) return NextResponse.json({ error: error.message }, { status: 500 });
  return NextResponse.json(data, { status: 201 });
}

/** PATCH — active/désactive un plan */
export async function PATCH(request: NextRequest) {
  const supabase = await getSupabaseServerClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user || user.app_metadata?.role !== "admin") {
    return NextResponse.json({ error: "Non autorisé" }, { status: 403 });
  }
  const shopId = await getShopId();
  if (!shopId) return NextResponse.json({ error: "Non autorisé" }, { status: 403 });

  const { id, active } = await request.json();
  if (!id) return NextResponse.json({ error: "id requis" }, { status: 400 });

  const db = getSupabaseAdminClient() as any;
  const { data, error } = await db.from("subscription_plans")
    .update({ active })
    .eq("id", id).eq("shop_id", shopId)
    .select("*").single();

  if (error) return NextResponse.json({ error: error.message }, { status: 500 });
  return NextResponse.json(data);
}
