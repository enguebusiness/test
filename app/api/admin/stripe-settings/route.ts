import { NextRequest, NextResponse } from "next/server";
import { requireAdmin } from "@/lib/auth-guards";
import { getDb } from "@/lib/db/client";
import { shopKey, decrypt, encrypt } from "@/lib/db/crypto";
import { getStripeForShop } from "@/lib/stripe";

/** GET — retourne les clés Stripe et les prix par prestation */
export async function GET(_req: NextRequest) {
  const { error: authError, ctx } = await requireAdmin();
  if (authError) return authError;
  const { shopId } = ctx!;

  const db = getDb(shopId);
  const key = shopKey(shopId);

  const shop = db
    .prepare("SELECT stripe_publishable_key, stripe_secret_key FROM shops WHERE id = ?")
    .get(shopId) as any;

  const prices = db
    .prepare("SELECT * FROM booking_prices WHERE shop_id = ?")
    .all(shopId) as any[];

  return NextResponse.json({
    stripePublishableKey: shop?.stripe_publishable_key ?? null,
    // On ne renvoie PAS la clé secrète — juste un masque
    stripeSecretKeySet: !!(shop?.stripe_secret_key
      ? decrypt(shop.stripe_secret_key, key)
      : null),
    prices,
  });
}

/** PATCH — met à jour les clés Stripe + prix */
export async function PATCH(request: NextRequest) {
  const { error: authError, ctx } = await requireAdmin();
  if (authError) return authError;
  const { shopId } = ctx!;

  const body = await request.json() as {
    stripePublishableKey?: string;
    stripeSecretKey?: string;
    prices?: Array<{ service: string; price_cents: number; require_payment: boolean }>;
  };

  const db = getDb(shopId);
  const key = shopKey(shopId);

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
  const setClauses: string[] = [];
  const args: unknown[] = [];

  if (body.stripePublishableKey !== undefined) {
    setClauses.push("stripe_publishable_key = ?");
    args.push(body.stripePublishableKey?.trim() || null);
  }
  if (body.stripeSecretKey !== undefined) {
    const rawKey = body.stripeSecretKey?.trim() || null;
    setClauses.push("stripe_secret_key = ?");
    args.push(rawKey ? encrypt(rawKey, key) : null);
  }

  if (setClauses.length > 0) {
    args.push(shopId);
    db.prepare(`UPDATE shops SET ${setClauses.join(", ")} WHERE id = ?`).run(...args);
  }

  // Upsert des prix par prestation
  if (body.prices?.length) {
    const upsert = db.prepare(`
      INSERT INTO booking_prices (shop_id, service, price_cents, require_payment)
      VALUES (?, ?, ?, ?)
      ON CONFLICT(shop_id, service) DO UPDATE SET
        price_cents = excluded.price_cents,
        require_payment = excluded.require_payment
    `);
    for (const p of body.prices) {
      upsert.run(shopId, p.service, p.price_cents, p.require_payment ? 1 : 0);
    }
  }

  return NextResponse.json({ ok: true });
}
