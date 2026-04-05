import { NextRequest, NextResponse } from "next/server";
import { requireAdmin } from "@/lib/auth-guards";
import { getDb } from "@/lib/db/client";
import { shopKey, decryptRow } from "@/lib/db/crypto";

/** PATCH /api/admin/packs/[id] */
export async function PATCH(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  const { id } = await params;
  const { error: authError, ctx } = await requireAdmin();
  if (authError) return authError;
  const { shopId } = ctx!;

  const body = await request.json();
  const { notes, paidAt, sessionsUsed } = body;

  const setClauses: string[] = [];
  const args: unknown[] = [];

  if (notes !== undefined) { setClauses.push("notes = ?"); args.push(notes?.trim() || null); }
  if (paidAt !== undefined) { setClauses.push("paid_at = ?"); args.push(paidAt || null); }
  if (sessionsUsed !== undefined) { setClauses.push("sessions_used = ?"); args.push(Math.max(0, Number(sessionsUsed))); }
  setClauses.push("updated_at = ?");
  args.push(new Date().toISOString());

  if (setClauses.length === 1) {
    return NextResponse.json({ error: "Aucun champ à mettre à jour" }, { status: 400 });
  }

  args.push(id, shopId);

  const db = getDb(shopId);
  const key = shopKey(shopId);

  const result = db
    .prepare(`UPDATE customer_packs SET ${setClauses.join(", ")} WHERE id = ? AND shop_id = ?`)
    .run(...args);

  if (result.changes === 0) {
    return NextResponse.json({ error: "Pack introuvable" }, { status: 404 });
  }

  const row = db.prepare(`
    SELECT p.id, p.sessions_total, p.sessions_used, p.price_cents, p.paid_at, p.notes, p.created_at,
           c.id as c_id, c.first_name as c_first_name, c.last_name as c_last_name, c.email as c_email
    FROM customer_packs p
    LEFT JOIN customers c ON c.id = p.customer_id
    WHERE p.id = ?
  `).get(id) as any;

  const customer = decryptRow(
    { id: row.c_id, first_name: row.c_first_name, last_name: row.c_last_name, email: row.c_email },
    key,
    ["first_name", "last_name", "email"]
  );

  return NextResponse.json({
    id: row.id,
    sessions_total: row.sessions_total,
    sessions_used: row.sessions_used,
    price_cents: row.price_cents,
    paid_at: row.paid_at,
    notes: row.notes,
    created_at: row.created_at,
    customer,
  });
}

/** DELETE /api/admin/packs/[id] */
export async function DELETE(
  _req: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  const { id } = await params;
  const { error: authError, ctx } = await requireAdmin();
  if (authError) return authError;
  const { shopId } = ctx!;

  const db = getDb(shopId);
  const result = db
    .prepare("DELETE FROM customer_packs WHERE id = ? AND shop_id = ?")
    .run(id, shopId);

  if (result.changes === 0) {
    return NextResponse.json({ error: "Pack introuvable" }, { status: 404 });
  }

  return NextResponse.json({ success: true });
}
