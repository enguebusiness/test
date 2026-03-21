import { NextRequest, NextResponse } from "next/server";
import { getSupabaseServerClient, getShopId } from "@/lib/supabase/server";
import { getSupabaseAdminClient } from "@/lib/supabase/admin";
import { sendWelcomeEmail } from "@/lib/email/resend";
import { signOptinToken } from "@/lib/utils";

export async function POST(request: NextRequest) {
  try {
    const body = await request.json();
    const { firstName, lastName, email, marketingAccepted = false } = body;

    if (!email) {
      return NextResponse.json({ error: "Email requis" }, { status: 400 });
    }

    // Vérification d'authentification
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

    // Récupération de la boutique
    const { data: shop } = await admin.from("shops").select("*").eq("id", shopId).single();
    if (!shop) {
      return NextResponse.json({ error: "Boutique introuvable" }, { status: 404 });
    }

    // Création du client (ou récupération s'il existe déjà)
    const { data: customer, error } = await admin
      .from("customers")
      .upsert(
        {
          shop_id: shopId,
          email: email.toLowerCase().trim(),
          first_name: firstName?.trim() || null,
          last_name: lastName?.trim() || null,
          marketing_accepted: marketingAccepted,
        },
        { onConflict: "shop_id,email", ignoreDuplicates: false }
      )
      .select("*")
      .single();

    if (error) throw error;

    // Génération du token opt-in HMAC signé
    const optinToken = await signOptinToken(
      shopId,
      customer.email,
      process.env.OPTIN_SECRET ?? "fallback-secret"
    );

    // Envoi de l'email de bienvenue (non-bloquant)
    sendWelcomeEmail({
      to: customer.email,
      firstName: customer.first_name ?? "",
      shopName: shop.name,
      optinToken,
      appUrl: process.env.NEXT_PUBLIC_APP_URL ?? "",
    }).catch(console.error);

    return NextResponse.json({ customerId: customer.id });
  } catch (error) {
    console.error("[POST /api/customers/register]", error);
    return NextResponse.json({ error: "Erreur serveur" }, { status: 500 });
  }
}
