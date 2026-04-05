import { NextRequest, NextResponse } from "next/server";
import { timingSafeEqual } from "crypto";
import { getSupabaseAdminClient } from "@/lib/supabase/admin";
import { sendConsumableReminderEmail } from "@/lib/email/resend";
import { signOptinToken } from "@/lib/utils";

/**
 * GET /api/cron/consumable-reminder
 * À appeler chaque matin via Vercel Cron.
 * Pour chaque boutique grooming avec consumable_enabled :
 *   - Trouve les RDV terminés il y a ~delay_days avec des produits recommandés
 *     dont l'email de rappel consommable n'a pas encore été envoyé
 *   - Envoie le rappel avec la liste des produits
 *   - Marque consumable_email_sent_at
 */
function timingSafeCompare(a: string, b: string): boolean {
  try {
    const ba = Buffer.from(a); const bb = Buffer.from(b);
    if (ba.length !== bb.length) return false;
    return timingSafeEqual(ba, bb);
  } catch { return false; }
}

export async function GET(request: NextRequest) {
  const cronSecret = process.env.CRON_SECRET;
  const incoming = request.headers.get("x-cron-secret") ?? "";
  if (!cronSecret || !timingSafeCompare(cronSecret, incoming)) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const admin = getSupabaseAdminClient();
  let totalSent = 0;
  const errors: string[] = [];

  // Boutiques grooming actives avec rappel consommable activé
  const { data: configs } = await admin
    .from("automation_configs")
    .select(`
      shop_id,
      consumable_delay_days,
      consumable_subject,
      consumable_message,
      shops!inner(id, name, shop_type, active, rebooking_phone, email_header_bg_color, email_header_logo_url, email_header_banner_url)
    `)
    .eq("consumable_enabled", true)
    .eq("shops.shop_type", "grooming")
    .eq("shops.active", true);

  if (!configs?.length) return NextResponse.json({ sent: 0 });

  const now = Date.now();

  for (const config of configs) {
    const c = config as any;
    const shop = c.shops as { id: string; name: string; rebooking_phone: string | null; email_header_bg_color: string | null; email_header_logo_url: string | null; email_header_banner_url: string | null };
    const delayMs = (c.consumable_delay_days ?? 45) * 86_400_000;

    // Fenêtre ±1 jour autour du délai cible
    const minCompletedAt = new Date(now - delayMs - 86_400_000).toISOString();
    const maxCompletedAt = new Date(now - delayMs + 86_400_000).toISOString();

    const { data: appointments } = await (admin as any)
      .from("appointments")
      .select(`
        id,
        customer_id,
        pet_id,
        sold_product_ids,
        customer:customers(id, first_name, email, opted_in, unsubscribed_at),
        pet:pets(id, name)
      `)
      .eq("shop_id", c.shop_id)
      .eq("status", "completed")
      .is("consumable_email_sent_at", null)
      .not("completed_at", "is", null)
      .not("sold_product_ids", "eq", "{}")
      .gte("completed_at", minCompletedAt)
      .lte("completed_at", maxCompletedAt);

    if (!appointments?.length) continue;

    for (const appt of appointments) {
      const productIds: string[] = (appt as any).sold_product_ids ?? [];
      // Pas de produits vendus → skip (on ne relance que pour les achats)
      if (productIds.length === 0) continue;

      const customer = (appt as any).customer as {
        id: string; first_name: string | null; email: string;
        opted_in: boolean; unsubscribed_at: string | null;
      } | null;
      const pet = (appt as any).pet as { name: string | null } | null;

      if (!customer?.email || !customer.opted_in || customer.unsubscribed_at) continue;

      // Résoudre les noms des produits recommandés
      const { data: products } = await admin
        .from("shop_products")
        .select("id, name, photo_url")
        .eq("shop_id", c.shop_id)
        .in("id", productIds);

      const recommendedProducts = (products ?? []).map((p: any) => ({
        name: p.name,
        photoUrl: p.photo_url ?? null,
      }));

      if (recommendedProducts.length === 0) continue;

      try {
        const appUrl = process.env.NEXT_PUBLIC_APP_URL ?? "";
        const optinToken = await signOptinToken(c.shop_id, customer.email, process.env.OPTIN_SECRET ?? "");
        await sendConsumableReminderEmail({
          to:                  customer.email,
          firstName:           customer.first_name ?? "",
          shopName:            shop.name,
          petName:             pet?.name ?? null,
          recommendedProducts,
          customSubject:       c.consumable_subject ?? null,
          customMessage:       c.consumable_message ?? null,
          unsubscribeUrl:      `${appUrl}/unsubscribe?token=${optinToken}`,
          rebookingPhone:      shop.rebooking_phone ?? null,
          headerBgColor:       shop.email_header_bg_color   ?? null,
          headerLogoUrl:       shop.email_header_logo_url   ?? null,
          headerBannerUrl:     shop.email_header_banner_url ?? null,
        });

        await admin
          .from("appointments")
          .update({ consumable_email_sent_at: new Date().toISOString() })
          .eq("id", appt.id);

        totalSent++;
      } catch (e) {
        errors.push(`appt ${appt.id}: ${e}`);
      }
    }
  }

  return NextResponse.json({ sent: totalSent, errors: errors.length ? errors : undefined });
}
