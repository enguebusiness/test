import { NextRequest, NextResponse } from "next/server";
import { requireAuth } from "@/lib/auth-guards";
import { getDb } from "@/lib/db/client";

function parseProduct(row: any) {
  return {
    ...row,
    trigger_needs:        JSON.parse(row.trigger_needs        || "null"),
    coat_types:           JSON.parse(row.coat_types           || "null"),
    related_product_ids:  JSON.parse(row.related_product_ids  || "null"),
  };
}

export async function PATCH(request: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;

  const { error: authError, ctx } = await requireAuth();
  if (authError) return authError;
  const { shopId } = ctx!;

  const db   = getDb(shopId);
  const body = await request.json();

  const setClauses: string[] = ["updated_at = ?"];
  const args: unknown[]      = [new Date().toISOString()];

  if (body.name                !== undefined) { setClauses.push("name = ?");                args.push(body.name?.trim()); }
  if (body.description         !== undefined) { setClauses.push("description = ?");         args.push(body.description || null); }
  if (body.price_cents         !== undefined) { setClauses.push("price_cents = ?");         args.push(body.price_cents || null); }
  if (body.trigger_needs       !== undefined) { setClauses.push("trigger_needs = ?");       args.push(JSON.stringify(body.trigger_needs ?? [])); }
  if (body.active              !== undefined) { setClauses.push("active = ?");              args.push(body.active ? 1 : 0); }
  if (body.photo_url           !== undefined) { setClauses.push("photo_url = ?");           args.push(body.photo_url || null); }
  if (body.coat_types          !== undefined) { setClauses.push("coat_types = ?");          args.push(JSON.stringify(body.coat_types ?? [])); }
  if (body.related_product_ids !== undefined) { setClauses.push("related_product_ids = ?"); args.push(JSON.stringify(body.related_product_ids ?? [])); }

  args.push(id, shopId);
  const result = db
    .prepare(`UPDATE shop_products SET ${setClauses.join(", ")} WHERE id = ? AND shop_id = ?`)
    .run(...args);

  if (result.changes === 0) {
    return NextResponse.json({ error: "Produit introuvable" }, { status: 404 });
  }

  const row = db.prepare("SELECT * FROM shop_products WHERE id = ?").get(id) as any;
  return NextResponse.json(parseProduct(row));
}

export async function DELETE(_req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;

  const { error: authError, ctx } = await requireAuth();
  if (authError) return authError;
  const { shopId } = ctx!;

  const db = getDb(shopId);
  const result = db.prepare("DELETE FROM shop_products WHERE id = ? AND shop_id = ?").run(id, shopId);

  if (result.changes === 0) {
    return NextResponse.json({ error: "Produit introuvable" }, { status: 404 });
  }
  return NextResponse.json({ success: true });
}
