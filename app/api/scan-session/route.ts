import QRCode from "qrcode";
import { NextResponse } from "next/server";
import { getSupabaseServerClient, getShopId } from "@/lib/supabase/server";
import { getSupabaseAdminClient } from "@/lib/supabase/admin";

/**
 * POST /api/scan-session
 * Crée une session de scan QR tablette et retourne le QR pré-généré.
 */
export async function POST() {
  const supabase = await getSupabaseServerClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) return NextResponse.json({ error: "Non authentifié" }, { status: 401 });

  const shopId = await getShopId();
  if (!shopId) return NextResponse.json({ error: "Boutique non configurée" }, { status: 403 });

  const admin = getSupabaseAdminClient();
  const sessionToken = crypto.randomUUID();

  const { error } = await admin.from("scan_sessions").insert({
    shop_id: shopId,
    session_token: sessionToken,
  });

  if (error) {
    console.error("[POST /api/scan-session]", error);
    return NextResponse.json({ error: "Erreur serveur" }, { status: 500 });
  }

  const appUrl = process.env.NEXT_PUBLIC_APP_URL ?? "";
  const connectUrl = `${appUrl}/connect?session=${sessionToken}`;
  const qrDataUrl = await QRCode.toDataURL(connectUrl, {
    width: 280,
    margin: 2,
    color: { dark: "#1C1C1E", light: "#FFFFFF" },
  });

  return NextResponse.json({ sessionToken, qrDataUrl });
}
