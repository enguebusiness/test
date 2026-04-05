import { NextRequest, NextResponse } from "next/server";
import { requireAdmin } from "@/lib/auth-guards";
import { getDb } from "@/lib/db/client";
import { shopKey, decryptRow } from "@/lib/db/crypto";
import type { CustomSegmentDef, CustomCondition } from "@/app/(admin)/segments/segment-definitions";

interface Params { params: Promise<{ segId: string }> }

const PII = ["email", "first_name", "last_name"] as const;

function daysAgo(n: number): string {
  return new Date(Date.now() - n * 86_400_000).toISOString();
}

type Db = ReturnType<typeof getDb>;

/** Résout une liste de clients pour un segment built-in */
function resolveBuiltin(db: Db, shopId: string, segId: string): any[] | null {
  const now = Date.now();
  const d = {
    d7:   new Date(now - 7   * 86_400_000).toISOString(),
    d30:  new Date(now - 30  * 86_400_000).toISOString(),
    d45:  new Date(now - 45  * 86_400_000).toISOString(),
    d60:  new Date(now - 60  * 86_400_000).toISOString(),
    d90:  new Date(now - 90  * 86_400_000).toISOString(),
    d120: new Date(now - 120 * 86_400_000).toISOString(),
    d180: new Date(now - 180 * 86_400_000).toISOString(),
  };

  const baseWhere = "shop_id = ? AND opted_in = 1 AND unsubscribed_at IS NULL";
  const baseOrder = "ORDER BY last_visit_at DESC LIMIT 200";
  const select    = "SELECT id, first_name, last_name, email, visit_count, last_visit_at FROM customers";

  switch (segId) {
    case "champions":
      return db.prepare(`${select} WHERE ${baseWhere} AND last_visit_at >= ? AND visit_count >= 5 ${baseOrder}`)
        .all(shopId, d.d30) as any[];

    case "actifs":
      return db.prepare(`${select} WHERE ${baseWhere} AND last_visit_at >= ? AND visit_count >= 3 ${baseOrder}`)
        .all(shopId, d.d60) as any[];

    case "nouveaux":
      return db.prepare(`${select} WHERE ${baseWhere} AND created_at >= ? ${baseOrder}`)
        .all(shopId, d.d30) as any[];

    case "a_risque":
      return db.prepare(`${select} WHERE ${baseWhere} AND visit_count >= 3 AND last_visit_at < ? AND last_visit_at >= ? ${baseOrder}`)
        .all(shopId, d.d60, d.d90) as any[];

    case "fantomes":
      return db.prepare(`${select} WHERE ${baseWhere} AND visit_count = 1 AND last_visit_at < ? ${baseOrder}`)
        .all(shopId, d.d180) as any[];

    case "a_relancer":
      return db.prepare(`${select} WHERE ${baseWhere} AND last_visit_at < ? AND last_visit_at >= ? ${baseOrder}`)
        .all(shopId, d.d45, d.d120) as any[];

    case "perdus":
      return db.prepare(`${select} WHERE ${baseWhere} AND last_visit_at < ? ${baseOrder}`)
        .all(shopId, d.d120) as any[];

    case "sans_wallet":
      return db.prepare(`${select} WHERE ${baseWhere} AND apple_push_token IS NULL AND google_wallet_object_id IS NULL ${baseOrder}`)
        .all(shopId) as any[];

    case "anniversaire_imminent": {
      const upcoming: string[] = [];
      for (let i = 0; i < 7; i++) {
        const day = new Date(now + i * 86_400_000);
        upcoming.push(`${String(day.getMonth() + 1).padStart(2, "0")}-${String(day.getDate()).padStart(2, "0")}`);
      }
      const placeholders = upcoming.map(() => "?").join(", ");
      return db.prepare(`${select} WHERE ${baseWhere} AND birth_month_day IN (${placeholders}) ${baseOrder}`)
        .all(shopId, ...upcoming) as any[];
    }

    case "proches_graal": {
      const reward = db.prepare(
        "SELECT points_cost FROM loyalty_rewards WHERE shop_id = ? AND active = 1 ORDER BY points_cost ASC LIMIT 1"
      ).get(shopId) as any;
      const minCost = reward?.points_cost ?? 0;
      if (!minCost) return [];
      const threshold = Math.floor(minCost * 0.8);
      return db.prepare(`${select} WHERE ${baseWhere} AND points_balance >= ? AND points_balance < ? ${baseOrder}`)
        .all(shopId, threshold, minCost) as any[];
    }

    default:
      return null;
  }
}

/** Applique une condition custom à un client (filtrage en mémoire) */
function matchCondition(c: any, cond: CustomCondition): boolean {
  switch (cond.op) {
    case "visit_count_gte":     return (c.visit_count ?? 0) >= cond.value;
    case "last_visit_lte_days": return c.last_visit_at != null && c.last_visit_at >= daysAgo(cond.value);
    case "last_visit_gte_days": return c.last_visit_at == null || c.last_visit_at < daysAgo(cond.value);
    case "created_lte_days":    return c.created_at != null && c.created_at >= daysAgo(cond.value);
    case "points_gte":          return (c.points_balance ?? 0) >= cond.value;
    case "points_lte":          return (c.points_balance ?? 0) <= cond.value;
    default: return true;
  }
}

/** Résout un segment custom en liste de clients */
function resolveCustom(db: Db, shopId: string, seg: CustomSegmentDef): any[] {
  if (seg.conditions.length === 0) return [];

  // Load subscribed customers (need all fields for condition matching)
  const all = db.prepare(`
    SELECT id, first_name, last_name, email, visit_count, last_visit_at, created_at, points_balance
    FROM customers
    WHERE shop_id = ? AND opted_in = 1 AND unsubscribed_at IS NULL
    ORDER BY last_visit_at DESC
    LIMIT 200
  `).all(shopId) as any[];

  let result: any[];

  if (seg.operator === "and") {
    result = all.filter(c => seg.conditions.every(cond => matchCondition(c, cond)));
  } else {
    // OR: union with dedup
    const seen = new Set<string>();
    result = [];
    for (const cond of seg.conditions) {
      for (const c of all) {
        if (!seen.has(c.id) && matchCondition(c, cond)) {
          seen.add(c.id);
          result.push(c);
        }
      }
    }
  }

  return result;
}

export async function GET(request: NextRequest, { params }: Params) {
  const { segId } = await params;

  const { error: authError, ctx } = await requireAdmin();
  if (authError) return authError;
  const { shopId } = ctx!;

  const db = getDb(shopId);
  const key = shopKey(shopId);

  // Tenter builtin d'abord
  const builtin = resolveBuiltin(db, shopId, segId);
  if (builtin !== null) {
    const customers = builtin.map(r => decryptRow(r, key, PII));
    return NextResponse.json({ customers, total: customers.length });
  }

  // Sinon, chercher dans les custom segments
  const shopRow = db.prepare("SELECT custom_segments FROM shops WHERE id = ?").get(shopId) as any;
  const customSegs: CustomSegmentDef[] = shopRow?.custom_segments
    ? (() => { try { return JSON.parse(shopRow.custom_segments); } catch { return []; } })()
    : [];

  const seg = customSegs.find(s => s.id === segId);
  if (!seg) return NextResponse.json({ error: "Segment introuvable" }, { status: 404 });

  const rawCustomers = resolveCustom(db, shopId, seg);
  const customers = rawCustomers.map(r => decryptRow(r, key, PII));
  return NextResponse.json({ customers, total: customers.length });
}
