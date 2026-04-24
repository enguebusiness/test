import { NextRequest, NextResponse } from "next/server";
import { requireAdmin } from "@/lib/auth-guards";
import { getDb } from "@/lib/db/client";

function parseCampaign(row: Record<string, unknown>) {
  return {
    ...row,
    offer:         JSON.parse((row.offer as string) || "null"),
    channels:      JSON.parse((row.channels as string) || "null"),
    segment_rules: JSON.parse((row.segment_rules as string) || "null"),
    timing:        JSON.parse((row.timing as string) || "null"),
  };
}

/**
 * PATCH /api/admin/campaigns/[id] — met à jour une campagne
 * DELETE /api/admin/campaigns/[id] — supprime une campagne
 */
export async function PATCH(request: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const { error: authError, ctx } = await requireAdmin();
  if (authError) return authError;
  const { shopId } = ctx!;

  const body = await request.json();

  const sets: string[] = [];
  const values: unknown[] = [];

  if (body.name !== undefined)          { sets.push("name = ?");          values.push(body.name.trim()); }
  if (body.type !== undefined)          { sets.push("type = ?");          values.push(body.type); }
  if (body.objective !== undefined)     { sets.push("objective = ?");     values.push(body.objective); }
  if (body.status !== undefined)        { sets.push("status = ?");        values.push(body.status); }
  if (body.segment_type !== undefined)  { sets.push("segment_type = ?");  values.push(body.segment_type); }
  if (body.segment_rules !== undefined) { sets.push("segment_rules = ?"); values.push(JSON.stringify(body.segment_rules)); }
  if (body.offer !== undefined)         { sets.push("offer = ?");         values.push(JSON.stringify(body.offer)); }
  if (body.channels !== undefined)      { sets.push("channels = ?");      values.push(JSON.stringify(body.channels)); }
  if (body.timing !== undefined)        { sets.push("timing = ?");        values.push(JSON.stringify(body.timing)); }

  if (!sets.length) return NextResponse.json({ error: "Aucun champ à mettre à jour" }, { status: 400 });

  const db = getDb(shopId);
  db.prepare(`UPDATE campaigns SET ${sets.join(", ")} WHERE id = ? AND shop_id = ?`)
    .run(...values, id, shopId);

  const row = db.prepare("SELECT * FROM campaigns WHERE id = ? AND shop_id = ?").get(id, shopId) as Record<string, unknown> | undefined;
  if (!row) return NextResponse.json({ error: "Campagne introuvable" }, { status: 404 });

  return NextResponse.json(parseCampaign(row));
}

export async function DELETE(_request: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const { error: authError, ctx } = await requireAdmin();
  if (authError) return authError;
  const { shopId } = ctx!;

  const db = getDb(shopId);
  db.prepare("DELETE FROM campaigns WHERE id = ? AND shop_id = ?").run(id, shopId);

  return NextResponse.json({ success: true });
}
