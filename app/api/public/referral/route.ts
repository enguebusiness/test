import { NextRequest, NextResponse } from "next/server";
import { getSuperadminDb, getPlatformConfig } from "@/lib/db/superadmin";

/**
 * GET /api/public/referral?ref=SHOP_SLUG
 * Retourne le contenu de la page /rejoindre (profil + nom boutique parrain).
 * Public — aucune authentification requise.
 */
export async function GET(request: NextRequest) {
  const ref = request.nextUrl.searchParams.get("ref");

  let shopName: string | null = null;
  if (ref) {
    try {
      const db = getSuperadminDb();
      const row = db
        .prepare("SELECT name FROM shops_registry WHERE slug = ? AND active = 1 LIMIT 1")
        .get(ref) as { name: string } | undefined;
      shopName = row?.name ?? null;
    } catch { /* DB non dispo */ }
  }

  return NextResponse.json({
    photo_url:   getPlatformConfig("referral_photo_url"),
    pitch:       getPlatformConfig("referral_pitch") ?? "J'aide les boutiques indépendantes à fidéliser leurs clientes sans s'occuper des emails.",
    name:        getPlatformConfig("referral_name") ?? "Enguerrand",
    whatsapp:    getPlatformConfig("referral_whatsapp"),
    phone:       getPlatformConfig("referral_phone"),
    shop_name:   shopName,
  });
}
