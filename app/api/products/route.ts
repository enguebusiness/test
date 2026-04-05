import { NextRequest, NextResponse } from "next/server";
import { requireAuth } from "@/lib/auth-guards";
import { getDb } from "@/lib/db/client";
import { randomBytes, createHash } from "crypto";

function opaqueId() {
  return createHash("md5").update(randomBytes(16)).digest("hex");
}

function parseProduct(row: any) {
  return {
    ...row,
    trigger_needs:        JSON.parse(row.trigger_needs        || "null"),
    coat_types:           JSON.parse(row.coat_types           || "null"),
    related_product_ids:  JSON.parse(row.related_product_ids  || "null"),
  };
}

export async function GET(_req: NextRequest) {
  const { error: authError, ctx } = await requireAuth();
  if (authError) return authError;
  const { shopId } = ctx!;

  const db = getDb(shopId);
  const rows = db
    .prepare("SELECT * FROM shop_products WHERE shop_id = ? ORDER BY name")
    .all(shopId) as any[];

  return NextResponse.json(rows.map(parseProduct));
}

export async function POST(request: NextRequest) {
  const { error: authError, ctx } = await requireAuth();
  if (authError) return authError;
  const { shopId } = ctx!;

  const { name, description, price_cents, trigger_needs, photo_url, coat_types, related_product_ids } = await request.json();
  if (!name?.trim()) return NextResponse.json({ error: "name requis" }, { status: 400 });

  const db  = getDb(shopId);
  const id  = opaqueId();
  const now = new Date().toISOString();

  db.prepare(
    `INSERT INTO shop_products
       (id, shop_id, name, description, price_cents, trigger_needs, photo_url, coat_types, related_product_ids, active, created_at)
     VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, 1, ?)`
  ).run(
    id, shopId,
    name.trim(),
    description || null,
    price_cents || null,
    JSON.stringify(trigger_needs ?? []),
    photo_url || null,
    JSON.stringify(coat_types ?? []),
    JSON.stringify(related_product_ids ?? []),
    now
  );

  const row = db.prepare("SELECT * FROM shop_products WHERE id = ?").get(id) as any;
  return NextResponse.json(parseProduct(row), { status: 201 });
}
