import { NextRequest, NextResponse } from "next/server";
import { requireAdmin } from "@/lib/auth-guards";
import { getDb } from "@/lib/db/client";
import { logAdminAction } from "@/lib/audit";
import { randomUUID } from "crypto";
import { checkTierAlmost } from "@/lib/campaigns/tier-almost-trigger";

interface Params {
  params: Promise<{ customerId: string }>;
}

/**
 * POST /api/admin/customers/[customerId]/points
 * Crédite ou débite manuellement des points sur un client (type 'adjust').
 * Body : { points: number, label?: string }
 *   points > 0 → crédit cadeau
 *   points < 0 → correction manuelle
 */
export async function POST(request: NextRequest, { params }: Params) {
  try {
    const { customerId } = await params;
    const { error: authError, ctx } = await requireAdmin();
    if (authError) return authError;
    const { shopId, userId } = ctx!;

    const body = await request.json() as { points?: unknown; label?: unknown };
    const points = typeof body.points === "number" ? Math.trunc(body.points) : NaN;
    const label  = typeof body.label  === "string" ? body.label.trim().slice(0, 200) : null;

    if (!Number.isFinite(points) || points === 0 || Math.abs(points) > 99_999) {
      return NextResponse.json(
        { error: "La valeur doit être un entier non nul entre -99 999 et 99 999" },
        { status: 400 },
      );
    }

    const db = getDb(shopId);

    const customer = db.prepare(
      "SELECT id, points_balance FROM customers WHERE id = ? AND shop_id = ?"
    ).get(customerId, shopId) as { id: string; points_balance: number } | undefined;

    if (!customer) {
      return NextResponse.json({ error: "Client introuvable" }, { status: 404 });
    }

    const newBalance = Math.max(0, (customer.points_balance ?? 0) + points);

    db.transaction(() => {
      db.prepare(`
        INSERT INTO points_transactions (id, shop_id, customer_id, type, delta, reason, created_at)
        VALUES (?, ?, ?, 'adjust', ?, ?, strftime('%Y-%m-%dT%H:%M:%SZ', 'now'))
      `).run(randomUUID(), shopId, customerId, points, label || (points > 0 ? "Cadeau points fidélité" : "Ajustement manuel"));

      db.prepare(
        "UPDATE customers SET points_balance = ? WHERE id = ? AND shop_id = ?"
      ).run(newBalance, customerId, shopId);
    })();

    logAdminAction({
      shopId,
      userId,
      userRole: "admin",
      action: "points.adjust",
      resourceType: "customer",
      resourceId: customerId,
      metadata: { points, newBalance, label },
    });

    if (points > 0) checkTierAlmost(db, shopId, customerId, newBalance).catch(console.error);

    return NextResponse.json({ ok: true, newBalance });
  } catch (err) {
    console.error("[POST /api/admin/customers/[customerId]/points]", err);
    return NextResponse.json({ error: "Erreur serveur" }, { status: 500 });
  }
}
