/**
 * POST /api/admin/campaigns/preview
 * Retourne la répartition des canaux pour une audience donnée.
 *
 * Body:
 * {
 *   segment_type: string | null,
 *   segment_rules: object | null,
 *   has_email: boolean,
 *   has_apple: boolean,
 *   has_web: boolean,
 * }
 *
 * Response:
 * {
 *   total: number,
 *   email: number,   // recevra par email
 *   apple: number,   // recevra par Apple Wallet push
 *   web: number,     // recevra par web push
 *   none: number,    // aucun canal disponible
 * }
 */

import { NextRequest, NextResponse } from "next/server";
import { requireAdmin } from "@/lib/auth-guards";
import { getDb } from "@/lib/db/client";
import type { CustomSegmentDef, CustomCondition } from "@/app/(admin)/segments/segment-definitions";
import type Database from "better-sqlite3";

// ─── Audience resolution (copie allégée de dispatch.ts) ─────────────────────

function dates() {
  const now = Date.now();
  return {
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
      case "visit_count_gte":     return { sql: "visit_count >= ?",    value: cond.value };
      case "last_visit_lte_days": return { sql: "last_visit_at >= ?",  value: daysAgo(cond.value) };
      case "last_visit_gte_days": return { sql: "last_visit_at < ?",   value: daysAgo(cond.value) };
      case "created_lte_days":    return { sql: "created_at >= ?",     value: daysAgo(cond.value) };
      case "points_gte":          return { sql: "points_balance >= ?", value: cond.value };
      case "points_lte":          return { sql: "points_balance <= ?", value: cond.value };
      default:                    return { sql: "1=1",                 value: null };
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

function idsForSegment(db: Database.Database, shopId: string, segId: string): Set<string> {
  if (segId.startsWith("custom_segment:")) {
    return resolveCustomSegmentIds(db, shopId, segId.slice("custom_segment:".length));
  }

  const d = dates();
  const base = "shop_id = ? AND opted_in = 1 AND unsubscribed_at IS NULL";
  type Row = { id: string };

  switch (segId) {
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
    case "sans_wallet":
      return new Set((db.prepare(`SELECT id FROM customers WHERE ${base} AND apple_push_token IS NULL AND google_wallet_object_id IS NULL`).all(shopId) as Row[]).map(r => r.id));
    default:
      return new Set((db.prepare(`SELECT id FROM customers WHERE ${base}`).all(shopId) as Row[]).map(r => r.id));
  }
}

function intersect(sets: Set<string>[]): Set<string> {
  if (!sets.length) return new Set();
  return sets.reduce((acc, s) => new Set([...acc].filter(id => s.has(id))));
}
function union(sets: Set<string>[]): Set<string> {
  const out = new Set<string>();
  for (const s of sets) s.forEach(id => out.add(id));
  return out;
}

function resolveAudienceIds(db: Database.Database, shopId: string, segmentType: string | null, segmentRules: any): string[] {
  if (segmentType === "specific" && segmentRules?.customer_ids?.length) {
    return segmentRules.customer_ids as string[];
  }
  if (segmentType === "custom" && segmentRules?.conditions?.length) {
    const { conditions, operators, operator: globalOp } = segmentRules;
    const sets = (conditions as { type: string; value: string }[]).map(c => {
      if (c.type === "tag") {
        const rows = db.prepare("SELECT DISTINCT customer_id FROM visits WHERE shop_id = ? AND tags LIKE ?").all(shopId, `%${JSON.stringify(c.value)}%`) as { customer_id: string }[];
        return new Set(rows.map(r => r.customer_id));
      }
      return idsForSegment(db, shopId, c.value);
    });
    if (operators && operators.length === sets.length - 1) {
      let result = sets[0];
      for (let i = 1; i < sets.length; i++) {
        result = operators[i - 1] === "or" ? union([result, sets[i]]) : intersect([result, sets[i]]);
      }
      return [...result];
    }
    return [...(globalOp === "or" ? union(sets) : intersect(sets))];
  }
  if (segmentType && segmentType !== "tous") {
    return [...idsForSegment(db, shopId, segmentType)];
  }
  const rows = db.prepare("SELECT id FROM customers WHERE shop_id = ? AND opted_in = 1 AND unsubscribed_at IS NULL").all(shopId) as { id: string }[];
  return rows.map(r => r.id);
}

// ─── Route ───────────────────────────────────────────────────────────────────

export async function POST(request: NextRequest) {
  const { error: authError, ctx } = await requireAdmin();
  if (authError) return authError;
  const { shopId } = ctx!;

  const db = getDb(shopId);

  const shopRow = db.prepare("SELECT frequency_cap_30d FROM shops WHERE id = ? LIMIT 1").get(shopId) as { frequency_cap_30d: number } | undefined;
  const cap = shopRow?.frequency_cap_30d ?? 3;

  const body = await request.json() as {
    segment_type?: string | null;
    segment_rules?: any;
    has_email?: boolean;
    has_apple?: boolean;
    has_web?: boolean;
  };

  const hasEmail = body.has_email ?? false;
  const hasApple = body.has_apple ?? false;
  const hasWeb   = body.has_web   ?? false;

  // Résoudre l'audience
  const audienceIds = resolveAudienceIds(db, shopId, body.segment_type ?? null, body.segment_rules ?? null);
  if (!audienceIds.length) {
    return NextResponse.json({ total: 0, email: 0, email_eligible: 0, email_at_cap: 0, cap, apple: 0, web: 0, none: 0 });
  }

  // Charger les colonnes pertinentes pour tous les clients de l'audience (par chunks de 500)
  type CustomerRow = { id: string; email: string | null; opted_in: number; unsubscribed_at: string | null; apple_push_token: string | null };
  let customers: CustomerRow[] = [];
  for (let i = 0; i < audienceIds.length; i += 500) {
    const chunk = audienceIds.slice(i, i + 500);
    const placeholders = chunk.map(() => "?").join(", ");
    const rows = db
      .prepare(`SELECT id, email, opted_in, unsubscribed_at, apple_push_token FROM customers WHERE shop_id = ? AND id IN (${placeholders})`)
      .all(shopId, ...chunk) as CustomerRow[];
    customers = customers.concat(rows);
  }

  // Batch-count recent sends for email customers (frequency cap)
  const emailCustomerIds = customers.filter(c => !!c.email && !!c.opted_in && !c.unsubscribed_at).map(c => c.id);
  const sendCounts = new Map<string, number>();
  if (emailCustomerIds.length > 0) {
    for (let i = 0; i < emailCustomerIds.length; i += 500) {
      const chunk = emailCustomerIds.slice(i, i + 500);
      const ph = chunk.map(() => "?").join(",");
      const rows = db.prepare(
        `SELECT customer_id, COUNT(*) as cnt FROM campaign_sends
         WHERE customer_id IN (${ph}) AND shop_id = ? AND sent_at > datetime('now', '-30 days')
         GROUP BY customer_id`
      ).all(...chunk, shopId) as { customer_id: string; cnt: number }[];
      for (const r of rows) sendCounts.set(r.customer_id, r.cnt);
    }
  }

  // Clients avec web push subscription
  const webPushIds = new Set<string>();
  if (hasWeb && customers.length > 0) {
    for (let i = 0; i < customers.length; i += 500) {
      const chunk = customers.slice(i, i + 500).map(c => c.id);
      const placeholders = chunk.map(() => "?").join(", ");
      const rows = db
        .prepare(`SELECT DISTINCT customer_id FROM push_subscriptions WHERE shop_id = ? AND customer_id IN (${placeholders})`)
        .all(shopId, ...chunk) as { customer_id: string }[];
      for (const row of rows) webPushIds.add(row.customer_id);
    }
  }

  let emailCount = 0, appleCount = 0, webCount = 0, noneCount = 0;
  let emailEligible = 0, emailAtCap = 0;

  for (const c of customers) {
    const canEmail = hasEmail && !!c.email && !!c.opted_in && !c.unsubscribed_at;
    const canApple = hasApple && !!c.apple_push_token;
    const canWeb   = hasWeb   && webPushIds.has(c.id);

    // Priorité : Apple push > Web push pour éviter double notification push
    // Email est toujours envoyé s'il est disponible (canal différent)
    if (canEmail) {
      emailCount++;
      const recentCount = sendCounts.get(c.id) ?? 0;
      if (recentCount >= cap) {
        emailAtCap++;
      } else {
        emailEligible++;
      }
    }
    if (canApple) appleCount++;
    else if (canWeb) webCount++; // web push seulement si pas de Apple push

    if (!canEmail && !canApple && !canWeb) noneCount++;
  }

  return NextResponse.json({
    total: customers.length,
    email: emailCount,
    email_eligible: emailEligible,
    email_at_cap: emailAtCap,
    cap,
    apple: appleCount,
    web:   webCount,
    none:  noneCount,
  });
}
