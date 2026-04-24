import { NextRequest, NextResponse } from "next/server";
import { requireAdmin } from "@/lib/auth-guards";
import { getDb } from "@/lib/db/client";

/**
 * GET /api/admin/visits-chart?period=7|30|90
 * Retourne visites + inscriptions par jour pour la période demandée.
 */
export async function GET(request: NextRequest) {
  const { error: authError, ctx } = await requireAdmin();
  if (authError) return authError;
  const { shopId } = ctx!;

  const period = Math.min(90, Math.max(7, parseInt(request.nextUrl.searchParams.get("period") ?? "30", 10)));
  const since = new Date(Date.now() - period * 86_400_000).toISOString();

  const db = getDb(shopId);

  const visitRows = db
    .prepare(
      `SELECT strftime('%Y-%m-%d', created_at) as date, COUNT(*) as count
       FROM visits WHERE shop_id = ? AND created_at >= ?
       GROUP BY date ORDER BY date`
    )
    .all(shopId, since) as { date: string; count: number }[];

  const signupRows = db
    .prepare(
      `SELECT strftime('%Y-%m-%d', created_at) as date, COUNT(*) as count
       FROM customers WHERE shop_id = ? AND created_at >= ?
       GROUP BY date ORDER BY date`
    )
    .all(shopId, since) as { date: string; count: number }[];

  const visitsByDay: Record<string, number> = {};
  for (const r of visitRows) visitsByDay[r.date] = r.count;

  const signupsByDay: Record<string, number> = {};
  for (const r of signupRows) signupsByDay[r.date] = r.count;

  // Build ordered date array
  const dates: string[] = [];
  for (let i = period - 1; i >= 0; i--) {
    dates.push(new Date(Date.now() - i * 86_400_000).toISOString().slice(0, 10));
  }

  const visits = dates.map((d) => ({ date: d, count: visitsByDay[d] ?? 0 }));
  const signups = dates.map((d) => ({ date: d, count: signupsByDay[d] ?? 0 }));

  return NextResponse.json({
    visits,
    signups,
    totals: {
      visits: visits.reduce((s, d) => s + d.count, 0),
      signups: signups.reduce((s, d) => s + d.count, 0),
    },
  });
}
