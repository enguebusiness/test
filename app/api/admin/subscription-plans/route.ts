import { NextRequest, NextResponse } from "next/server";
import { requireAdmin } from "@/lib/auth-guards";
import { getDb } from "@/lib/db/client";
import { shopKey, decrypt } from "@/lib/db/crypto";
import { getStripeForShop } from "@/lib/stripe";
import { randomBytes, createHash } from "crypto";

function opaqueId() {
  return createHash("md5").update(randomBytes(16)).digest("hex");
}

function getShopStripeKey(shopId: string) {
  const db = getDb(shopId);
  const key = shopKey(shopId);
  const row = db.prepare("SELECT stripe_secret_key, name FROM shops WHERE id = ?").get(shopId) as any;
  const secretKey = row?.stripe_secret_key ? decrypt(row.stripe_secret_key, key) : null;
  return { secretKey, shopName: (row?.name as string) ?? "" };
}

/** GET — retourne les plans d'abonnement de la boutique */
export async function GET() {
  const { error: authError, ctx } = await requireAdmin();
  if (authError) return authError;
  const { shopId } = ctx!;

  const db = getDb(shopId);
  const rows = db
    .prepare("SELECT * FROM subscription_plans WHERE shop_id = ? ORDER BY created_at")
    .all(shopId) as any[];

  return NextResponse.json(rows);
}

/** POST — crée un plan + Stripe Product/Price */
export async function POST(request: NextRequest) {
  const { error: authError, ctx } = await requireAdmin();
  if (authError) return authError;
  const { shopId } = ctx!;

  const { name, description, price_cents, interval_weeks = 6 } = await request.json();
  if (!name?.trim() || !price_cents || price_cents <= 0) {
    return NextResponse.json({ error: "Nom et prix requis" }, { status: 400 });
  }

  const { secretKey, shopName } = getShopStripeKey(shopId);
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

  const db = getDb(shopId);
  const id = opaqueId();
  const now = new Date().toISOString();

  try {
    db.prepare(`
      INSERT INTO subscription_plans (id, shop_id, name, description, price_cents, interval_weeks, stripe_price_id, active, created_at)
      VALUES (?, ?, ?, ?, ?, ?, ?, 1, ?)
    `).run(id, shopId, name.trim(), description?.trim() || null, price_cents, interval_weeks, stripePriceId, now);
  } catch (e: any) {
    return NextResponse.json({ error: e.message }, { status: 500 });
  }

  const row = db.prepare("SELECT * FROM subscription_plans WHERE id = ?").get(id);
  return NextResponse.json(row, { status: 201 });
}

/** PATCH — active/désactive un plan */
export async function PATCH(request: NextRequest) {
  const { error: authError, ctx } = await requireAdmin();
  if (authError) return authError;
  const { shopId } = ctx!;

  const { id, active } = await request.json();
  if (!id) return NextResponse.json({ error: "id requis" }, { status: 400 });

  const db = getDb(shopId);
  const result = db
    .prepare("UPDATE subscription_plans SET active = ? WHERE id = ? AND shop_id = ?")
    .run(active ? 1 : 0, id, shopId);

  if (result.changes === 0) {
    return NextResponse.json({ error: "Plan introuvable" }, { status: 404 });
  }

  const row = db.prepare("SELECT * FROM subscription_plans WHERE id = ?").get(id);
  return NextResponse.json(row);
}
