import { NextResponse } from "next/server";
import { requireAuth } from "@/lib/auth-guards";
import { getDb } from "@/lib/db/client";

/**
 * GET /api/admin/pos/products
 * Retourne les noms de produits uniques issus des transactions POS assignées.
 * Source : visits.tags WHERE pos_tx_id IS NOT NULL
 */
export async function GET() {
  const { error: authError, ctx } = await requireAuth();
  if (authError) return authError;
  const { shopId } = ctx!;

  const db = getDb(shopId);

  const rows = db
    .prepare("SELECT tags FROM visits WHERE shop_id = ? AND pos_tx_id IS NOT NULL AND tags IS NOT NULL")
    .all(shopId) as { tags: string }[];

  const names = new Set<string>();
  for (const row of rows) {
    try {
      const arr = JSON.parse(row.tags) as string[];
      for (const name of arr) {
        if (name && name !== "Autre") names.add(name);
      }
    } catch { /* ignore */ }
  }

  return NextResponse.json([...names].sort((a, b) => a.localeCompare(b, "fr")));
}
