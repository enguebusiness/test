import { NextRequest, NextResponse } from "next/server";
import { getSupabaseServerClient, getShopId } from "@/lib/supabase/server";
import { getSupabaseAdminClient } from "@/lib/supabase/admin";
import { sendPostSessionEmail } from "@/lib/email/resend";

/**
 * POST /api/admin/product-promo
 * Envoie un email "Promotion produit" à un segment de clientes.
 * Body: { productIds: string[], customSubject?: string, customMessage?: string, minVisits?: number }
 */
export async function POST(request: NextRequest) {
  const supabase = await getSupabaseServerClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user || user.app_metadata?.role !== "admin") {
    return NextResponse.json({ error: "Non autorisé" }, { status: 403 });
  }

  const shopId = await getShopId();
  if (!shopId) return NextResponse.json({ error: "Non autorisé" }, { status: 403 });

  const { productIds = [], customSubject, customMessage, minVisits = 1 } = await request.json() as {
    productIds?: string[];
    customSubject?: string;
    customMessage?: string;
    minVisits?: number;
  };

  if (!productIds.length) {
    return NextResponse.json({ error: "Sélectionnez au moins un produit" }, { status: 400 });
  }

  const admin = getSupabaseAdminClient();

  // Récupérer les produits sélectionnés
  const { data: products } = await (admin as any)
    .from("shop_products")
    .select("id, name, photo_url, description")
    .eq("shop_id", shopId)
    .in("id", productIds);

  if (!products?.length) {
    return NextResponse.json({ error: "Produits introuvables" }, { status: 404 });
  }

  const recommendedProducts = products.map((p: any) => ({
    name: p.name,
    photoUrl: p.photo_url ?? null,
    description: p.description ?? null,
  }));

  // Boutique info
  const { data: shop } = await admin.from("shops").select("name, email_header_bg_color, email_header_logo_url, email_header_banner_url, rebooking_phone").eq("id", shopId).single();
  const shopName = (shop as any)?.name ?? "";

  // Clientes éligibles
  const { data: customers } = await admin
    .from("customers")
    .select("id, first_name, email")
    .eq("shop_id", shopId)
    .eq("opted_in", true)
    .is("unsubscribed_at", null)
    .not("email", "is", null)
    .gte("visit_count", minVisits);

  if (!customers?.length) {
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
        rebookingPhone:      (shop as any)?.rebooking_phone          ?? null,
        headerBgColor:       (shop as any)?.email_header_bg_color   ?? null,
        headerLogoUrl:       (shop as any)?.email_header_logo_url   ?? null,
        headerBannerUrl:     (shop as any)?.email_header_banner_url ?? null,
      });
      sent++;
    } catch (e) {
      console.error("[product-promo] email error:", e);
      errors.push(customer.email!);
    }
  }

  return NextResponse.json({ sent, errors: errors.length, total: customers.length });
}
