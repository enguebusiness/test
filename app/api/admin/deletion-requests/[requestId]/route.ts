import { NextRequest, NextResponse } from "next/server";
import { requireAdmin } from "@/lib/auth-guards";
import { getDb } from "@/lib/db/client";
import { shopKey, encrypt } from "@/lib/db/crypto";
import { logAdminAction, hasMassDeleteAlert } from "@/lib/audit";
import { rateLimitDeletionApprove } from "@/lib/rate-limit";
import { getResend } from "@/lib/email/resend-internal";

interface Params {
  params: Promise<{ requestId: string }>;
}

export async function PATCH(request: NextRequest, { params }: Params) {
  try {
    const { requestId } = await params;
    const body = await request.json();
    const { action } = body; // "approve" | "reject"

    if (action !== "approve" && action !== "reject") {
      return NextResponse.json({ error: "Action invalide (approve | reject)" }, { status: 400 });
    }

    const { error: authError, ctx } = await requireAdmin();
    if (authError) return authError;
    const { shopId, userId } = ctx!;

    // ─── Rate limit : max 5 suppressions approuvées par boutique par 10 min ──
    if (action === "approve") {
      const rl = rateLimitDeletionApprove(shopId);
      if (!rl.allowed) {
        return NextResponse.json(
          { error: "Trop de suppressions en peu de temps. Attendez quelques minutes." },
          { status: 429 }
        );
      }
    }

    const db = getDb(shopId);
    const key = shopKey(shopId);
    const ip = request.headers.get("x-forwarded-for")?.split(",")[0].trim() ?? undefined;

    // Récupérer la demande
    const req = db.prepare(`
      SELECT id, customer_id, customer_email, customer_name, shop_id, status, requested_by_name, deletion_type
      FROM deletion_requests
      WHERE id = ? AND shop_id = ?
    `).get(requestId, shopId) as any;

    if (!req) {
      return NextResponse.json({ error: "Demande introuvable" }, { status: 404 });
    }

    if (req.status !== "pending") {
      return NextResponse.json({ error: "Cette demande a déjà été traitée." }, { status: 409 });
    }

    if (action === "approve") {
      if (req.customer_id) {
        const now = new Date().toISOString();
        if (req.deletion_type === "full_delete") {
          // Suppression complète — efface toutes les données y compris l'historique
          db.prepare("DELETE FROM customers WHERE id = ? AND shop_id = ?")
            .run(req.customer_id, shopId);
        } else {
          // Pseudonymisation — efface l'identité mais conserve l'historique
          const pseudoEmail = `deleted_${req.customer_id}@noreply.invalid`;
          db.prepare(`
            UPDATE customers SET
              first_name              = NULL,
              last_name               = NULL,
              phone                   = NULL,
              phone_normalized        = NULL,
              email                   = ?,
              opted_in                = 0,
              marketing_accepted      = 0,
              unsubscribed_at         = ?,
              deleted_at              = ?,
              apple_push_token        = NULL,
              google_wallet_object_id = NULL
            WHERE id = ? AND shop_id = ?
          `).run(encrypt(pseudoEmail, key), now, now, req.customer_id, shopId);
        }
      }

      // Audit log
      logAdminAction({
        shopId,
        userId,
        userRole:     "admin",
        action:       "deletion_request.approve",
        resourceType: "deletion_request",
        resourceId:   req.id,
        metadata: {
          customer_email: req.customer_email,
          customer_name:  req.customer_name,
          requested_by:   req.requested_by_name,
        },
        ip,
      });

      // Alerte pseudonymisations en masse (asynchrone, non bloquant)
      Promise.resolve().then(async () => {
        try {
          const alert = hasMassDeleteAlert(shopId);
          if (!alert) return;
          const shop = db.prepare("SELECT name, admin_email FROM shops WHERE id = ?").get(shopId) as any;
          if (!shop) return;
          const resend = getResend();
          resend.emails.send({
            from:    process.env.RESEND_FROM_EMAIL ?? "noreply@hooklab.fr",
            to:      shop.admin_email,
            subject: `⚠️ [${shop.name}] Alerte : pseudonymisations multiples détectées`,
            html: `
              <p>Bonjour,</p>
              <p>Votre boutique <strong>${shop.name}</strong> a enregistré plusieurs pseudonymisations
              de comptes clients en très peu de temps.</p>
              <p>Si vous n'êtes pas à l'origine de ces actions, connectez-vous immédiatement
              à votre tableau de bord et consultez le journal d'audit.</p>
              <p style="margin-top:24px;color:#888;font-size:12px;">
                Récurrence par Hooklab — Sécurité RGPD
              </p>
            `,
          }).catch(console.error);
        } catch (e) {
          console.error("[mass-delete-alert]", e);
        }
      });

    } else {
      logAdminAction({
        shopId,
        userId,
        userRole:     "admin",
        action:       "deletion_request.reject",
        resourceType: "deletion_request",
        resourceId:   req.id,
        metadata: {
          customer_email: req.customer_email,
          customer_name:  req.customer_name,
        },
        ip,
      });
    }

    // Mettre à jour le statut de la demande
    db.prepare(`
      UPDATE deletion_requests SET
        status      = ?,
        reviewed_at = ?,
        reviewed_by = ?
      WHERE id = ? AND shop_id = ?
    `).run(
      action === "approve" ? "approved" : "rejected",
      new Date().toISOString(),
      userId,
      requestId,
      shopId,
    );

    return NextResponse.json({ success: true });
  } catch (error) {
    console.error("[PATCH /api/admin/deletion-requests/[id]]", error);
    return NextResponse.json({ error: "Erreur serveur" }, { status: 500 });
  }
}
