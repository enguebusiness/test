import { NextRequest, NextResponse } from "next/server";
import { requireAuth } from "@/lib/auth-guards";
import { getDb } from "@/lib/db/client";

const PAGE_SIZE = 50;

/** GET /api/admin/customers/[customerId]/visits?offset=0 */
export async function GET(
  request: NextRequest,
  { params }: { params: Promise<{ customerId: string }> }
) {
  const { error: authError, ctx } = await requireAuth();
  if (authError) return authError;
  const { shopId } = ctx!;

  const { customerId } = await params;
  const offset = Math.max(0, parseInt(request.nextUrl.searchParams.get("offset") ?? "0", 10));

  const db = getDb(shopId);

  const visits = db.prepare(`
    SELECT id, created_at, visit_count, tags, spend_range, added_by, store_location,
           refunded_amount, refunded_items
    FROM visits
    WHERE customer_id = ? AND shop_id = ?
    ORDER BY created_at DESC
    LIMIT ? OFFSET ?
  `).all(customerId, shopId, PAGE_SIZE, offset) as any[];

  const totalRow = db.prepare(
    "SELECT COUNT(*) as cnt FROM visits WHERE customer_id = ? AND shop_id = ?"
  ).get(customerId, shopId) as { cnt: number };

  const total = totalRow?.cnt ?? 0;

  // Parse JSON columns
  const parsed = visits.map(v => ({
    ...v,
    tags: v.tags ? JSON.parse(v.tags) : null,
    refunded_items: v.refunded_items ? JSON.parse(v.refunded_items) : null,
  }));

  return NextResponse.json({
    visits: parsed,
    pagination: {
      offset,
      pageSize: PAGE_SIZE,
      total,
      hasMore: offset + PAGE_SIZE < total,
    },
  });
}
