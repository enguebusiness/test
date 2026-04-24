import { NextRequest, NextResponse } from "next/server";
import { requireAdmin } from "@/lib/auth-guards";
import { getDb } from "@/lib/db/client";
import { shopKey, decryptRow } from "@/lib/db/crypto";

const PII = ["email", "first_name", "last_name"] as const;

export async function POST(request: NextRequest) {
  const { error: authError, ctx } = await requireAdmin();
  if (authError) return authError;
  const { shopId } = ctx!;

  const {
    targetTags,
    targetCity,
    segmentType,
    includeCustomers,
  } = await request.json() as {
    targetTags?: string[];
    targetCity?: string;
    segmentType?: "sleeping" | "almost_reward" | null;
    includeCustomers?: boolean;
  };

  const db  = getDb(shopId);
  const key = shopKey(shopId);

  // ─── Résoudre les IDs par ville si nécessaire ────────────────────────────────
  let cityIds: Set<string> | null = null;
  if (targetCity) {
    const cityVisits = db.prepare(
      "SELECT customer_id FROM visits WHERE shop_id = ? AND store_location = ? LIMIT 20000"
    ).all(shopId, targetCity) as any[];
    cityIds = new Set(cityVisits.map((v) => v.customer_id));
    if (cityIds.size === 0) return NextResponse.json({ count: 0, customers: [] });
  }

  let uniqueIds: string[] = [];

  // ─── Segment dormants (aucune visite depuis +60 jours) ──────────────────────
  if (segmentType === "sleeping") {
    const sixtyDaysAgo = new Date();
    sixtyDaysAgo.setDate(sixtyDaysAgo.getDate() - 60);

    const allCustomers = db.prepare(
      "SELECT id FROM customers WHERE shop_id = ? AND opted_in = 1 AND unsubscribed_at IS NULL LIMIT 10000"
    ).all(shopId) as any[];

    const recentVisitRows = db.prepare(
      "SELECT customer_id FROM visits WHERE shop_id = ? AND created_at >= ? LIMIT 20000"
    ).all(shopId, sixtyDaysAgo.toISOString()) as any[];

    const recentIds = new Set(recentVisitRows.map((v) => v.customer_id));
    uniqueIds = allCustomers.filter((c) => !recentIds.has(c.id)).map((c) => c.id);
  }

  // ─── Segment presque récompensés (visit_count % 10 === 9) ───────────────────
  else if (segmentType === "almost_reward") {
    const allCustomers = db.prepare(
      "SELECT id, visit_count FROM customers WHERE shop_id = ? AND opted_in = 1 AND unsubscribed_at IS NULL LIMIT 10000"
    ).all(shopId) as any[];

    uniqueIds = allCustomers
      .filter((c) => (c.visit_count % 10) === 9)
      .map((c) => c.id);
  }

  // ─── Filtre par tags ─────────────────────────────────────────────────────────
  else if (targetTags && targetTags.length > 0) {
    // tags stockés en JSON — filtrer en mémoire
    const visitRows = db.prepare(
      "SELECT customer_id, tags FROM visits WHERE shop_id = ? AND tags IS NOT NULL LIMIT 30000"
    ).all(shopId) as any[];

    const matchingCustomerIds = new Set<string>();
    for (const v of visitRows) {
      try {
        const tags: string[] = JSON.parse(v.tags || "[]");
        if (targetTags.some(t => tags.includes(t))) {
          matchingCustomerIds.add(v.customer_id);
        }
      } catch { /* skip */ }
    }

    if (matchingCustomerIds.size > 0) {
      const ids = [...matchingCustomerIds];
      const optedInRows = db.prepare(
        `SELECT id FROM customers WHERE shop_id = ? AND opted_in = 1 AND unsubscribed_at IS NULL AND id IN (${ids.map(() => "?").join(",")})`
      ).all(shopId, ...ids) as any[];
      uniqueIds = optedInRows.map((c) => c.id);
    }
  }

  // ─── Tous les clients optés ──────────────────────────────────────────────────
  else {
    const allCustomers = db.prepare(
      "SELECT id FROM customers WHERE shop_id = ? AND opted_in = 1 AND unsubscribed_at IS NULL LIMIT 10000"
    ).all(shopId) as any[];
    uniqueIds = allCustomers.map((c) => c.id);
  }

  // ─── Filtre ville ────────────────────────────────────────────────────────────
  if (cityIds) {
    uniqueIds = uniqueIds.filter((id) => cityIds!.has(id));
  }

  if (!includeCustomers) {
    return NextResponse.json({ count: uniqueIds.length });
  }

  if (uniqueIds.length === 0) {
    return NextResponse.json({ count: 0, customers: [] });
  }

  const preview = uniqueIds.slice(0, 200);
  const rows = db.prepare(
    `SELECT id, first_name, last_name, email FROM customers WHERE shop_id = ? AND id IN (${preview.map(() => "?").join(",")})`
  ).all(shopId, ...preview) as any[];

  const customers = rows.map((r) => decryptRow(r, key, PII));

  return NextResponse.json({ count: uniqueIds.length, customers });
}
