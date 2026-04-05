import { NextRequest, NextResponse } from "next/server";
import { requireAdmin } from "@/lib/auth-guards";
import { getDb } from "@/lib/db/client";

interface Params { params: Promise<{ ruleId: string }> }

export async function PATCH(request: NextRequest, { params }: Params) {
  const { ruleId } = await params;
  const { error: authError, ctx } = await requireAdmin();
  if (authError) return authError;
  const { shopId } = ctx!;

  const body = await request.json();
  const allowed = [
    "name", "is_default", "segment_type", "segment_threshold",
    "visit_threshold", "reward_type", "reward_pct", "reward_amount_euros",
    "reward_min_purchase_euros", "reward_label",
  ] as const;

  const sets: string[] = ["updated_at = ?"];
  const values: unknown[] = [new Date().toISOString()];

  for (const k of allowed) {
    if (k in body) {
      sets.push(`${k} = ?`);
      values.push(body[k] ?? null);
    }
  }

  if (sets.length === 1) return NextResponse.json({ error: "Aucun champ à mettre à jour" }, { status: 400 });

  const db = getDb(shopId);
  db.prepare(`UPDATE reward_rules SET ${sets.join(", ")} WHERE id = ? AND shop_id = ?`)
    .run(...values, ruleId, shopId);

  const rule = db.prepare("SELECT * FROM reward_rules WHERE id = ? AND shop_id = ?").get(ruleId, shopId) as Record<string, unknown> | undefined;
  if (!rule) return NextResponse.json({ error: "Règle introuvable" }, { status: 404 });

  db.prepare("INSERT INTO reward_rules_history (rule_id, shop_id, action, snapshot) VALUES (?, ?, ?, ?)").run(
    ruleId, shopId, "updated", JSON.stringify(rule),
  );

  return NextResponse.json({ rule });
}

export async function DELETE(_req: NextRequest, { params }: Params) {
  const { ruleId } = await params;
  const { error: authError, ctx } = await requireAdmin();
  if (authError) return authError;
  const { shopId } = ctx!;

  const db = getDb(shopId);

  // Snapshot before deactivating
  const rule = db.prepare("SELECT * FROM reward_rules WHERE id = ? AND shop_id = ?").get(ruleId, shopId) as Record<string, unknown> | undefined;
  if (!rule) return NextResponse.json({ error: "Règle introuvable" }, { status: 404 });

  // Soft delete: set active = 0
  db.prepare("UPDATE reward_rules SET active = 0, updated_at = ? WHERE id = ?")
    .run(new Date().toISOString(), ruleId);

  db.prepare("INSERT INTO reward_rules_history (rule_id, shop_id, action, snapshot) VALUES (?, ?, ?, ?)").run(
    ruleId, shopId, "deleted", JSON.stringify(rule),
  );

  return NextResponse.json({ success: true });
}
