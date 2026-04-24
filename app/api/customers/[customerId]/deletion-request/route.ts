import { NextRequest, NextResponse } from "next/server";
import { requireAuth } from "@/lib/auth-guards";
import { getDb } from "@/lib/db/client";
import { shopKey, decryptRow } from "@/lib/db/crypto";
import { getResend } from "@/lib/email/resend-internal";
import { formatCustomerName } from "@/lib/utils";
import { randomBytes, createHash } from "crypto";

const PII = ["email", "first_name", "last_name", "phone"] as const;

function opaqueId() {
  return createHash("md5").update(randomBytes(16)).digest("hex");
}

interface Params {
  params: Promise<{ customerId: string }>;
}

export async function POST(request: NextRequest, { params }: Params) {
  try {
    const { customerId } = await params;
    const body = await request.json();
    const { reason } = body;

    const { error: authError, ctx } = await requireAuth();
    if (authError) return authError;
    const { shopId, userId } = ctx!;

    const db  = getDb(shopId);
    const key = shopKey(shopId);

    // Vérifier que le client appartient bien à cette boutique
    const rawCustomer = db.prepare(
      "SELECT id, email, first_name, last_name FROM customers WHERE id = ? AND shop_id = ?"
    ).get(customerId, shopId) as any;

    if (!rawCustomer) {
      return NextResponse.json({ error: "Client introuvable" }, { status: 404 });
    }

    const customer = decryptRow(rawCustomer, key, PII as unknown as (keyof typeof rawCustomer)[]);

    // Vérifier qu'il n'existe pas déjà une demande en attente pour ce client
    const existing = db.prepare(
      "SELECT id FROM deletion_requests WHERE customer_id = ? AND shop_id = ? AND status = 'pending'"
    ).get(customerId, shopId) as any;

    if (existing) {
      return NextResponse.json({ error: "Une demande est déjà en attente pour ce client." }, { status: 409 });
    }

    // Récupérer le nom du vendeur depuis les sellers
    const seller = db.prepare(
      "SELECT name FROM sellers WHERE id = ? AND shop_id = ?"
    ).get(userId, shopId) as any;

    const requestedByName = seller?.name ?? "Vendeur inconnu";
    const customerName    = formatCustomerName(customer);

    // Insérer la demande
    db.prepare(`
      INSERT INTO deletion_requests (id, shop_id, customer_id, customer_email, customer_name, requested_by, requested_by_name, reason, status)
      VALUES (?, ?, ?, ?, ?, ?, ?, ?, 'pending')
    `).run(
      opaqueId(),
      shopId,
      customerId,
      customer.email,
      customerName,
      userId,
      requestedByName,
      reason ?? null,
    );

    // Récupérer l'email admin pour la notification
    const shop = db.prepare("SELECT name, admin_email FROM shops WHERE id = ?").get(shopId) as any;

    // Notification email à l'admin (non-bloquant)
    if (shop?.admin_email) {
      const resend = getResend();
      resend.emails.send({
        from: process.env.RESEND_FROM_EMAIL ?? "noreply@hooklab.fr",
        to: shop.admin_email,
        subject: `[${shop.name}] Demande de suppression client — ${customerName}`,
        html: `
          <p>Bonjour,</p>
          <p><strong>${requestedByName}</strong> a demandé la suppression du compte client suivant :</p>
          <ul>
            <li><strong>Nom :</strong> ${customerName}</li>
            <li><strong>Email :</strong> ${customer.email}</li>
            ${reason ? `<li><strong>Motif :</strong> ${reason}</li>` : ""}
          </ul>
          <p>Connectez-vous à votre tableau de bord pour examiner et traiter cette demande.</p>
          <p style="margin-top:24px;color:#888;font-size:12px;">
            Récurrence par Hooklab — Conformité RGPD
          </p>
        `,
      }).catch(console.error);
    }

    return NextResponse.json({ success: true });
  } catch (error) {
    console.error("[POST /api/customers/[customerId]/deletion-request]", error);
    return NextResponse.json({ error: "Erreur serveur" }, { status: 500 });
  }
}
