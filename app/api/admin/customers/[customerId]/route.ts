import { NextRequest, NextResponse } from "next/server";
import { requireAdmin } from "@/lib/auth-guards";
import { getDb } from "@/lib/db/client";
import { shopKey, decrypt } from "@/lib/db/crypto";
import { logAdminAction, hasMassDeleteAlert } from "@/lib/audit";
import { rateLimitDeletionApprove } from "@/lib/rate-limit";
import { getResend } from "@/lib/email/resend-internal";

interface Params {
  params: Promise<{ customerId: string }>;
}

/** GET /api/admin/customers/[customerId] — récupérer un client par son ID */
export async function GET(_request: NextRequest, { params }: Params) {
  try {
    const { customerId } = await params;
    const { error: authError, ctx } = await requireAdmin();
    if (authError) return authError;
    const { shopId } = ctx!;

    const db = getDb(shopId);
    const key = shopKey(shopId);

    const row = db.prepare(
      "SELECT id, email, first_name, last_name, points_balance, visit_count FROM customers WHERE id = ? AND shop_id = ?"
    ).get(customerId, shopId) as any;

    if (!row) return NextResponse.json({ error: "Client introuvable" }, { status: 404 });

    return NextResponse.json({
      customer: {
        id: row.id,
        email: decrypt(row.email, key),
        first_name: decrypt(row.first_name, key),
        last_name: decrypt(row.last_name, key),
        points_balance: row.points_balance,
        visit_count: row.visit_count,
      },
    });
  } catch (err) {
    console.error("[GET /api/admin/customers/[customerId]]", err);
    return NextResponse.json({ error: "Erreur serveur" }, { status: 500 });
  }
}

/** DELETE /api/admin/customers/[customerId] — suppression directe par l'admin */
export async function DELETE(request: NextRequest, { params }: Params) {
  try {
    const { customerId } = await params;

    const { error: authError, ctx } = await requireAdmin();
    if (authError) return authError;
    const { shopId, userId } = ctx!;

    // Rate limit partagé avec les approbations de demandes
    const rl = rateLimitDeletionApprove(shopId);
    if (!rl.allowed) {
      return NextResponse.json(
        { error: "Trop de suppressions en peu de temps. Attendez quelques minutes." },
        { status: 429 }
      );
    }

    const db = getDb(shopId);
    const key = shopKey(shopId);

    // Vérifier que le client appartient bien à cette boutique
    const row = db.prepare(
      "SELECT id, email, first_name, last_name FROM customers WHERE id = ? AND shop_id = ?"
    ).get(customerId, shopId) as any;

    if (!row) {
      return NextResponse.json({ error: "Client introuvable" }, { status: 404 });
    }

    const customer = {
      ...row,
      email:      decrypt(row.email,      key),
      first_name: decrypt(row.first_name, key),
      last_name:  decrypt(row.last_name,  key),
    };

    // Suppression des enregistrements liés
    db.prepare("DELETE FROM pos_transactions WHERE customer_id = ?").run(customerId);
    db.prepare("DELETE FROM visits WHERE customer_id = ? AND shop_id = ?").run(customerId, shopId);
    db.prepare("DELETE FROM push_subscriptions WHERE customer_id = ? AND shop_id = ?").run(customerId, shopId);
    db.prepare("DELETE FROM campaign_sends WHERE customer_id = ?").run(customerId);

    // Suppression du client
    db.prepare("DELETE FROM customers WHERE id = ? AND shop_id = ?").run(customerId, shopId);

    const ip = request.headers.get("x-forwarded-for")?.split(",")[0].trim() ?? undefined;
    const customerName = [customer.last_name, customer.first_name].filter(Boolean).join(" ") || customer.email;

    logAdminAction({
      shopId,
      userId,
      userRole:     "admin",
      action:       "customer.delete",
      resourceType: "customer",
      resourceId:   customerId,
      metadata:     { customer_email: customer.email, customer_name: customerName },
      ip,
    });

    // Alerte suppression en masse (asynchrone, non bloquant)
    Promise.resolve().then(async () => {
      try {
        const alert = hasMassDeleteAlert(shopId);
        if (!alert) return;
        const shop = db.prepare("SELECT name, admin_email FROM shops WHERE id = ?").get(shopId) as any;
        if (!shop) return;
        getResend().emails.send({
          from:    process.env.RESEND_FROM_EMAIL ?? "noreply@hooklab.eu",
          to:      shop.admin_email,
          subject: `⚠️ [${shop.name}] Alerte : suppressions multiples détectées`,
          html: `<p>Votre boutique <strong>${shop.name}</strong> a enregistré plusieurs suppressions de clients en très peu de temps.</p><p>Si vous n'êtes pas à l'origine de ces actions, connectez-vous et consultez l'audit.</p>`,
        }).catch(console.error);
      } catch (e) {
        console.error("[mass-delete-alert]", e);
      }
    });

    return NextResponse.json({ success: true });
  } catch (err) {
    console.error("[DELETE /api/admin/customers/[customerId]]", err);
    return NextResponse.json({ error: "Erreur serveur" }, { status: 500 });
  }
}
