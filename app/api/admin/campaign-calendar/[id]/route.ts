import { NextRequest, NextResponse } from "next/server";
import { requireAdmin } from "@/lib/auth-guards";
import { getDb } from "@/lib/db/client";

/**
 * PATCH /api/admin/campaign-calendar/[id]
 * Met à jour une entrée : planned_date, title, status, notes, campaign_id.
 */
export async function PATCH(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  const { error: authError, ctx } = await requireAdmin();
  if (authError) return authError;
  const { shopId } = ctx!;
  const { id } = await params;

  const body = await request.json() as {
    planned_date?: string;
    title?: string;
    status?: string;
    notes?: string | null;
    campaign_id?: string | null;
  };

  const db = getDb(shopId);

  const existing = db
    .prepare("SELECT id FROM campaign_calendar WHERE id = ? AND shop_id = ?")
    .get(id, shopId);

  if (!existing) {
    return NextResponse.json({ error: "Not found" }, { status: 404 });
  }

  const setCols: string[] = ["updated_at = strftime('%Y-%m-%dT%H:%M:%SZ','now')"];
  const vals: unknown[] = [];

  if (body.planned_date !== undefined) { setCols.push("planned_date = ?"); vals.push(body.planned_date); }
  if (body.title        !== undefined) { setCols.push("title = ?");         vals.push(body.title.trim()); }
  if (body.status       !== undefined) { setCols.push("status = ?");        vals.push(body.status); }
  if ("notes"       in body)           { setCols.push("notes = ?");         vals.push(body.notes ?? null); }
  if ("campaign_id" in body)           { setCols.push("campaign_id = ?");   vals.push(body.campaign_id ?? null); }

  vals.push(id, shopId);
  db.prepare(
    `UPDATE campaign_calendar SET ${setCols.join(", ")} WHERE id = ? AND shop_id = ?`
  ).run(...vals);

  const updated = db.prepare("SELECT * FROM campaign_calendar WHERE id = ?").get(id);
  return NextResponse.json(updated);
}

/**
 * DELETE /api/admin/campaign-calendar/[id]
 */
export async function DELETE(
  _request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  const { error: authError, ctx } = await requireAdmin();
  if (authError) return authError;
  const { shopId } = ctx!;
  const { id } = await params;

  const db = getDb(shopId);
  db.prepare("DELETE FROM campaign_calendar WHERE id = ? AND shop_id = ?").run(id, shopId);

  return NextResponse.json({ ok: true });
}
