import { NextRequest, NextResponse } from "next/server";
import { getSupabaseServerClient, getShopId } from "@/lib/supabase/server";
import { getSupabaseAdminClient } from "@/lib/supabase/admin";
import { getResend } from "@/lib/email/resend-internal";
import { formatCustomerName } from "@/lib/utils";

interface Params {
  params: Promise<{ customerId: string }>;
}

export async function POST(request: NextRequest, { params }: Params) {
  try {
    const { customerId } = await params;
    const body = await request.json();
    const { reason } = body;

    const supabase = await getSupabaseServerClient();
    const { data: { user } } = await supabase.auth.getUser();
    if (!user) {
      return NextResponse.json({ error: "Non authentifié" }, { status: 401 });
    }

    const shopId = await getShopId();
    if (!shopId) {
      return NextResponse.json({ error: "Boutique non configurée" }, { status: 403 });
    }

    const admin = getSupabaseAdminClient();

    // Vérifier que le client appartient bien à cette boutique
    const { data: customer, error: customerError } = await admin
      .from("customers")
      .select("id, email, first_name, last_name")
      .eq("id", customerId)
      .eq("shop_id", shopId)
      .single();

    if (customerError || !customer) {
      return NextResponse.json({ error: "Client introuvable" }, { status: 404 });
    }

    // Vérifier qu'il n'existe pas déjà une demande en attente pour ce client
    const { data: existing } = await admin
      .from("deletion_requests")
      .select("id")
      .eq("customer_id", customerId)
      .eq("shop_id", shopId)
      .eq("status", "pending")
      .maybeSingle();

    if (existing) {
      return NextResponse.json({ error: "Une demande est déjà en attente pour ce client." }, { status: 409 });
    }

    // Récupérer le nom du vendeur depuis les sellers
    const { data: seller } = await admin
      .from("sellers")
      .select("name")
      .eq("id", user.id)
      .eq("shop_id", shopId)
      .maybeSingle();

    const requestedByName = seller?.name ?? user.email ?? "Vendeur inconnu";
    const customerName = formatCustomerName(customer);

    // Insérer la demande
    const { error: insertError } = await admin
      .from("deletion_requests")
      .insert({
        shop_id: shopId,
        customer_id: customerId,
        customer_email: customer.email,
        customer_name: customerName,
        requested_by: user.id,
        requested_by_name: requestedByName,
        reason: reason ?? null,
      });

    if (insertError) throw insertError;

    // Récupérer l'email admin pour la notification
    const { data: shop } = await admin
      .from("shops")
      .select("name, admin_email")
      .eq("id", shopId)
      .single();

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
