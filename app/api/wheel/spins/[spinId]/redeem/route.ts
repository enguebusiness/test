import { NextRequest, NextResponse } from "next/server";
import { requireAuth } from "@/lib/auth-guards";
import { getDb } from "@/lib/db/client";

/** POST /api/wheel/spins/[spinId]/redeem — marque un lot comme utilisé */
export async function POST(
  _req: NextRequest,
  { params }: { params: Promise<{ spinId: string }> }
) {
  const { error: authError, ctx } = await requireAuth();
  if (authError) return authError;
  const { shopId } = ctx!;

  const { spinId } = await params;
  const db = getDb(shopId);

  const result = db
    .prepare(
      "UPDATE wheel_spins SET redeemed_at = ? WHERE id = ? AND shop_id = ? AND redeemed_at IS NULL"
    )
    .run(new Date().toISOString(), spinId, shopId);

  if (result.changes === 0) {
    return NextResponse.json({ error: "Lot introuvable ou déjà utilisé" }, { status: 404 });
  }

  return NextResponse.json({ success: true });
}
