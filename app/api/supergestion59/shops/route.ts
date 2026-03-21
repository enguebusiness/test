import { NextRequest, NextResponse } from "next/server";
import { getSupabaseAdminClient } from "@/lib/supabase/admin";
import { requireSuperRole } from "@/lib/supergestion59-guard";

// GET — liste toutes les boutiques
export async function GET() {
  const { user, response } = await requireSuperRole();
  if (response) return response;

  const admin = getSupabaseAdminClient();
  const { data, error } = await admin
    .from("shops")
    .select("*")
    .order("created_at", { ascending: false });

  if (error) return NextResponse.json({ error: error.message }, { status: 500 });
  return NextResponse.json(data);
}

// POST — créer une nouvelle boutique + compte admin
export async function POST(request: NextRequest) {
  const { user, response } = await requireSuperRole();
  if (response) return response;

  const { name, slug, adminEmail, setupPaid = false, planPriceCents = 8900 } = await request.json();

  if (!name || !slug || !adminEmail) {
    return NextResponse.json({ error: "name, slug et adminEmail requis" }, { status: 400 });
  }

  const admin = getSupabaseAdminClient();

  // 1. Créer la boutique
  const { data: shop, error: shopError } = await admin
    .from("shops")
    .insert({
      name,
      slug,
      admin_email: adminEmail,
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

  // 2. Créer le compte admin Supabase Auth avec les bonnes app_metadata
  const { data: authUser, error: authError } = await admin.auth.admin.createUser({
    email: adminEmail,
    email_confirm: false,
    app_metadata: {
      shop_id: shop.id,
      role: "admin",
    },
  });

  if (authError) {
    // Rollback boutique si création du compte échoue
    await admin.from("shops").delete().eq("id", shop.id);
    return NextResponse.json({ error: authError.message }, { status: 500 });
  }

  // 3. Stocker l'admin_user_id dans shops
  await admin
    .from("shops")
    .update({ admin_user_id: authUser.user.id })
    .eq("id", shop.id);

  // 4. Générer un lien d'invitation (magic link envoyé par email)
  await admin.auth.admin.generateLink({
    type: "magiclink",
    email: adminEmail,
    options: {
      redirectTo: `${process.env.NEXT_PUBLIC_APP_URL ?? ""}/admin/dashboard`,
    },
  });

  return NextResponse.json({ shopId: shop.id, slug: shop.slug });
}
