import { NextRequest, NextResponse } from "next/server";
import { requireAuth } from "@/lib/auth-guards";
import { getDb } from "@/lib/db/client";
import { shopKey, decryptRow } from "@/lib/db/crypto";

interface RouteParams {
  params: Promise<{ customerId: string }>;
}

const PII = ["email", "first_name", "last_name", "phone"] as const;

const SPEND_WEIGHTS: Record<string, number> = {
  "<50": 1,
  "50-100": 2,
  "100-200": 4,
  "200+": 6,
};

function computeAvgValueScore(visits: { spend_range: string | null }[]): number | null {
  const scored = visits.filter((v) => v.spend_range && SPEND_WEIGHTS[v.spend_range] !== undefined);
  if (scored.length === 0) return null;
  const sum = scored.reduce((acc, v) => acc + SPEND_WEIGHTS[v.spend_range!], 0);
  return sum / scored.length;
}

export async function GET(_req: NextRequest, { params }: RouteParams) {
  const { customerId } = await params;

  const { error: authError, ctx } = await requireAuth();
  if (authError) return authError;
  const { shopId } = ctx!;

  const db  = getDb(shopId);
  const key = shopKey(shopId);

  const sevenDaysAgo = new Date(Date.now() - 7 * 86_400_000).toISOString();
  const now          = new Date().toISOString();

  const rawCustomer = db.prepare(
    "SELECT id, first_name, last_name, email, visit_count, points_balance, opted_in, unsubscribed_at FROM customers WHERE id = ? AND shop_id = ?"
  ).get(customerId, shopId) as any;

  if (!rawCustomer) {
    return NextResponse.json({ error: "Client introuvable" }, { status: 404 });
  }

  const customerData = decryptRow(rawCustomer, key, PII as unknown as (keyof typeof rawCustomer)[]);

  const visits = db.prepare(
    "SELECT id, visit_count, tags, spend_range, created_at, added_by FROM visits WHERE customer_id = ? AND shop_id = ? ORDER BY created_at DESC LIMIT 20"
  ).all(customerId, shopId) as any[];

  const activeVouchers = db.prepare(
    "SELECT id, code, discount_pct, expires_at, reward_label FROM vouchers WHERE customer_id = ? AND shop_id = ? AND redeemed_at IS NULL AND expires_at > ?"
  ).all(customerId, shopId, now) as any[];

  const activeWheelPrize = db.prepare(
    "SELECT id, prize_label, prize_description, spun_at FROM wheel_spins WHERE customer_id = ? AND shop_id = ? AND spun_at IS NOT NULL AND redeemed_at IS NULL AND spun_at > ? ORDER BY spun_at DESC LIMIT 1"
  ).get(customerId, shopId, sevenDaysAgo) as any ?? null;

  const avgValueScore = computeAvgValueScore(visits);

  return NextResponse.json({
    customer: customerData,
    recentVisits: visits.slice(0, 3),
    activeVouchers,
    avgValueScore,
    activeWheelPrize,
  });
}
