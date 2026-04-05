/**
 * Feature flags — stockés dans la DB SQLite du shop.
 * Priorité : flag shop-specific > flag global (shop_id IS NULL non supporté en SQLite per-shop).
 * Pour un flag global, l'ajouter dans toutes les DBs via migrate-all.ts.
 */

import { getDb } from "@/lib/db/client";

export function isFeatureEnabled(flagName: string, shopId: string): boolean {
  const db  = getDb(shopId);
  const row = db.prepare(
    "SELECT enabled FROM feature_flags WHERE shop_id = ? AND flag_name = ? LIMIT 1"
  ).get(shopId, flagName) as { enabled: number } | undefined;
  return row ? row.enabled === 1 : false;
}

export function getAllFlags(shopId: string) {
  const db = getDb(shopId);
  return db.prepare(
    "SELECT * FROM feature_flags WHERE shop_id = ? ORDER BY flag_name"
  ).all(shopId) as { id: string; flag_name: string; enabled: number; description: string | null }[];
}
