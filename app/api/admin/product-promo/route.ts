import { NextRequest, NextResponse } from "next/server";
import { requireAdmin } from "@/lib/auth-guards";
import { getDb } from "@/lib/db/client";
import { shopKey, decryptRow } from "@/lib/db/crypto";
import { sendPostSessionEmail } from "@/lib/email/resend";

/**
 * POST /api/admin/product-promo
 * Envoie un email "Promotion produit" à un segment de clientes.
 * Body: { productIds: string[], customSubject?: string, customMessage?: string, minVisits?: number }
 */
export async function POST(request: NextRequest) {
  const { error: authError, ctx } = await requireAdmin();
  if (authError) return authError;
  const { shopId } = ctx!;

  const { productIds = [], customSubject, customMessage, minVisits = 1 } = await request.json() as {
    productIds?: string[];
    customSubject?: string;
    customMessage?: string;
    minVisits?: number;
  };

  if (!productIds.length) {
    return NextResponse.json({ error: "Sélectionnez au moins un produit" }, { status: 400 });
  }

  const db = getDb(shopId);
  const key = shopKey(shopId);

  // Récupérer les produits sélectionnés
  const placeholders = productIds.map(() => "?").join(",");
  const products = db
    .prepare(
      `SELECT id, name, photo_url, description FROM shop_products WHERE shop_id = ? AND id IN (${placeholders})`
    )
    .all(shopId, ...productIds) as any[];

  if (!products.length) {
    return NextResponse.json({ error: "Produits introuvables" }, { status: 404 });
  }

  const recommendedProducts = products.map((p: any) => ({
    name: p.name,
    photoUrl: p.photo_url ?? null,
    description: p.description ?? null,
  }));

  // Boutique info
  const shop = db
    .prepare(
      "SELECT name, email_header_bg_color, email_header_logo_url, email_header_banner_url, rebooking_phone FROM shops WHERE id = ?"
    )
    .get(shopId) as any;
  const shopName = shop?.name ?? "";

  // Clientes éligibles
  const rawCustomers = db
    .prepare(
      `SELECT id, first_name, email FROM customers
       WHERE shop_id = ? AND opted_in = 1 AND unsubscribed_at IS NULL
       AND email IS NOT NULL AND visit_count >= ?`
    )
    .all(shopId, minVisits) as any[];

  const customers = rawCustomers.map((c) => decryptRow(c, key, ["first_name", "email"]));

  if (!customers.length) {
    return NextResponse.json({ sent: 0, message: "Aucune cliente éligible" });
  }

  let sent = 0;
  const errors: string[] = [];

  for (const customer of customers) {
    try {
      await sendPostSessionEmail({
        to:                  customer.email!,
        firstName:           customer.first_name ?? "",
        shopName,
        petName:             null,
        sessionPhotoUrl:     null,
        recommendedProducts,
        customSubject:       customSubject?.trim() || null,
        customMessage:       customMessage?.trim() || null,
        rebookingPhone:      shop?.rebooking_phone          ?? null,
        headerBgColor:       shop?.email_header_bg_color   ?? null,
        headerLogoUrl:       shop?.email_header_logo_url   ?? null,
        headerBannerUrl:     shop?.email_header_banner_url ?? null,
      });
      sent++;
    } catch (e) {
      console.error("[product-promo] email error:", e);
      errors.push(customer.email!);
    }
  }

  return NextResponse.json({ sent, errors: errors.length, total: customers.length });
}
