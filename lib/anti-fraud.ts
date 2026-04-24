/**
 * Contrôle anti-fraude : détecte les passages trop rapprochés.
 * Synchrone grâce à better-sqlite3.
 */

import { getDb } from "@/lib/db/client";

const SOFT_WARN_MINUTES = 30;

export interface AntiFraudResult {
  allowed:              true;
  requiresConfirmation: boolean;
  lastVisitAt?:         string;
}

export function checkAntiFraud(customerId: string, shopId: string): AntiFraudResult {
  const db     = getDb(shopId);
  const cutoff = new Date(Date.now() - SOFT_WARN_MINUTES * 60_000).toISOString();

  const row = db.prepare(`
    SELECT created_at FROM visits
    WHERE customer_id = ? AND shop_id = ? AND created_at >= ?
    ORDER BY created_at DESC LIMIT 1
  `).get(customerId, shopId, cutoff) as { created_at: string } | undefined;

  if (!row) return { allowed: true, requiresConfirmation: false };
  return { allowed: true, requiresConfirmation: true, lastVisitAt: row.created_at };
}
