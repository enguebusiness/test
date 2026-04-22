import { NextRequest, NextResponse } from "next/server";
import { requireAdmin } from "@/lib/auth-guards";
import { getDb } from "@/lib/db/client";

interface Params { params: Promise<{ customerId: string }> }

export async function POST(_req: NextRequest, { params }: Params) {
  const { error: authError, ctx } = await requireAdmin();
  if (authError) return authError;
  const { shopId } = ctx!;
  const { customerId } = await params;

  const db = getDb(shopId);
  db.prepare(
    "UPDATE customers SET email_bounce_at = ?, email_bounce_reason = ? WHERE id = ? AND shop_id = ?"
  ).run(new Date().toISOString(), "Boîte pleine — vérifier et corriger l'email", customerId, shopId);

  return NextResponse.json({ ok: true });
}

export async function DELETE(_req: NextRequest, { params }: Params) {
  const { error: authError, ctx } = await requireAdmin();
  if (authError) return authError;
  const { shopId } = ctx!;
  const { customerId } = await params;

  const db = getDb(shopId);
  db.prepare(
    "UPDATE customers SET email_bounce_at = NULL, email_bounce_reason = NULL WHERE id = ? AND shop_id = ?"
  ).run(customerId, shopId);

  return NextResponse.json({ ok: true });
}
