import { NextRequest, NextResponse } from "next/server";
import { requireAdmin } from "@/lib/auth-guards";
import { getDb } from "@/lib/db/client";

interface Params { params: Promise<{ sellerId: string }> }

export async function PATCH(request: NextRequest, { params }: Params) {
  const { error: authError, ctx } = await requireAdmin();
  if (authError) return authError;
  const { shopId } = ctx!;

  const { sellerId } = await params;
  const { active, location } = await request.json();

  const patch: Record<string, unknown> = {};
  if (active   !== undefined) patch.active   = active ? 1 : 0;
  if (location !== undefined) patch.location = location?.trim() || null;

  if (Object.keys(patch).length === 0) {
    return NextResponse.json({ success: true });
  }

  const db   = getDb(shopId);
  const sets = Object.keys(patch).map(k => `${k} = ?`).join(", ");
  db.prepare(`UPDATE sellers SET ${sets} WHERE id = ? AND shop_id = ?`)
    .run(...Object.values(patch), sellerId, shopId);

  return NextResponse.json({ success: true });
}

export async function DELETE(_req: NextRequest, { params }: Params) {
  const { error: authError, ctx } = await requireAdmin();
  if (authError) return authError;
  const { shopId } = ctx!;

  const { sellerId } = await params;
  const db = getDb(shopId);

  db.prepare("DELETE FROM sellers WHERE id = ? AND shop_id = ?").run(sellerId, shopId);

  return NextResponse.json({ success: true });
}
