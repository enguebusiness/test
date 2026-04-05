import { NextRequest, NextResponse } from "next/server";
import { requireAuth } from "@/lib/auth-guards";
import { getDb } from "@/lib/db/client";

/** GET /api/visits/count?from=ISO&to=ISO — nombre de visites sur une période */
export async function GET(request: NextRequest) {
  const { error: authError, ctx } = await requireAuth();
  if (authError) return authError;
  const { shopId } = ctx!;

  const { searchParams } = new URL(request.url);
  const from = searchParams.get("from");
  const to   = searchParams.get("to");

  const db = getDb(shopId);

  let sql = "SELECT COUNT(*) as count FROM visits WHERE shop_id = ?";
  const args: unknown[] = [shopId];

  if (from) { sql += " AND created_at >= ?"; args.push(from); }
  if (to)   { sql += " AND created_at <= ?"; args.push(to); }

  const row = db.prepare(sql).get(...args) as { count: number };
  return NextResponse.json({ count: row?.count ?? 0 });
}
