import { NextRequest, NextResponse } from "next/server";
import { requireAdmin } from "@/lib/auth-guards";
import { getDb } from "@/lib/db/client";
import type { CustomSegmentDef, CustomCondition } from "@/app/(admin)/segments/segment-definitions";
import type Database from "better-sqlite3";

// ─── Helpers ─────────────────────────────────────────────────────────────────

function dates() {
  const now = Date.now();
  return {
    d7:   new Date(now - 7   * 86_400_000).toISOString(),
    d30:  new Date(now - 30  * 86_400_000).toISOString(),
    d45:  new Date(now - 45  * 86_400_000).toISOString(),
    d60:  new Date(now - 60  * 86_400_000).toISOString(),
    d90:  new Date(now - 90  * 86_400_000).toISOString(),
    d120: new Date(now - 120 * 86_400_000).toISOString(),
    d180: new Date(now - 180 * 86_400_000).toISOString(),
  };
}

function daysAgo(n: number) {
  return new Date(Date.now() - n * 86_400_000).toISOString();
}

function resolveCustomSegmentIds(db: Database.Database, shopId: string, customSegId: string): Set<string> {
  const shopRow = db.prepare("SELECT custom_segments FROM shops WHERE id = ?").get(shopId) as { custom_segments: string | null } | undefined;
  const segs = JSON.parse(shopRow?.custom_segments || "[]") as CustomSegmentDef[];
  const seg = segs.find(s => s.id === customSegId);
  if (!seg || seg.conditions.length === 0) return new Set();

  function buildConditionWhere(cond: CustomCondition): { sql: string; value: unknown } {
    switch (cond.op) {
      case "visit_count_gte":     return { sql: "visit_count >= ?",                     value: cond.value };
      case "last_visit_lte_days": return { sql: "last_visit_at >= ?",                   value: daysAgo(cond.value) };
      case "last_visit_gte_days": return { sql: "last_visit_at < ?",                    value: daysAgo(cond.value) };
      case "created_lte_days":    return { sql: "created_at >= ?",                      value: daysAgo(cond.value) };
      case "points_gte":          return { sql: "points_balance >= ?",                  value: cond.value };
      case "points_lte":          return { sql: "points_balance <= ?",                  value: cond.value };
      default:                    return { sql: "1=1",                                  value: null };
    }
  }

  const baseWhere = "shop_id = ? AND opted_in = 1 AND unsubscribed_at IS NULL";

  if (seg.operator === "and") {
    const parts = seg.conditions.map(buildConditionWhere);
    const extraWhere = parts.map(p => p.sql).join(" AND ");
    const rows = db
      .prepare(`SELECT id FROM customers WHERE ${baseWhere} AND ${extraWhere} LIMIT 5000`)
      .all(shopId, ...parts.map(p => p.value).filter(v => v !== null)) as { id: string }[];
    return new Set(rows.map(r => r.id));
  }

  // OR: union of each condition
  const result = new Set<string>();
  for (const cond of seg.conditions) {
    const { sql, value } = buildConditionWhere(cond);
    const args: unknown[] = [shopId];
    if (value !== null) args.push(value);
    const rows = db
      .prepare(`SELECT id FROM customers WHERE ${baseWhere} AND ${sql} LIMIT 5000`)
      .all(...args) as { id: string }[];
    for (const r of rows) result.add(r.id);
  }
  return result;
}

function getIdsForSegment(db: Database.Database, shopId: string, segmentId: string): Set<string> {
  if (segmentId.startsWith("custom_segment:")) {
    return resolveCustomSegmentIds(db, shopId, segmentId.slice("custom_segment:".length));
  }

  const d = dates();
  const base = "shop_id = ? AND opted_in = 1 AND unsubscribed_at IS NULL";

  type Row = { id: string };

  switch (segmentId) {
    case "champions":
      return new Set((db.prepare(`SELECT id FROM customers WHERE ${base} AND last_visit_at >= ? AND visit_count >= 5`).all(shopId, d.d30) as Row[]).map(r => r.id));
    case "actifs":
      return new Set((db.prepare(`SELECT id FROM customers WHERE ${base} AND last_visit_at >= ? AND visit_count >= 3`).all(shopId, d.d60) as Row[]).map(r => r.id));
    case "nouveaux":
      return new Set((db.prepare(`SELECT id FROM customers WHERE ${base} AND created_at >= ?`).all(shopId, d.d30) as Row[]).map(r => r.id));
    case "a_risque":
      return new Set((db.prepare(`SELECT id FROM customers WHERE ${base} AND visit_count >= 3 AND last_visit_at < ? AND last_visit_at >= ?`).all(shopId, d.d60, d.d90) as Row[]).map(r => r.id));
    case "fantomes":
      return new Set((db.prepare(`SELECT id FROM customers WHERE ${base} AND visit_count = 1 AND last_visit_at < ?`).all(shopId, d.d180) as Row[]).map(r => r.id));
    case "a_relancer":
      return new Set((db.prepare(`SELECT id FROM customers WHERE ${base} AND last_visit_at < ? AND last_visit_at >= ?`).all(shopId, d.d45, d.d120) as Row[]).map(r => r.id));
    case "perdus":
    case "perdu":
      return new Set((db.prepare(`SELECT id FROM customers WHERE ${base} AND last_visit_at < ?`).all(shopId, d.d120) as Row[]).map(r => r.id));
    case "proches_graal": {
      const reward = db.prepare("SELECT points_cost FROM loyalty_rewards WHERE shop_id = ? AND active = 1 ORDER BY points_cost ASC LIMIT 1").get(shopId) as { points_cost: number } | undefined;
      const minCost = reward?.points_cost ?? 0;
      if (!minCost) return new Set();
      const threshold = Math.floor(minCost * 0.8);
      return new Set((db.prepare(`SELECT id FROM customers WHERE shop_id = ? AND opted_in = 1 AND unsubscribed_at IS NULL AND points_balance >= ? AND points_balance < ?`).all(shopId, threshold, minCost) as Row[]).map(r => r.id));
    }
    case "anniversaire_imminent": {
      const now = Date.now();
      const days: string[] = [];
      for (let i = 0; i < 7; i++) {
        const day = new Date(now + i * 86_400_000);
        days.push(`${String(day.getMonth() + 1).padStart(2, "0")}-${String(day.getDate()).padStart(2, "0")}`);
      }
      const placeholders = days.map(() => "?").join(", ");
      return new Set((db.prepare(`SELECT id FROM customers WHERE ${base} AND birth_month_day IN (${placeholders})`).all(shopId, ...days) as Row[]).map(r => r.id));
    }
    case "sans_wallet":
      return new Set((db.prepare(`SELECT id FROM customers WHERE ${base} AND apple_push_token IS NULL AND google_wallet_object_id IS NULL`).all(shopId) as Row[]).map(r => r.id));
    default:
      // "tous" or unknown → all opted-in
      return new Set((db.prepare(`SELECT id FROM customers WHERE ${base}`).all(shopId) as Row[]).map(r => r.id));
  }
}

function getIdsForTag(db: Database.Database, shopId: string, tag: string): Set<string> {
  // tags is stored as a JSON array — use LIKE for a simple membership check
  const rows = db
    .prepare(`SELECT DISTINCT customer_id FROM visits WHERE shop_id = ? AND tags LIKE ?`)
    .all(shopId, `%${JSON.stringify(tag).replace(/"/g, '"')}%`) as { customer_id: string }[];
  return new Set(rows.map(r => r.customer_id));
}

function intersect(sets: Set<string>[]): Set<string> {
  if (!sets.length) return new Set();
  return sets.reduce((acc, s) => new Set([...acc].filter(id => s.has(id))));
}

function union(sets: Set<string>[]): Set<string> {
  const result = new Set<string>();
  for (const s of sets) s.forEach(id => result.add(id));
  return result;
}

// ─── GET — simple single-segment or legacy category ──────────────────────────

/**
 * GET /api/admin/campaigns/estimate?segment=champions
 *   OR ?category=Robes  (legacy)
 */
export async function GET(request: NextRequest) {
  const { error: authError, ctx } = await requireAdmin();
  if (authError) return authError;
  const { shopId } = ctx!;

  const db = getDb(shopId);
  const { searchParams } = request.nextUrl;
  const segment  = searchParams.get("segment");
  const category = searchParams.get("category");

  if (segment) {
    const ids = getIdsForSegment(db, shopId, segment);
    return NextResponse.json({ count: ids.size, segment });
  }

  // ── Legacy category targeting ────────────────────────────────────────────
  const d = dates();

  if (!category) {
    const row = db
      .prepare("SELECT COUNT(*) as cnt FROM customers WHERE shop_id = ? AND opted_in = 1 AND unsubscribed_at IS NULL AND last_visit_at >= ?")
      .get(shopId, d.d120) as { cnt: number };
    return NextResponse.json({ count: row.cnt ?? 0, category: null, label: "Tous les clients actifs" });
  }

  // Customers who have a visit tagged with this category
  const visitRows = db
    .prepare("SELECT DISTINCT customer_id FROM visits WHERE shop_id = ? AND tags LIKE ?")
    .all(shopId, `%${JSON.stringify(category)}%`) as { customer_id: string }[];

  const customerIds = [...new Set(visitRows.map(v => v.customer_id))];
  if (!customerIds.length) {
    return NextResponse.json({ count: 0, category, label: `Clients "${category}"` });
  }

  const placeholders = customerIds.map(() => "?").join(", ");
  const countRow = db
    .prepare(`SELECT COUNT(*) as cnt FROM customers WHERE shop_id = ? AND opted_in = 1 AND unsubscribed_at IS NULL AND last_visit_at >= ? AND id IN (${placeholders})`)
    .get(shopId, d.d120, ...customerIds) as { cnt: number };

  return NextResponse.json({ count: countRow.cnt ?? 0, category, label: `Clients "${category}" actifs` });
}

// ─── POST — compound multi-condition query ────────────────────────────────────

/**
 * POST /api/admin/campaigns/estimate
 * Body: {
 *   conditions: Array<{ type: "rfm" | "tag"; value: string }>,
 *   operator: "and" | "or"
 * }
 */
export async function POST(request: NextRequest) {
  const { error: authError, ctx } = await requireAdmin();
  if (authError) return authError;
  const { shopId } = ctx!;

  const db = getDb(shopId);

  const body = await request.json() as {
    conditions?: { type: "rfm" | "tag" | "product"; value: string }[];
    operator?: "and" | "or";
  };

  const conditions = body.conditions ?? [];
  const operator = body.operator === "or" ? "or" : "and";

  if (!conditions.length) {
    const row = db
      .prepare("SELECT COUNT(*) as cnt FROM customers WHERE shop_id = ? AND opted_in = 1 AND unsubscribed_at IS NULL")
      .get(shopId) as { cnt: number };
    return NextResponse.json({ count: row.cnt ?? 0 });
  }

  const sets = conditions.map(c =>
    c.type === "tag" || c.type === "product"
      ? getIdsForTag(db, shopId, c.value)
      : getIdsForSegment(db, shopId, c.value)
  );

  const result = operator === "or" ? union(sets) : intersect(sets);
  return NextResponse.json({ count: result.size, operator, conditions });
}
