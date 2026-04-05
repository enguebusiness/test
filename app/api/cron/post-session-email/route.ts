import { NextRequest, NextResponse } from "next/server";
import { timingSafeEqual } from "crypto";
import { getSupabaseAdminClient } from "@/lib/supabase/admin";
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

  const admin = getSupabaseAdminClient();
  let totalSent = 0;
  const errors: string[] = [];

  // Récupérer toutes les boutiques grooming actives avec config post-séance activée
  const { data: configs } = await admin
    .from("automation_configs")
    .select(`
      shop_id,
      post_session_delay_hours,
      post_session_subject,
      post_session_message,
      shops!inner(id, name, shop_type, active, slug, referral_enabled, referral_referrer_reward, email_header_bg_color, email_header_logo_url, email_header_banner_url, rebooking_phone)
    `)
    .eq("post_session_enabled", true)
    .eq("shops.shop_type", "grooming")
    .eq("shops.active", true);

  if (!configs?.length) return NextResponse.json({ sent: 0 });

  const now = Date.now();

  const appUrl = process.env.NEXT_PUBLIC_APP_URL ?? "https://app.hooklab.fr";

  for (const config of configs) {
    const c = config as any;
    const shop = c.shops as { id: string; name: string; slug: string; referral_enabled: boolean; referral_referrer_reward: string | null; email_header_bg_color: string | null; email_header_logo_url: string | null; email_header_banner_url: string | null; rebooking_phone: string | null };
    const delayMs = (c.post_session_delay_hours ?? 20) * 3_600_000;

    // RDV terminés il y a au moins delay_hours (fenêtre ±1h pour éviter les manqués)
    const minCompletedAt = new Date(now - delayMs - 3_600_000).toISOString();
    const maxCompletedAt = new Date(now - delayMs + 3_600_000).toISOString();

    const { data: appointments } = await (admin as any)
      .from("appointments")
      .select(`
        id,
        customer_id,
        pet_id,
        price_cents,
        session_photo_url,
        session_photo_before_url,
        recommended_product_ids,
        sold_product_ids,
        customer:customers(id, first_name, email, opted_in, unsubscribed_at),
        pet:pets(id, name, breed, coat_type)
      `)
      .eq("shop_id", c.shop_id)
      .eq("status", "completed")
      .is("post_session_email_sent_at", null)
      .not("completed_at", "is", null)
      .gte("completed_at", minCompletedAt)
      .lte("completed_at", maxCompletedAt);

    if (!appointments?.length) continue;

    for (const appt of appointments) {
      const customer = (appt as any).customer as {
        id: string; first_name: string | null; email: string;
        opted_in: boolean; unsubscribed_at: string | null;
      } | null;
      const pet = (appt as any).pet as { name: string | null; breed: string | null; coat_type: string | null } | null;

      // Ne pas envoyer si le client s'est désabonné ou n'a pas opté
      if (!customer?.email || !customer.opted_in || customer.unsubscribed_at) continue;

      // Résoudre les produits : séparer vendus vs recommandés (proposés mais non achetés)
      const allRecommendedIds: string[] = (appt as any).recommended_product_ids ?? [];
      const soldIds: string[] = (appt as any).sold_product_ids ?? [];
      const soldSet = new Set(soldIds);

      // IDs proposés-seulement = recommended - sold
      const proposedOnlyIds = allRecommendedIds.filter(id => !soldSet.has(id));

      let soldProducts: Array<{ name: string; photoUrl?: string | null }> = [];
      let recommendedProducts: Array<{ name: string; photoUrl?: string | null; description?: string | null }> = [];

      // Fetch tous les produits d'un coup
      const allIds = [...new Set([...allRecommendedIds, ...soldIds])];
      if (allIds.length > 0) {
        const { data: products } = await admin
          .from("shop_products")
          .select("id, name, photo_url, description")
          .eq("shop_id", c.shop_id)
          .in("id", allIds);

        const prodMap = new Map((products ?? []).map((p: any) => [p.id, p]));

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
        const { data: autoProducts } = await (admin as any)
          .from("shop_products")
          .select("id, name, photo_url, description, coat_types")
          .eq("shop_id", c.shop_id)
          .contains("coat_types", [pet.coat_type])
          .limit(3);

        recommendedProducts = (autoProducts ?? []).map((p: any) => ({
          name: p.name,
          photoUrl: p.photo_url ?? null,
          description: p.description ?? null,
        }));
      }

      // ── Lien de parrainage ──────────────────────────────────────────────
      let referralUrl: string | null = null;
      if (shop.referral_enabled && shop.referral_referrer_reward) {
        const db = admin as any;
        let { data: refCode } = await db
          .from("referral_codes")
          .select("code")
          .eq("shop_id", c.shop_id)
          .eq("customer_id", customer.id)
          .maybeSingle();
        if (!refCode) {
          const chars = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789";
          let code = "";
          for (let i = 0; i < 8; i++) code += chars[Math.floor(Math.random() * chars.length)];
          const { data: inserted } = await db.from("referral_codes").insert({
            shop_id: c.shop_id,
            customer_id: customer.id,
            code,
          }).select("code").single();
          refCode = inserted;
        }
        if (refCode?.code) {
          referralUrl = `${appUrl}/book/${shop.slug}?ref=${refCode.code}`;
        }
      }

      // ── Points fidélité ─────────────────────────────────────────────────
      let pointsEarned: number | null = null;
      let pointsBalance: number | null = null;
      let loyaltyRewards: Array<{ name: string; pointsCost: number }> | null = null;

      const apptPriceCents = (appt as any).price_cents as number | null;
      if (apptPriceCents && apptPriceCents > 0) {
        pointsEarned = Math.floor(apptPriceCents / 100);

        const [custRes, rewardsRes] = await Promise.all([
          (admin as any)
            .from("customers")
            .select("points_balance")
            .eq("id", (appt as any).customer_id)
            .single(),
          (admin as any)
            .from("loyalty_rewards")
            .select("name, points_cost")
            .eq("shop_id", c.shop_id)
            .eq("active", true)
            .order("points_cost", { ascending: true }),
        ]);

        pointsBalance = (custRes.data as any)?.points_balance ?? null;
        loyaltyRewards = ((rewardsRes.data ?? []) as any[]).map((r: any) => ({
          name: r.name,
          pointsCost: r.points_cost,
        }));
      }

      try {
        const optinToken = await signOptinToken(c.shop_id, customer.email, process.env.OPTIN_SECRET ?? "");
        const unsubscribeUrl = `${appUrl}/unsubscribe?token=${optinToken}`;

        // Construire le texte personnalisé pour {recommendations}
        // Croise race + pelage + description produit pour éviter le générique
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

        // Remplacer {recommendations} dans le message personnalisé si besoin
        const customMessage = c.post_session_message
          ? (c.post_session_message as string).replace(/\{recommendations\}/g, recommendationsText)
          : null;

        const rebookingUrl = `${appUrl}/book/${shop.slug}`;

        await sendPostSessionEmail({
          to:                        customer.email,
          firstName:                 customer.first_name ?? "",
          shopName:                  shop.name,
          petName:                   pet?.name ?? null,
          sessionPhotoUrl:           (appt as any).session_photo_url ?? null,
          sessionPhotoBeforeUrl:     (appt as any).session_photo_before_url ?? null,
          recommendedProducts,
          soldProducts,
          customSubject:             c.post_session_subject ?? null,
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

        // Marquer comme envoyé
        await admin
          .from("appointments")
          .update({ post_session_email_sent_at: new Date().toISOString() })
          .eq("id", appt.id);

        totalSent++;
      } catch (e) {
        errors.push(`appt ${appt.id}: ${e}`);
      }
    }
  }

  return NextResponse.json({ sent: totalSent, errors: errors.length ? errors : undefined });
}
