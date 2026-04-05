import { NextRequest, NextResponse } from "next/server";
import { getSupabaseServerClient, getShopId } from "@/lib/supabase/server";
import { getSupabaseAdminClient } from "@/lib/supabase/admin";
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

    const supabase = await getSupabaseServerClient();
    const { data: { user } } = await supabase.auth.getUser();
    if (!user) {
      return NextResponse.json({ error: "Non authentifié" }, { status: 401 });
    }

    const role = user.app_metadata?.role ?? "seller";
    if (role !== "admin") {
      return NextResponse.json({ error: "Accès réservé aux admins" }, { status: 403 });
    }

    const shopId = await getShopId();
    if (!shopId) {
      return NextResponse.json({ error: "Boutique non configurée" }, { status: 403 });
    }

    // ─── Rate limit : max 5 suppressions approuvées par boutique par 10 min ──
    if (action === "approve") {
      const rl = await rateLimitDeletionApprove(shopId);
      if (!rl.allowed) {
        return NextResponse.json(
          { error: "Trop de suppressions en peu de temps. Attendez quelques minutes." },
          { status: 429 }
        );
      }
    }

    const admin = getSupabaseAdminClient();
    const ip = request.headers.get("x-forwarded-for")?.split(",")[0].trim() ?? undefined;

    // Récupérer la demande
    const { data: req, error: reqError } = await admin
      .from("deletion_requests")
      .select("id, customer_id, customer_email, customer_name, shop_id, status, requested_by_name")
      .eq("id", requestId)
      .eq("shop_id", shopId)
      .single();

    if (reqError || !req) {
      return NextResponse.json({ error: "Demande introuvable" }, { status: 404 });
    }

    if (req.status !== "pending") {
      return NextResponse.json({ error: "Cette demande a déjà été traitée." }, { status: 409 });
    }

    if (action === "approve") {
      if (req.customer_id) {
        // RGPD art. 17 — pseudonymisation : on efface l'identité mais on conserve
        // l'historique des séances et les données animal (non personnelles une fois
        // l'identité retirée).
        const pseudoEmail = `deleted_${req.customer_id}@noreply.invalid`;
        const { error: pseudoError } = await admin
          .from("customers")
          .update({
            first_name:              null,
            last_name:               null,
            phone:                   null,
            phone_normalized:        null,
            email:                   pseudoEmail,
            opted_in:                false,
            marketing_accepted:      false,
            unsubscribed_at:         new Date().toISOString(),
            deleted_at:              new Date().toISOString(),
            apple_push_token:        null,
            google_wallet_object_id: null,
          })
          .eq("id", req.customer_id)
          .eq("shop_id", shopId);

        if (pseudoError) throw pseudoError;
      }

      // Audit log (le trigger PostgreSQL insère aussi un log, mais on ajoute le contexte applicatif)
      logAdminAction({
        shopId,
        userId:       user.id,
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

      // ─── Alerte pseudonymisations en masse ────────────────────────────────
      hasMassDeleteAlert(shopId).then(async (alert) => {
        if (!alert) return;
        const { data: shop } = await admin
          .from("shops")
          .select("name, admin_email")
          .eq("id", shopId)
          .single();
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
      }).catch(console.error);

    } else {
      logAdminAction({
        shopId,
        userId:       user.id,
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
    const { error: updateError } = await admin
      .from("deletion_requests")
      .update({
        status:      action === "approve" ? "approved" : "rejected",
        reviewed_at: new Date().toISOString(),
        reviewed_by: user.id,
      })
      .eq("id", requestId)
      .eq("shop_id", shopId);

    if (updateError) throw updateError;

    return NextResponse.json({ success: true });
  } catch (error) {
    console.error("[PATCH /api/admin/deletion-requests/[id]]", error);
    return NextResponse.json({ error: "Erreur serveur" }, { status: 500 });
  }
}
