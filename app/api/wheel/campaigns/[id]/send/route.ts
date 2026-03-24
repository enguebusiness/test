import { NextRequest, NextResponse } from "next/server";
import { getSupabaseServerClient, getShopId } from "@/lib/supabase/server";
import { getSupabaseAdminClient } from "@/lib/supabase/admin";
import { Resend } from "resend";
import { render } from "@react-email/render";
import { WheelInviteEmail } from "@/emails/WheelInviteEmail";

async function requireAdmin() {
  const supabase = await getSupabaseServerClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user || user.app_metadata?.role !== "admin") return null;
  const shopId = await getShopId();
  return shopId ? { shopId } : null;
}

/**
 * POST /api/wheel/campaigns/[id]/send
 * 1. Crée un wheel_spin par cliente (token unique)
 * 2. Envoie un email personnalisé avec le lien de roue
 * 3. Marque la campagne comme envoyée
 */
export async function POST(request: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const ctx = await requireAdmin();
  if (!ctx) return NextResponse.json({ error: "Non autorisé" }, { status: 403 });

  const { id } = await params;
  const admin = getSupabaseAdminClient();

  // Récupérer la campagne
  const { data: campaign } = await admin
    .from("wheel_campaigns")
    .select("*")
    .eq("id", id)
    .eq("shop_id", ctx.shopId)
    .eq("status", "draft")
    .single();

  if (!campaign) return NextResponse.json({ error: "Campagne introuvable ou déjà envoyée" }, { status: 404 });

  const prizes = campaign.prizes as Array<{ label: string; description?: string; weight: number; color: string }>;
  if (!prizes || prizes.length === 0) {
    return NextResponse.json({ error: "Configurez au moins un lot avant d'envoyer" }, { status: 400 });
  }

  // Récupérer la boutique
  const { data: shop } = await admin.from("shops").select("name").eq("id", ctx.shopId).single();

  // Récupérer les clientes optées et non désabonnées
  const { data: customers } = await admin
    .from("customers")
    .select("id, email, first_name")
    .eq("shop_id", ctx.shopId)
    .eq("opted_in", true)
    .is("unsubscribed_at", null);

  if (!customers || customers.length === 0) {
    return NextResponse.json({ error: "Aucune cliente dans la base" }, { status: 400 });
  }

  // Créer les spin records (un par cliente)
  const spinsToInsert = customers.map((c: any) => ({
    campaign_id: id,
    customer_id: c.id,
    shop_id: ctx.shopId,
  }));

  const { data: spins, error: spinError } = await admin
    .from("wheel_spins")
    .insert(spinsToInsert)
    .select("id, customer_id, token");

  if (spinError || !spins) {
    return NextResponse.json({ error: "Erreur lors de la création des tours" }, { status: 500 });
  }

  // Mapper token par customer_id
  const tokenByCustomer: Record<string, string> = {};
  for (const s of spins as any[]) {
    tokenByCustomer[s.customer_id] = s.token;
  }

  // Envoyer les emails en batch
  const resend = new Resend(process.env.RESEND_API_KEY ?? "");
  const from = process.env.RESEND_FROM_EMAIL ?? "noreply@hooklab.fr";
  const appUrl = process.env.NEXT_PUBLIC_APP_URL ?? "";
  const shopName = shop?.name ?? "";

  const emailResults = await Promise.allSettled(
    customers.map(async (c: any) => {
      const token = tokenByCustomer[c.id];
      if (!token) return;
      const spinUrl = `${appUrl}/wheel/${token}`;
      const html = await render(
        WheelInviteEmail({ firstName: c.first_name ?? "", shopName, spinUrl })
      );
      return resend.emails.send({
        from,
        to: c.email,
        subject: `🎡 ${shopName} vous offre un tour de roue !`,
        html,
      });
    })
  );

  const sentCount = emailResults.filter((r) => r.status === "fulfilled").length;

  // Marquer la campagne comme envoyée
  await admin
    .from("wheel_campaigns")
    .update({ status: "sent", sent_count: sentCount })
    .eq("id", id);

  return NextResponse.json({ success: true, sentCount });
}
