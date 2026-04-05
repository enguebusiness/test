import { NextRequest, NextResponse } from "next/server";
import { requireAuth } from "@/lib/auth-guards";
import { getDb } from "@/lib/db/client";
import { shopKey, encrypt, decryptRow } from "@/lib/db/crypto";

export async function PATCH(request: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;

  const { error: authError, ctx } = await requireAuth();
  if (authError) return authError;
  const { shopId } = ctx!;

  const db  = getDb(shopId);
  const key = shopKey(shopId);

  const body = await request.json();
  const { name, breed, coat_type, notes, birth_date, photo_url } = body;

  const setClauses: string[] = ["updated_at = ?"];
  const args: unknown[]      = [new Date().toISOString()];

  if (name       !== undefined) { setClauses.push("name = ?");       args.push(encrypt(name.trim(), key)); }
  if (breed      !== undefined) { setClauses.push("breed = ?");      args.push(breed?.trim() || null); }
  if (coat_type  !== undefined) { setClauses.push("coat_type = ?");  args.push(coat_type || null); }
  if (notes      !== undefined) { setClauses.push("notes = ?");      args.push(notes?.trim() || null); }
  if (birth_date !== undefined) { setClauses.push("birth_date = ?"); args.push(birth_date || null); }
  if (photo_url  !== undefined) { setClauses.push("photo_url = ?");  args.push(photo_url || null); }

  args.push(id, shopId);
  const result = db
    .prepare(`UPDATE pets SET ${setClauses.join(", ")} WHERE id = ? AND shop_id = ?`)
    .run(...args);

  if (result.changes === 0) {
    return NextResponse.json({ error: "Animal introuvable" }, { status: 404 });
  }

  const row = db.prepare("SELECT * FROM pets WHERE id = ?").get(id) as any;
  return NextResponse.json(decryptRow(row, key, ["name"]));
}

export async function DELETE(_req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;

  const { error: authError, ctx } = await requireAuth();
  if (authError) return authError;
  const { shopId } = ctx!;

  const db = getDb(shopId);
  const result = db.prepare("DELETE FROM pets WHERE id = ? AND shop_id = ?").run(id, shopId);

  if (result.changes === 0) {
    return NextResponse.json({ error: "Animal introuvable" }, { status: 404 });
  }
  return NextResponse.json({ success: true });
}
