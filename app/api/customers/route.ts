import { NextRequest, NextResponse } from "next/server";
import { requireAuth } from "@/lib/auth-guards";
import { getDb } from "@/lib/db/client";
import { shopKey, decryptRow } from "@/lib/db/crypto";

const PII = ["email", "first_name", "last_name", "phone"] as const;

/** GET /api/customers?q=Marie — recherche légère pour autocomplete */
export async function GET(request: NextRequest) {
  const { error: authError, ctx } = await requireAuth();
  if (authError) return authError;
  const { shopId } = ctx!;

  const q   = request.nextUrl.searchParams.get("q")?.trim() ?? "";
  const db  = getDb(shopId);
  const key = shopKey(shopId);

  const rows = db.prepare(
    "SELECT id, first_name, last_name, email FROM customers WHERE shop_id = ? ORDER BY last_name LIMIT 200"
  ).all(shopId) as any[];

  const all = rows.map(r => decryptRow(r, key, PII as unknown as (keyof typeof r)[]));

  if (q.length < 2) {
    return NextResponse.json(all.slice(0, 40));
  }

  const ql = q.toLowerCase();
  const matches = all.filter(c =>
    c.first_name?.toLowerCase().includes(ql) ||
    c.last_name?.toLowerCase().includes(ql) ||
    c.email?.toLowerCase().includes(ql)
  ).slice(0, 40);

  return NextResponse.json(matches);
}
