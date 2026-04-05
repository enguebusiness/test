import { NextRequest, NextResponse } from "next/server";
import { requireAdmin } from "@/lib/auth-guards";
import { getDb } from "@/lib/db/client";
import { randomBytes, createHash } from "crypto";

function opaqueId() {
  return createHash("md5").update(randomBytes(16)).digest("hex");
}

export async function GET() {
  const { error: authError, ctx } = await requireAdmin();
  if (authError) return authError;
  const { shopId } = ctx!;

  const db = getDb(shopId);
  const rewards = db
    .prepare("SELECT * FROM loyalty_rewards WHERE shop_id = ? AND active = 1 ORDER BY points_cost ASC")
    .all(shopId);

  return NextResponse.json({ rewards });
}

export async function POST(request: NextRequest) {
  const { error: authError, ctx } = await requireAdmin();
  if (authError) return authError;
  const { shopId } = ctx!;

  const { name, points_cost } = await request.json();
  if (!name || !points_cost) return NextResponse.json({ error: "Champs obligatoires manquants" }, { status: 400 });

  const db = getDb(shopId);
  const id = opaqueId();

  db.prepare("INSERT INTO loyalty_rewards (id, shop_id, name, points_cost) VALUES (?, ?, ?, ?)").run(
    id,
    shopId,
    name,
    Number(points_cost),
  );

  const reward = db.prepare("SELECT * FROM loyalty_rewards WHERE id = ?").get(id);
  if (!reward) return NextResponse.json({ error: "Erreur lors de la création" }, { status: 500 });

  return NextResponse.json({ reward }, { status: 201 });
}
