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
  const rules = db
    .prepare("SELECT * FROM reward_rules WHERE shop_id = ? AND active = 1 ORDER BY is_default DESC, priority DESC")
    .all(shopId);

  return NextResponse.json({ rules });
}

export async function POST(request: NextRequest) {
  const { error: authError, ctx } = await requireAdmin();
  if (authError) return authError;
  const { shopId } = ctx!;

  const body = await request.json();
  const {
    name, is_default = false, segment_type = "all", segment_threshold,
    visit_threshold, reward_type, reward_pct, reward_amount_euros,
    reward_min_purchase_euros, reward_label,
  } = body;

  if (!name || !visit_threshold || !reward_type) {
    return NextResponse.json({ error: "Champs obligatoires manquants" }, { status: 400 });
  }

  const db = getDb(shopId);
  const id = opaqueId();

  db.prepare(`
    INSERT INTO reward_rules
      (id, shop_id, name, is_default, segment_type, segment_threshold,
       visit_threshold, reward_type, reward_pct, reward_amount_euros,
       reward_min_purchase_euros, reward_label)
    VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
  `).run(
    id, shopId, name,
    is_default ? 1 : 0,
    segment_type,
    segment_threshold ?? null,
    visit_threshold,
    reward_type,
    reward_pct ?? null,
    reward_amount_euros ?? null,
    reward_min_purchase_euros ?? null,
    reward_label ?? null,
  );

  const rule = db.prepare("SELECT * FROM reward_rules WHERE id = ?").get(id) as Record<string, unknown> | undefined;
  if (!rule) return NextResponse.json({ error: "Erreur lors de la création" }, { status: 500 });

  db.prepare("INSERT INTO reward_rules_history (rule_id, shop_id, action, snapshot) VALUES (?, ?, ?, ?)").run(
    id, shopId, "created", JSON.stringify(rule),
  );

  return NextResponse.json({ rule });
}
