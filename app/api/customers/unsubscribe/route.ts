import { NextRequest, NextResponse } from "next/server";
import { getSupabaseAdminClient } from "@/lib/supabase/admin";
import { verifyOptinToken } from "@/lib/utils";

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

  const { error } = await admin
    .from("customers")
    .update({ unsubscribed_at: new Date().toISOString() })
    .eq("shop_id", payload.shopId)
    .eq("email", payload.email)
    .is("unsubscribed_at", null);

  if (error) {
    return NextResponse.json({ error: "Erreur serveur" }, { status: 500 });
  }

  return NextResponse.json({ success: true });
}
