import { NextRequest, NextResponse } from "next/server";
import { getSupabaseAdminClient } from "@/lib/supabase/admin";

/**
 * GET /api/register?token=xxx
 * Valide le token et retourne les infos nécessaires au formulaire.
 * Public — pas d'auth requise.
 */
export async function GET(request: NextRequest) {
  const token = request.nextUrl.searchParams.get("token");
  if (!token) return NextResponse.json({ error: "Token manquant" }, { status: 400 });

  const admin = getSupabaseAdminClient();
  const { data, error } = await admin
    .from("registration_tokens")
    .select("role, email, expires_at, used_at, shop_id, shops(name)")
    .eq("token", token)
    .single();

  if (error || !data) return NextResponse.json({ error: "Lien invalide ou expiré" }, { status: 404 });
  if (data.used_at) return NextResponse.json({ error: "Ce lien a déjà été utilisé" }, { status: 410 });
  if (new Date(data.expires_at) < new Date()) return NextResponse.json({ error: "Ce lien a expiré" }, { status: 410 });

  const shopName = (data.shops as { name: string } | null)?.name ?? "";

  return NextResponse.json({
    role: data.role,
    email: data.email ?? null,
    shopName,
    shopId: data.shop_id,
  });
}

/**
 * POST /api/register
 * Crée le compte (admin ou seller) et invalide le token.
 * Public — pas d'auth requise.
 */
export async function POST(request: NextRequest) {
  const { token, email, password } = await request.json();

  if (!token || !email || !password) {
    return NextResponse.json({ error: "token, email et password requis" }, { status: 400 });
  }

  if (password.length < 8) {
    return NextResponse.json({ error: "Mot de passe trop court (8 caractères minimum)" }, { status: 400 });
  }

  const admin = getSupabaseAdminClient();

  // 1. Valider le token
  const { data: tokenData, error: tokenError } = await admin
    .from("registration_tokens")
    .select("id, role, shop_id, used_at, expires_at")
    .eq("token", token)
    .single();

  if (tokenError || !tokenData) {
    return NextResponse.json({ error: "Lien invalide" }, { status: 404 });
  }
  if (tokenData.used_at) {
    return NextResponse.json({ error: "Ce lien a déjà été utilisé" }, { status: 410 });
  }
  if (new Date(tokenData.expires_at) < new Date()) {
    return NextResponse.json({ error: "Ce lien a expiré" }, { status: 410 });
  }

  const { role, shop_id: shopId } = tokenData;

  // 2. Créer le compte Supabase
  const { data: authData, error: authError } = await admin.auth.admin.createUser({
    email: email.trim().toLowerCase(),
    password,
    email_confirm: true,
    app_metadata: {
      shop_id: shopId,
      role,
    },
  });

  if (authError) {
    if (authError.message.includes("already registered") || authError.status === 422) {
      return NextResponse.json({ error: "Cette adresse email est déjà utilisée" }, { status: 409 });
    }
    return NextResponse.json({ error: authError.message }, { status: 500 });
  }

  // 3. Si admin : mettre à jour admin_email et admin_user_id dans shops
  if (role === "admin") {
    await admin
      .from("shops")
      .update({
        admin_email: email.trim().toLowerCase(),
        admin_user_id: authData.user.id,
      })
      .eq("id", shopId);
  }

  // 4. Marquer le token comme utilisé
  await admin
    .from("registration_tokens")
    .update({ used_at: new Date().toISOString() })
    .eq("id", tokenData.id);

  return NextResponse.json({ success: true, role });
}
