import { NextRequest, NextResponse } from "next/server";
import { requireAuth } from "@/lib/auth-guards";
import { getDb } from "@/lib/db/client";

/**
 * GET /api/admin/sms/stats
 * Retourne les stats d'envoi SMS du mois courant pour cette boutique.
 * Requiert : admin ou seller authentifié.
 */
export async function GET(_req: NextRequest) {
  const { error: authError, ctx } = await requireAuth();
  if (authError) return authError;
  const { shopId } = ctx!;

  const db = getDb(shopId);

  const monthStart = new Date();
  monthStart.setDate(1);
  monthStart.setHours(0, 0, 0, 0);
  const monthStartIso = monthStart.toISOString();

  const sentRow = db
    .prepare(
      "SELECT COUNT(*) as count FROM sms_logs WHERE shop_id = ? AND status = 'sent' AND sent_at >= ?"
    )
    .get(shopId, monthStartIso) as any;

  const failedRow = db
    .prepare(
      "SELECT COUNT(*) as count FROM sms_logs WHERE shop_id = ? AND status = 'failed' AND sent_at >= ?"
    )
    .get(shopId, monthStartIso) as any;

  const optinRow = db
    .prepare("SELECT COUNT(*) as count FROM customers WHERE shop_id = ? AND sms_opted_in = 1")
    .get(shopId) as any;

  return NextResponse.json({
    sentThisMonth: sentRow?.count ?? 0,
    failedThisMonth: failedRow?.count ?? 0,
    optinCount: optinRow?.count ?? 0,
  });
}
