import { NextRequest, NextResponse } from "next/server";
import { getSupabaseAdminClient } from "@/lib/supabase/admin";
import { requireSuperRole } from "@/lib/supergestion59-guard";
import { sendShopInvitationEmail } from "@/lib/email/resend";

// GET — liste toutes les boutiques
export async function GET() {
  const { response } = await requireSuperRole();
  if (response) return response;

  const admin = getSupabaseAdminClient();
  const { data, error } = await admin
    .from("shops")
    .select("*")
    .order("created_at", { ascending: false });

  if (error) return NextResponse.json({ error: error.message }, { status: 500 });
  return NextResponse.json(data);
}

// POST — créer une nouvelle boutique + générer un lien d'inscription à usage unique
export async function POST(request: NextRequest) {
  const { response } = await requireSuperRole();
  if (response) return response;

  const { name, slug, adminEmail, shopType = "retail", setupPaid = false, planPriceCents = 8900 } = await request.json();

  if (!name || !slug) {
    return NextResponse.json({ error: "name et slug requis" }, { status: 400 });
  }

  const admin = getSupabaseAdminClient();

  // 1. Créer la boutique (sans compte auth — il sera créé via le lien d'inscription)
  const { data: shop, error: shopError } = await admin
    .from("shops")
    .insert({
      name,
      slug,
      admin_email: adminEmail ?? "",
      shop_type: shopType,
      setup_paid: setupPaid,
      plan_price_cents: planPriceCents,
      plan_start_at: new Date().toISOString(),
    })
    .select("id, slug")
    .single();

  if (shopError) {
    if (shopError.code === "23505") {
      return NextResponse.json({ error: "Ce slug existe déjà." }, { status: 409 });
    }
    return NextResponse.json({ error: shopError.message }, { status: 500 });
  }

  // 2. Générer un token d'inscription à usage unique pour la gérante
  const { data: tokenData, error: tokenError } = await admin
    .from("registration_tokens")
    .insert({
      shop_id: shop.id,
      role: "admin",
      email: adminEmail || null,
    })
    .select("token")
    .single();

  if (tokenError) {
    // Rollback boutique
    await admin.from("shops").delete().eq("id", shop.id);
    return NextResponse.json({ error: tokenError.message }, { status: 500 });
  }

  const appUrl = process.env.NEXT_PUBLIC_APP_URL ?? "";
  const registrationUrl = `${appUrl}/register?token=${tokenData.token}`;

  // Envoyer l'email d'invitation si l'email de la gérante est renseigné
  let emailSent = false;
  if (adminEmail) {
    emailSent = await sendShopInvitationEmail({
      to: adminEmail,
      shopName: name,
      registrationUrl,
    }).then(() => true).catch(() => false);
  }

  return NextResponse.json({
    shopId: shop.id,
    slug: shop.slug,
    registrationUrl,
    emailSent,
  });
}
