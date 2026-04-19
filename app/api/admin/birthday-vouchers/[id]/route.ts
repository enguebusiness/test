import { NextRequest, NextResponse } from "next/server";
import { requireAdmin } from "@/lib/auth-guards";
import { getDb } from "@/lib/db/client";

/** PATCH /api/admin/birthday-vouchers/[id] — marquer le bon comme utilisé */
export async function PATCH(
  _request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  const { id } = await params;

  const { error: authError, ctx } = await requireAdmin();
  if (authError) return authError;
  const { shopId, userId } = ctx!;

  const db = getDb(shopId);

  const voucher = db.prepare(
    "SELECT id, used_at, expires_at FROM birthday_vouchers WHERE id = ? AND shop_id = ? LIMIT 1"
  ).get(id, shopId) as { id: string; used_at: string | null; expires_at: string } | undefined;

  if (!voucher) return NextResponse.json({ error: "Bon introuvable" }, { status: 404 });
  if (voucher.used_at) return NextResponse.json({ error: "Bon déjà utilisé" }, { status: 409 });
  if (new Date(voucher.expires_at) < new Date()) return NextResponse.json({ error: "Bon expiré" }, { status: 410 });

  const now = new Date().toISOString();
  db.prepare(
    "UPDATE birthday_vouchers SET used_at = ?, used_by = ? WHERE id = ?"
  ).run(now, userId, id);

  return NextResponse.json({ ok: true, used_at: now });
}
