import { NextRequest, NextResponse } from "next/server";
import { requireAuth } from "@/lib/auth-guards";
import { getDb } from "@/lib/db/client";

/**
 * GET /api/admin/pos/transactions?status=pending
 * Liste les transactions POS pour cette boutique.
 * Par défaut : pending (à attribuer).
 */
export async function GET(request: NextRequest) {
  const { error: authError, ctx } = await requireAuth();
  if (authError) return authError;
  const { shopId } = ctx!;

  const status = request.nextUrl.searchParams.get("status") ?? "pending";

  const db = getDb(shopId);
  const rows = db.prepare(
    "SELECT id, customer_id, amount, status, raw, created_at FROM pos_transactions WHERE shop_id = ? AND status = ? AND json_extract(raw, '$.type') = 'sale' ORDER BY created_at DESC LIMIT 50"
  ).all(shopId, status) as Array<{
    id: string;
    customer_id: string | null;
    amount: number | null;
    status: string;
    raw: string | null;
    created_at: string;
  }>;

  const data = rows.map((r) => {
    const raw = r.raw ? JSON.parse(r.raw) : {};
    return {
      id: r.id,
      external_id: raw.external_id ?? null,
      type: raw.type ?? "sale",
      status: r.status,
      amount_cents: raw.amount_cents ?? (r.amount != null ? Math.round(r.amount * 100) : null),
      currency: raw.currency ?? "EUR",
      items: raw.items ?? [],
      payment_method: raw.payment_method ?? null,
      customer_id: r.customer_id,
      transacted_at: raw.transacted_at ?? r.created_at,
    };
  });

  return NextResponse.json(data);
}
