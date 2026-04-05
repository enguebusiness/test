import { NextRequest, NextResponse } from "next/server";
import { timingSafeEqual, randomBytes, createHash } from "crypto";
import { getDb, allShopIds } from "@/lib/db/client";
import { shopKey, decrypt } from "@/lib/db/crypto";
import { sendPostSessionEmail } from "@/lib/email/resend";
import { signOptinToken } from "@/lib/utils";

/**
 * GET /api/cron/post-session-email
 * À appeler toutes les heures via Vercel Cron.
 * Pour chaque boutique grooming avec post_session_enabled :
 *   - Trouve les RDV terminés depuis >= delay_hours et dont l'email n'a pas encore été envoyé
 *   - Envoie le compte-rendu avec photo + produits recommandés
 *   - Marque post_session_email_sent_at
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
  const now    = Date.now();
  const appUrl = process.env.NEXT_PUBLIC_APP_URL ?? "https://app.hooklab.fr";

  for (const shopId of shopIds) {
    const db  = getDb(shopId);
    const key = shopKey(shopId);

    const shop = db.prepare(
      "SELECT id, name, slug, shop_type, active, referral_enabled, referral_referrer_reward, email_header_bg_color, email_header_logo_url, email_header_banner_url, rebooking_phone FROM shops WHERE id = ? LIMIT 1"
    ).get(shopId) as any;

    if (!shop || shop.shop_type !== "grooming" || !shop.active) continue;

    const config = db.prepare(
      "SELECT post_session_enabled, post_session_delay_hours, post_session_subject, post_session_message FROM automation_configs WHERE shop_id = ? LIMIT 1"
    ).get(shopId) as any;

    if (!config || !config.post_session_enabled) continue;

    const delayMs = (config.post_session_delay_hours ?? 20) * 3_600_000;
    const minCompletedAt = new Date(now - delayMs - 3_600_000).toISOString();
    const maxCompletedAt = new Date(now - delayMs + 3_600_000).toISOString();

    const appointments = db.prepare(`
      SELECT id, customer_id, pet_id, price_cents, session_photo_url, session_photo_before_url,
             recommended_product_ids, sold_product_ids
      FROM appointments
      WHERE shop_id = ?
        AND status = 'completed'
        AND post_session_email_sent_at IS NULL
        AND completed_at IS NOT NULL
        AND completed_at >= ?
        AND completed_at <= ?
    `).all(shopId, minCompletedAt, maxCompletedAt) as any[];

    for (const appt of appointments) {
      if (!appt.customer_id) continue;

      const rawCustomer = db.prepare(
        "SELECT id, email, first_name, opted_in, unsubscribed_at FROM customers WHERE id = ? AND shop_id = ? LIMIT 1"
      ).get(appt.customer_id, shopId) as any;

      if (!rawCustomer) continue;

      const customerEmail     = decrypt(rawCustomer.email, key);
      const customerFirstName = decrypt(rawCustomer.first_name, key);

      if (!customerEmail || !rawCustomer.opted_in || rawCustomer.unsubscribed_at) continue;

      let pet: { name: string | null; breed: string | null; coat_type: string | null } | null = null;
      if (appt.pet_id) {
        const rawPet = db.prepare(
          "SELECT name, breed, coat_type FROM pets WHERE id = ? AND shop_id = ? LIMIT 1"
        ).get(appt.pet_id, shopId) as any;
        if (rawPet) {
          pet = { name: decrypt(rawPet.name, key), breed: rawPet.breed, coat_type: rawPet.coat_type };
        }
      }

      const allRecommendedIds: string[] = (() => {
        try { return JSON.parse(appt.recommended_product_ids || "[]"); } catch { return []; }
      })();
      const soldIds: string[] = (() => {
        try { return JSON.parse(appt.sold_product_ids || "[]"); } catch { return []; }
      })();
      const soldSet        = new Set(soldIds);
      const proposedOnlyIds = allRecommendedIds.filter(id => !soldSet.has(id));

      let soldProducts: Array<{ name: string; photoUrl?: string | null }> = [];
      let recommendedProducts: Array<{ name: string; photoUrl?: string | null; description?: string | null }> = [];

      const allIds = [...new Set([...allRecommendedIds, ...soldIds])];
      if (allIds.length > 0) {
        const productRows = db.prepare(
          `SELECT id, name, photo_url, description FROM shop_products WHERE shop_id = ? AND id IN (${allIds.map(() => "?").join(",")})`
        ).all(shopId, ...allIds) as any[];

        const prodMap = new Map(productRows.map((p: any) => [p.id, p]));

        soldProducts = soldIds
          .map(id => prodMap.get(id))
          .filter(Boolean)
          .map((p: any) => ({ name: p.name, photoUrl: p.photo_url ?? null }));

        recommendedProducts = proposedOnlyIds
          .map(id => prodMap.get(id))
          .filter(Boolean)
          .map((p: any) => ({ name: p.name, photoUrl: p.photo_url ?? null, description: p.description ?? null }));
      } else if (pet?.coat_type) {
        // Auto-suggestion : produits compatibles avec le pelage du chien
        const autoProducts = db.prepare(
          "SELECT id, name, photo_url, description, coat_types FROM shop_products WHERE shop_id = ? AND active = 1 LIMIT 3"
        ).all(shopId) as any[];

        recommendedProducts = autoProducts
          .filter((p: any) => {
            try {
              const coatTypes: string[] = JSON.parse(p.coat_types || "[]");
              return coatTypes.includes(pet!.coat_type!);
            } catch { return false; }
          })
          .map((p: any) => ({
            name: p.name,
            photoUrl: p.photo_url ?? null,
            description: p.description ?? null,
          }));
      }

      // ── Lien de parrainage ────────────────────────────────────────────────────
      let referralUrl: string | null = null;
      if (shop.referral_enabled && shop.referral_referrer_reward) {
        let refCode = db.prepare(
          "SELECT code FROM referral_codes WHERE shop_id = ? AND customer_id = ? LIMIT 1"
        ).get(shopId, rawCustomer.id) as any;

        if (!refCode) {
          const chars = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789";
          let code = "";
          for (let i = 0; i < 8; i++) code += chars[Math.floor(Math.random() * chars.length)];
          const id = createHash("md5").update(randomBytes(16)).digest("hex");
          db.prepare(
            "INSERT INTO referral_codes (id, shop_id, customer_id, code) VALUES (?, ?, ?, ?)"
          ).run(id, shopId, rawCustomer.id, code);
          refCode = { code };
        }

        if (refCode?.code) {
          referralUrl = `${appUrl}/book/${shop.slug}?ref=${refCode.code}`;
        }
      }

      // ── Points fidélité ───────────────────────────────────────────────────────
      let pointsEarned: number | null = null;
      let pointsBalance: number | null = null;
      let loyaltyRewards: Array<{ name: string; pointsCost: number }> | null = null;

      const apptPriceCents = appt.price_cents as number | null;
      if (apptPriceCents && apptPriceCents > 0) {
        pointsEarned = Math.floor(apptPriceCents / 100);

        const custRow = db.prepare(
          "SELECT points_balance FROM customers WHERE id = ? AND shop_id = ? LIMIT 1"
        ).get(rawCustomer.id, shopId) as any;
        pointsBalance = custRow?.points_balance ?? null;

        const rewardRows = db.prepare(
          "SELECT name, points_cost FROM loyalty_rewards WHERE shop_id = ? AND active = 1 ORDER BY points_cost ASC"
        ).all(shopId) as any[];
        loyaltyRewards = rewardRows.map((r: any) => ({ name: r.name, pointsCost: r.points_cost }));
      }

      try {
        const optinToken = await signOptinToken(shopId, customerEmail, process.env.OPTIN_SECRET ?? "");
        const unsubscribeUrl = `${appUrl}/unsubscribe?token=${optinToken}`;

        let recommendationsText = "";
        if (recommendedProducts.length > 0) {
          const petContext = [
            pet?.breed ? `pour les ${pet.breed}` : null,
            pet?.coat_type ? `(pelage ${pet.coat_type})` : null,
          ].filter(Boolean).join(" ");

          recommendationsText = recommendedProducts.map(p => {
            const parts = [p.name];
            if (p.description) parts.push(p.description);
            return parts.join(" — ");
          }).join("\n• ");
          recommendationsText = (petContext ? `Produits recommandés ${petContext} :\n• ` : "Produits recommandés :\n• ") + recommendationsText;
        }

        const customMessage = config.post_session_message
          ? (config.post_session_message as string).replace(/\{recommendations\}/g, recommendationsText)
          : null;

        const rebookingUrl = `${appUrl}/book/${shop.slug}`;

        await sendPostSessionEmail({
          to:                        customerEmail,
          firstName:                 customerFirstName ?? "",
          shopName:                  shop.name,
          petName:                   pet?.name ?? null,
          sessionPhotoUrl:           appt.session_photo_url ?? null,
          sessionPhotoBeforeUrl:     appt.session_photo_before_url ?? null,
          recommendedProducts,
          soldProducts,
          customSubject:             config.post_session_subject ?? null,
          customMessage,
          referralUrl,
          referralRewardDescription: shop.referral_referrer_reward ?? null,
          unsubscribeUrl,
          pointsEarned,
          pointsBalance,
          loyaltyRewards,
          rebookingUrl,
          rebookingPhone:   shop.rebooking_phone         ?? null,
          headerBgColor:    shop.email_header_bg_color   ?? null,
          headerLogoUrl:    shop.email_header_logo_url   ?? null,
          headerBannerUrl:  shop.email_header_banner_url ?? null,
        });

        db.prepare(
          "UPDATE appointments SET post_session_email_sent_at = ? WHERE id = ?"
        ).run(new Date().toISOString(), appt.id);

        totalSent++;
      } catch (e) {
        errors.push(`appt ${appt.id}: ${e}`);
      }
    }
  }

  return NextResponse.json({ sent: totalSent, errors: errors.length ? errors : undefined });
}
