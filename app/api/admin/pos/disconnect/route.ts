import { NextRequest, NextResponse } from "next/server";
import { requireAdmin } from "@/lib/auth-guards";
import { getDb } from "@/lib/db/client";

/**
 * POST /api/admin/pos/disconnect
 * Body: { provider: "sumup" | "zettle" | "dish" }
 * Désactive la connexion POS pour cette boutique.
 */
export async function POST(request: NextRequest) {
  const { error: authError, ctx } = await requireAdmin();
  if (authError) return authError;
  const { shopId } = ctx!;

  const { provider } = await request.json();
  if (!provider) return NextResponse.json({ error: "Provider requis" }, { status: 400 });

  const db = getDb(shopId);
  db.prepare(
    "UPDATE pos_connections SET active = 0, access_token = NULL, config = json_remove(COALESCE(config, '{}'), '$.refresh_token') WHERE shop_id = ? AND provider = ?"
  ).run(shopId, provider);

  return NextResponse.json({ success: true });
}
