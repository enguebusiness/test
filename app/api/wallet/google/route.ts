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

  const [{ count: visitCount }, { data: activeVoucher }] = await Promise.all([
    admin
      .from("visits")
      .select("id", { count: "exact", head: true })
      .eq("customer_id", customer.id)
      .eq("shop_id", shop.id),
    admin
      .from("vouchers")
      .select("discount_pct, reward_label")
      .eq("customer_id", customer.id)
      .eq("shop_id", shop.id)
      .is("redeemed_at", null)
      .gt("expires_at", new Date().toISOString())
      .limit(1)
      .maybeSingle(),
  ]);

  const voucherLabel = activeVoucher
    ? (activeVoucher.discount_pct > 0
        ? `-${activeVoucher.discount_pct}% de réduction`
        : activeVoucher.reward_label ?? "Cadeau offert")
    : null;

  let walletUrl: string;
  try {
    // S'assure que la LoyaltyClass existe pour cette boutique
    await upsertLoyaltyClass(shop);
    walletUrl = await generateGoogleWalletUrl(customer, shop, visitCount ?? 0, voucherLabel);
  } catch (err: unknown) {
    const message = err instanceof Error ? err.message : String(err);
    console.error("[Google Wallet] Erreur génération carte :", message);
    return NextResponse.json({ error: "Google Wallet non configuré", detail: message }, { status: 500 });
  }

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
