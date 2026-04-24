import { NextRequest, NextResponse } from "next/server";
import { requireAuth } from "@/lib/auth-guards";
import { getDb } from "@/lib/db/client";
import { shopKey, decryptRow } from "@/lib/db/crypto";

const PII = ["email", "first_name", "last_name", "phone"] as const;

export async function GET(request: NextRequest) {
  const { error: authError, ctx } = await requireAuth();
  if (authError) return authError;
  const { shopId } = ctx!;

  const q = request.nextUrl.searchParams.get("q") ?? "";
  if (q.length < 2) return NextResponse.json([]);

  const db  = getDb(shopId);
  const key = shopKey(shopId);

  const rows = db.prepare(
    "SELECT id, first_name, last_name, email, visit_count, points_balance, opted_in FROM customers WHERE shop_id = ?"
  ).all(shopId) as any[];

  const all = rows.map(r => decryptRow(r, key, PII as unknown as (keyof typeof r)[]));

  const ql = q.toLowerCase();
  const matches = all
    .filter(c =>
      c.email?.toLowerCase().includes(ql) ||
      c.first_name?.toLowerCase().includes(ql) ||
      c.last_name?.toLowerCase().includes(ql)
    )
    .sort((a, b) => (a.last_name ?? "").localeCompare(b.last_name ?? ""))
    .slice(0, 6);

  return NextResponse.json(matches);
}
