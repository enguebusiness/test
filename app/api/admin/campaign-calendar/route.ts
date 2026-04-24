import { NextRequest, NextResponse } from "next/server";
import { requireAdmin } from "@/lib/auth-guards";
import { getDb } from "@/lib/db/client";

/**
 * GET /api/admin/campaign-calendar
 * Retourne les entrées du planning triées par date croissante.
 */
export async function GET() {
  const { error: authError, ctx } = await requireAdmin();
  if (authError) return authError;
  const { shopId } = ctx!;

  const db = getDb(shopId);
  const rows = db
    .prepare(
      "SELECT * FROM campaign_calendar WHERE shop_id = ? ORDER BY planned_date ASC"
    )
    .all(shopId);

  return NextResponse.json(rows);
}

/**
 * POST /api/admin/campaign-calendar
 * Crée une nouvelle entrée dans le planning.
 * Body: { planned_date, title, notes? }
 */
export async function POST(request: NextRequest) {
  const { error: authError, ctx } = await requireAdmin();
  if (authError) return authError;
  const { shopId } = ctx!;

  const body = await request.json() as {
    planned_date: string;
    title: string;
    notes?: string | null;
    campaign_id?: string | null;
  };

  if (!body.planned_date || !body.title?.trim()) {
    return NextResponse.json({ error: "planned_date et title requis" }, { status: 400 });
  }

  const db = getDb(shopId);
  const id = require("crypto").randomBytes(4).toString("hex");

  db.prepare(
    "INSERT INTO campaign_calendar (id, shop_id, planned_date, title, notes, campaign_id) VALUES (?, ?, ?, ?, ?, ?)"
  ).run(id, shopId, body.planned_date, body.title.trim(), body.notes ?? null, body.campaign_id ?? null);

  const row = db.prepare("SELECT * FROM campaign_calendar WHERE id = ?").get(id);
  return NextResponse.json(row, { status: 201 });
}
