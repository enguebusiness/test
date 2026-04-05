import { NextRequest, NextResponse } from "next/server";
import { timingSafeEqual } from "crypto";
import { getDb, allShopIds } from "@/lib/db/client";
import { shopKey, decrypt } from "@/lib/db/crypto";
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

  const shopIds = allShopIds();
  let totalSent = 0;
  const errors: string[] = [];
  const now = Date.now();

  for (const shopId of shopIds) {
    const db  = getDb(shopId);
    const key = shopKey(shopId);

    const shop = db.prepare(
      "SELECT id, name, shop_type, active, rebooking_phone, email_header_bg_color, email_header_logo_url, email_header_banner_url FROM shops WHERE id = ? LIMIT 1"
    ).get(shopId) as any;

    if (!shop || shop.shop_type !== "grooming" || !shop.active) continue;

    const config = db.prepare(
      "SELECT consumable_enabled, consumable_delay_days, consumable_subject, consumable_message FROM automation_configs WHERE shop_id = ? LIMIT 1"
    ).get(shopId) as any;

    if (!config || !config.consumable_enabled) continue;

    const delayMs = (config.consumable_delay_days ?? 45) * 86_400_000;
    const minCompletedAt = new Date(now - delayMs - 86_400_000).toISOString();
    const maxCompletedAt = new Date(now - delayMs + 86_400_000).toISOString();

    const appointments = db.prepare(`
      SELECT id, customer_id, pet_id, recommended_product_ids
      FROM appointments
      WHERE shop_id = ?
        AND status = 'completed'
        AND consumable_email_sent_at IS NULL
        AND completed_at IS NOT NULL
        AND completed_at >= ?
        AND completed_at <= ?
    `).all(shopId, minCompletedAt, maxCompletedAt) as any[];

    for (const appt of appointments) {
      const recommendedProductIds: string[] = (() => {
        try { return JSON.parse(appt.recommended_product_ids || "[]"); } catch { return []; }
      })();
      if (recommendedProductIds.length === 0) continue;

      if (!appt.customer_id) continue;
      const rawCustomer = db.prepare(
        "SELECT id, email, first_name, opted_in, unsubscribed_at FROM customers WHERE id = ? AND shop_id = ? LIMIT 1"
      ).get(appt.customer_id, shopId) as any;

      if (!rawCustomer) continue;

      const customerEmail    = decrypt(rawCustomer.email, key);
      const customerFirstName = decrypt(rawCustomer.first_name, key);

      if (!customerEmail || !rawCustomer.opted_in || rawCustomer.unsubscribed_at) continue;

      let petName: string | null = null;
      if (appt.pet_id) {
        const rawPet = db.prepare("SELECT name FROM pets WHERE id = ? AND shop_id = ? LIMIT 1").get(appt.pet_id, shopId) as any;
        if (rawPet) petName = decrypt(rawPet.name, key);
      }

      // Résoudre les produits
      const productRows = recommendedProductIds.length > 0
        ? db.prepare(
            `SELECT id, name, photo_url FROM shop_products WHERE shop_id = ? AND id IN (${recommendedProductIds.map(() => "?").join(",")})`
          ).all(shopId, ...recommendedProductIds) as any[]
        : [];

      const recommendedProducts = productRows.map((p: any) => ({
        name: p.name,
        photoUrl: p.photo_url ?? null,
      }));

      if (recommendedProducts.length === 0) continue;

      try {
        const appUrl = process.env.NEXT_PUBLIC_APP_URL ?? "";
        const optinToken = await signOptinToken(shopId, customerEmail, process.env.OPTIN_SECRET ?? "");
        await sendConsumableReminderEmail({
          to:                  customerEmail,
          firstName:           customerFirstName ?? "",
          shopName:            shop.name,
          petName,
          recommendedProducts,
          customSubject:       config.consumable_subject ?? null,
          customMessage:       config.consumable_message ?? null,
          unsubscribeUrl:      `${appUrl}/unsubscribe?token=${optinToken}`,
          rebookingPhone:      shop.rebooking_phone ?? null,
          headerBgColor:       shop.email_header_bg_color   ?? null,
          headerLogoUrl:       shop.email_header_logo_url   ?? null,
          headerBannerUrl:     shop.email_header_banner_url ?? null,
        });

        db.prepare(
          "UPDATE appointments SET consumable_email_sent_at = ? WHERE id = ?"
        ).run(new Date().toISOString(), appt.id);

        totalSent++;
      } catch (e) {
        errors.push(`appt ${appt.id}: ${e}`);
      }
    }
  }

  return NextResponse.json({ sent: totalSent, errors: errors.length ? errors : undefined });
}
