import { NextRequest, NextResponse } from "next/server";
import { getSupabaseServerClient, getShopId } from "@/lib/supabase/server";
import { getSupabaseAdminClient } from "@/lib/supabase/admin";
import { getStripeForShop } from "@/lib/stripe";

/** GET — retourne les clés Stripe et les prix par prestation */
export async function GET(_req: NextRequest) {
  const supabase = await getSupabaseServerClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user || user.app_metadata?.role !== "admin") {
    return NextResponse.json({ error: "Non autorisé" }, { status: 403 });
  }

  const shopId = await getShopId();
  if (!shopId) return NextResponse.json({ error: "Non autorisé" }, { status: 403 });

  const db = getSupabaseAdminClient() as any;

  const [shopRes, pricesRes] = await Promise.all([
    db.from("shops").select("stripe_publishable_key, stripe_secret_key").eq("id", shopId).single(),
    db.from("booking_prices").select("*").eq("shop_id", shopId),
  ]);

  return NextResponse.json({
    stripePublishableKey: shopRes.data?.stripe_publishable_key ?? null,
    // On ne renvoie PAS la clé secrète — juste un masque
    stripeSecretKeySet:   !!(shopRes.data?.stripe_secret_key),
    prices:               pricesRes.data ?? [],
  });
}

/** PATCH — met à jour les clés Stripe + prix */
export async function PATCH(request: NextRequest) {
  const supabase = await getSupabaseServerClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user || user.app_metadata?.role !== "admin") {
    return NextResponse.json({ error: "Non autorisé" }, { status: 403 });
  }

  const shopId = await getShopId();
  if (!shopId) return NextResponse.json({ error: "Non autorisé" }, { status: 403 });

  const body = await request.json() as {
    stripePublishableKey?: string;
    stripeSecretKey?:      string;
    prices?: Array<{ service: string; price_cents: number; require_payment: boolean }>;
  };

  const db = getSupabaseAdminClient() as any;

  // Valider la clé secrète si fournie
  if (body.stripeSecretKey?.trim()) {
    try {
      const stripe = getStripeForShop(body.stripeSecretKey.trim());
      await stripe.accounts.retrieve(); // test que la clé est valide
    } catch {
      return NextResponse.json({ error: "Clé secrète Stripe invalide." }, { status: 400 });
    }
  }

  // Mettre à jour les clés shop
  const shopPatch: Record<string, string | null> = {};
  if (body.stripePublishableKey !== undefined)
    shopPatch.stripe_publishable_key = body.stripePublishableKey?.trim() || null;
  if (body.stripeSecretKey !== undefined)
    shopPatch.stripe_secret_key = body.stripeSecretKey?.trim() || null;

  if (Object.keys(shopPatch).length > 0) {
    await db.from("shops").update(shopPatch).eq("id", shopId);
  }

  // Upsert des prix par prestation
  if (body.prices?.length) {
    for (const p of body.prices) {
      await db.from("booking_prices").upsert(
        { shop_id: shopId, service: p.service, price_cents: p.price_cents, require_payment: p.require_payment },
        { onConflict: "shop_id,service" }
      );
    }
  }

  return NextResponse.json({ ok: true });
}
