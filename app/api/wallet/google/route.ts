import { NextRequest, NextResponse } from "next/server";
import { getSupabaseAdminClient } from "@/lib/supabase/admin";
import { verifyOptinToken } from "@/lib/utils";
import { generateGoogleWalletUrl, upsertLoyaltyClass } from "@/lib/wallet/google";

export const runtime = "nodejs";

export async function GET(request: NextRequest) {
  const { searchParams } = new URL(request.url);
  const token = searchParams.get("token");

  if (!token) {
    return NextResponse.json({ error: "Token requis" }, { status: 400 });
  }

  const payload = await verifyOptinToken(
    token,
    process.env.OPTIN_SECRET ?? "fallback-secret"
  );

  if (!payload) {
    return NextResponse.json({ error: "Token invalide ou expiré" }, { status: 401 });
  }

  const admin = getSupabaseAdminClient();

  const [customerRes, shopRes] = await Promise.all([
    admin.from("customers").select("*").eq("shop_id", payload.shopId).eq("email", payload.email).single(),
    admin.from("shops").select("*").eq("id", payload.shopId).single(),
  ]);

  if (!customerRes.data || !shopRes.data) {
    return NextResponse.json({ error: "Données introuvables" }, { status: 404 });
  }

  const customer = customerRes.data;
  const shop = shopRes.data;

  const { count: visitCount } = await admin
    .from("visits")
    .select("id", { count: "exact", head: true })
    .eq("customer_id", customer.id)
    .eq("shop_id", shop.id);

  // S'assure que la LoyaltyClass existe pour cette boutique
  await upsertLoyaltyClass(shop);

  const walletUrl = await generateGoogleWalletUrl(customer, shop, visitCount ?? 0);

  // Met à jour l'ID de l'objet Google Wallet dans le profil client
  const objectId = `${process.env.GOOGLE_WALLET_ISSUER_ID}.${customer.id}`;
  if (!customer.google_wallet_object_id) {
    await admin
      .from("customers")
      .update({ google_wallet_object_id: objectId })
      .eq("id", customer.id);
  }

  // Redirige directement vers Google Wallet
  return NextResponse.redirect(walletUrl);
}
