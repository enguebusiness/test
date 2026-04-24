/**
 * Journal d'audit — stocké dans la DB SQLite du shop.
 * Non-bloquant : erreurs loguées en console sans faire échouer la requête.
 */

import { getDb } from "@/lib/db/client";
import { randomBytes, createHash } from "crypto";

function opaqueId(): string {
  return createHash("md5").update(randomBytes(16)).digest("hex");
}

export type AuditAction =
  | "customer.delete"
  | "customer.register"
  | "voucher.redeem"
  | "deletion_request.create"
  | "deletion_request.approve"
  | "deletion_request.reject"
  | "visit.create"
  | "alert.mass_delete";

interface LogParams {
  shopId:        string;
  userId?:       string;
  userRole?:     "admin" | "seller" | "system";
  action:        AuditAction | string;
  resourceType?: string;
  resourceId?:   string;
  metadata?:     Record<string, unknown>;
  ip?:           string;
}

export function logAdminAction(params: LogParams): void {
  try {
    const db = getDb(params.shopId);
    db.prepare(`
      INSERT INTO audit_logs (id, shop_id, user_id, user_role, action, resource_type, resource_id, metadata, ip)
      VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)
    `).run(
      opaqueId(),
      params.shopId,
      params.userId       ?? null,
      params.userRole     ?? "system",
      params.action,
      params.resourceType ?? null,
      params.resourceId   ?? null,
      params.metadata     ? JSON.stringify(params.metadata) : null,
      params.ip           ?? null,
    );
  } catch (e) {
    console.error("[audit]", params.action, e);
  }
}

export function getAuditLogs(shopId: string, limit = 50) {
  const db   = getDb(shopId);
  const rows = db.prepare(
    "SELECT * FROM audit_logs WHERE shop_id = ? ORDER BY created_at DESC LIMIT ?"
  ).all(shopId, limit) as Record<string, unknown>[];
  return rows.map(r => ({ ...r, metadata: r.metadata ? JSON.parse(r.metadata as string) : null }));
}

export function hasMassDeleteAlert(shopId: string): boolean {
  const db     = getDb(shopId);
  const cutoff = new Date(Date.now() - 10 * 60_000).toISOString();
  const row    = db.prepare(
    "SELECT COUNT(*) as cnt FROM audit_logs WHERE shop_id = ? AND action = 'alert.mass_delete' AND created_at >= ?"
  ).get(shopId, cutoff) as { cnt: number };
  return (row?.cnt ?? 0) > 0;
}
