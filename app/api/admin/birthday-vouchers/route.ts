import { NextRequest, NextResponse } from "next/server";
import { requireAdmin } from "@/lib/auth-guards";
import { getDb } from "@/lib/db/client";

/** GET /api/admin/birthday-vouchers?customerId=X — bons anniversaire d'un client */
export async function GET(request: NextRequest) {
  const { error: authError, ctx } = await requireAdmin();
  if (authError) return authError;
  const { shopId } = ctx!;

  const customerId = request.nextUrl.searchParams.get("customerId")?.trim();
  if (!customerId) return NextResponse.json({ vouchers: [] });

  const db = getDb(shopId);
  const vouchers = db.prepare(
    "SELECT id, label, created_at, expires_at, used_at FROM birthday_vouchers WHERE shop_id = ? AND customer_id = ? ORDER BY created_at DESC"
  ).all(shopId, customerId) as Array<{
    id: string; label: string; created_at: string; expires_at: string; used_at: string | null;
  }>;

  return NextResponse.json({ vouchers });
}
