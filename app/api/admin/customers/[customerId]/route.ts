import { NextRequest, NextResponse } from "next/server";
import { getSupabaseServerClient, getShopId } from "@/lib/supabase/server";
import { getSupabaseAdminClient } from "@/lib/supabase/admin";
import { logAdminAction, hasMassDeleteAlert } from "@/lib/audit";
import { rateLimitDeletionApprove } from "@/lib/rate-limit";
import { getResend } from "@/lib/email/resend-internal";

interface Params {
  params: Promise<{ customerId: string }>;
}

/** DELETE /api/admin/customers/[customerId] — suppression directe par l'admin */
export async function DELETE(request: NextRequest, { params }: Params) {
  try {
    const { customerId } = await params;

    const supabase = await getSupabaseServerClient();
    const { data: { user } } = await supabase.auth.getUser();
    if (!user) return NextResponse.json({ error: "Non authentifié" }, { status: 401 });
    if (user.app_metadata?.role !== "admin") {
      return NextResponse.json({ error: "Accès réservé aux admins" }, { status: 403 });
    }

    const shopId = await getShopId();
    if (!shopId) return NextResponse.json({ error: "Boutique non configurée" }, { status: 403 });

    // Rate limit partagé avec les approbations de demandes
    const rl = await rateLimitDeletionApprove(shopId);
    if (!rl.allowed) {
      return NextResponse.json(
        { error: "Trop de suppressions en peu de temps. Attendez quelques minutes." },
        { status: 429 }
      );
    }

    const admin = getSupabaseAdminClient();

    // Vérifier que le client appartient bien à cette boutique
    const { data: customer, error: fetchError } = await admin
      .from("customers")
      .select("id, email, first_name, last_name")
      .eq("id", customerId)
      .eq("shop_id", shopId)
      .single();

    if (fetchError || !customer) {
      return NextResponse.json({ error: "Client introuvable" }, { status: 404 });
    }

    // Suppression des enregistrements liés (FK sans CASCADE)
    await Promise.all([
      (admin as any).from("pos_transactions").delete().eq("customer_id", customerId),
      admin.from("visits").delete().eq("customer_id", customerId).eq("shop_id", shopId),
      admin.from("push_subscriptions").delete().eq("customer_id", customerId).eq("shop_id", shopId),
      (admin as any).from("campaign_sends").delete().eq("customer_id", customerId),
    ]);

    // Suppression du client
    const { error: deleteError } = await admin
      .from("customers")
      .delete()
      .eq("id", customerId)
      .eq("shop_id", shopId);

    if (deleteError) throw deleteError;

    const ip = request.headers.get("x-forwarded-for")?.split(",")[0].trim() ?? undefined;
    const customerName = [customer.last_name, customer.first_name].filter(Boolean).join(" ") || customer.email;

    logAdminAction({
      shopId,
      userId:       user.id,
      userRole:     "admin",
      action:       "customer.delete",
      resourceType: "customer",
      resourceId:   customerId,
      metadata:     { customer_email: customer.email, customer_name: customerName },
      ip,
    });

    // Alerte suppression en masse
    hasMassDeleteAlert(shopId).then(async (alert) => {
      if (!alert) return;
      const { data: shop } = await admin.from("shops").select("name, admin_email").eq("id", shopId).single();
      if (!shop) return;
      getResend().emails.send({
        from:    process.env.RESEND_FROM_EMAIL ?? "noreply@hooklab.eu",
        to:      shop.admin_email,
        subject: `⚠️ [${shop.name}] Alerte : suppressions multiples détectées`,
        html: `<p>Votre boutique <strong>${shop.name}</strong> a enregistré plusieurs suppressions de clients en très peu de temps.</p><p>Si vous n'êtes pas à l'origine de ces actions, connectez-vous et consultez l'audit.</p>`,
      }).catch(console.error);
    }).catch(console.error);

    return NextResponse.json({ success: true });
  } catch (err) {
    console.error("[DELETE /api/admin/customers/[customerId]]", err);
    return NextResponse.json({ error: "Erreur serveur" }, { status: 500 });
  }
}
