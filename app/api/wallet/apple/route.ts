import { NextRequest, NextResponse } from "next/server";
import { getSupabaseAdminClient } from "@/lib/supabase/admin";
import { verifyOptinToken } from "@/lib/utils";
import { generateApplePass } from "@/lib/wallet/apple";

// Doit tourner en Node.js (passkit-generator n'est pas compatible Edge)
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

  // Récupération client + shop
  const [customerRes, shopRes] = await Promise.all([
    admin.from("customers").select("*").eq("shop_id", payload.shopId).eq("email", payload.email).single(),
    admin.from("shops").select("*").eq("id", payload.shopId).single(),
  ]);

  if (!customerRes.data || !shopRes.data) {
    return NextResponse.json({ error: "Données introuvables" }, { status: 404 });
  }

  const customer = customerRes.data;
  const shop = shopRes.data;

  // Comptage des visites
  const { count: visitCount } = await admin
    .from("visits")
    .select("id", { count: "exact", head: true })
    .eq("customer_id", customer.id)
    .eq("shop_id", shop.id);

  // Vérifie s'il y a un bon actif
  const { data: activeVoucher } = await admin
    .from("vouchers")
    .select("id")
    .eq("customer_id", customer.id)
    .is("redeemed_at", null)
    .gte("expires_at", new Date().toISOString())
    .limit(1)
    .maybeSingle();

  const passBuffer = await generateApplePass(
    customer,
    shop,
    visitCount ?? 0,
    !!activeVoucher
  );

  return new NextResponse(passBuffer as BodyInit, {
    status: 200,
    headers: {
      "Content-Type": "application/vnd.apple.pkpass",
      "Content-Disposition": `attachment; filename="${shop.slug}-fidelite.pkpass"`,
      "Cache-Control": "no-store",
    },
  });
}
