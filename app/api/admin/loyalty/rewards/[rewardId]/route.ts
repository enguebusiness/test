import { NextRequest, NextResponse } from "next/server";
import { requireAdmin } from "@/lib/auth-guards";
import { getDb } from "@/lib/db/client";

interface Params { params: Promise<{ rewardId: string }> }

export async function PATCH(request: NextRequest, { params }: Params) {
  const { rewardId } = await params;
  const { error: authError, ctx } = await requireAdmin();
  if (authError) return authError;
  const { shopId } = ctx!;

  const body = await request.json();

  const sets: string[] = [];
  const values: unknown[] = [];

  if ("name" in body)        { sets.push("name = ?");        values.push(body.name); }
  if ("points_cost" in body) { sets.push("points_cost = ?"); values.push(Number(body.points_cost)); }

  if (!sets.length) return NextResponse.json({ error: "Aucun champ à mettre à jour" }, { status: 400 });

  const db = getDb(shopId);
  db.prepare(`UPDATE loyalty_rewards SET ${sets.join(", ")} WHERE id = ? AND shop_id = ?`)
    .run(...values, rewardId, shopId);

  const reward = db.prepare("SELECT * FROM loyalty_rewards WHERE id = ? AND shop_id = ?").get(rewardId, shopId);
  if (!reward) return NextResponse.json({ error: "Introuvable" }, { status: 404 });

  return NextResponse.json({ reward });
}

export async function DELETE(_req: NextRequest, { params }: Params) {
  const { rewardId } = await params;
  const { error: authError, ctx } = await requireAdmin();
  if (authError) return authError;
  const { shopId } = ctx!;

  const db = getDb(shopId);
  db.prepare("UPDATE loyalty_rewards SET active = 0 WHERE id = ? AND shop_id = ?").run(rewardId, shopId);

  return NextResponse.json({ success: true });
}
