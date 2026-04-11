import { NextRequest, NextResponse } from "next/server";
import { requireAdmin } from "@/lib/auth-guards";
import { getDb } from "@/lib/db/client";

const DEFAULT_SERVICES = [
  { name: "Toilettage complet", duration_min: 90 },
  { name: "Bain + Coupe",       duration_min: 75 },
  { name: "Bain seul",          duration_min: 45 },
  { name: "Coupe seule",        duration_min: 45 },
  { name: "Coupe griffes",      duration_min: 15 },
  { name: "Autre",              duration_min: 60 },
];

export async function GET() {
  const { error: authError, ctx } = await requireAdmin();
  if (authError) return authError;
  const { shopId } = ctx!;
  const db = getDb(shopId);

  const rows = db.prepare(
    "SELECT * FROM grooming_services WHERE shop_id = ? AND active = 1 ORDER BY sort_order ASC, created_at ASC"
  ).all(shopId) as any[];

  // If no custom services configured, return defaults (not saved to DB yet)
  if (rows.length === 0) {
    return NextResponse.json({ services: DEFAULT_SERVICES.map((s, i) => ({ ...s, id: null, shop_id: shopId, active: 1, sort_order: i })), isDefault: true });
  }
  return NextResponse.json({ services: rows, isDefault: false });
}

export async function POST(request: NextRequest) {
  const { error: authError, ctx } = await requireAdmin();
  if (authError) return authError;
  const { shopId } = ctx!;
  const db = getDb(shopId);

  const body = await request.json();
  const { name, duration_min, sort_order } = body;
  if (!name?.trim()) return NextResponse.json({ error: "Nom requis" }, { status: 400 });

  const maxOrder = (db.prepare("SELECT MAX(sort_order) as m FROM grooming_services WHERE shop_id = ?").get(shopId) as any)?.m ?? -1;
  const id = require("crypto").createHash("md5").update(require("crypto").randomBytes(16)).digest("hex");
  db.prepare("INSERT INTO grooming_services (id, shop_id, name, duration_min, sort_order) VALUES (?, ?, ?, ?, ?)")
    .run(id, shopId, name.trim(), duration_min ?? 60, sort_order ?? maxOrder + 1);

  return NextResponse.json(db.prepare("SELECT * FROM grooming_services WHERE id = ?").get(id));
}

export async function PATCH(request: NextRequest) {
  const { error: authError, ctx } = await requireAdmin();
  if (authError) return authError;
  const { shopId } = ctx!;
  const db = getDb(shopId);

  const body = await request.json();
  const { id, name, duration_min, active, sort_order } = body;
  if (!id) return NextResponse.json({ error: "id requis" }, { status: 400 });

  const fields: string[] = [];
  const vals: unknown[] = [];
  if (name       !== undefined) { fields.push("name = ?");         vals.push(name.trim()); }
  if (duration_min !== undefined) { fields.push("duration_min = ?"); vals.push(duration_min); }
  if (active     !== undefined) { fields.push("active = ?");       vals.push(active ? 1 : 0); }
  if (sort_order !== undefined) { fields.push("sort_order = ?");   vals.push(sort_order); }
  if (fields.length === 0) return NextResponse.json({ error: "Rien à mettre à jour" }, { status: 400 });

  db.prepare(`UPDATE grooming_services SET ${fields.join(", ")} WHERE id = ? AND shop_id = ?`).run(...vals, id, shopId);
  return NextResponse.json({ success: true });
}

export async function DELETE(request: NextRequest) {
  const { error: authError, ctx } = await requireAdmin();
  if (authError) return authError;
  const { shopId } = ctx!;
  const db = getDb(shopId);

  const { id } = await request.json();
  if (!id) return NextResponse.json({ error: "id requis" }, { status: 400 });

  db.prepare("DELETE FROM grooming_services WHERE id = ? AND shop_id = ?").run(id, shopId);
  return NextResponse.json({ success: true });
}
