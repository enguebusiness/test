import { NextRequest, NextResponse } from "next/server";
import { getSupabaseServerClient, getShopId } from "@/lib/supabase/server";
import { getSupabaseAdminClient } from "@/lib/supabase/admin";

/**
 * PATCH /api/admin/shop-settings
 * Mise à jour des paramètres configurables de la boutique.
 * Champs acceptés : visitTags, rewardThreshold, rewardDiscountPct
 */
export async function PATCH(request: NextRequest) {
  try {
    const supabase = await getSupabaseServerClient();
    const { data: { user } } = await supabase.auth.getUser();

    if (!user || user.app_metadata?.role !== "admin") {
      return NextResponse.json({ error: "Accès réservé à l'admin" }, { status: 403 });
    }

    const shopId = await getShopId();
    if (!shopId) return NextResponse.json({ error: "Boutique non configurée" }, { status: 403 });

    const body = await request.json();
    const { visitTags, rewardThreshold, rewardDiscountPct, rewardType, rewardLabel, rewardAmountEuros, rewardMinPurchaseEuros, endowedProgressBonus, referralEnabled, referralReferrerReward, referralRefereeReward, emailHeaderBgColor, emailHeaderLogoUrl, emailHeaderBannerUrl, walletPrimaryColor, walletLogoUrl, walletStripUrl, rebookingPhone, channelAutoEnabled, channelFallbackHours, frequencyCap7d, frequencyCap30d, stopOnPurchaseDays } = body as {
      visitTags?: string[];
      rewardThreshold?: number;
      rewardDiscountPct?: number;
      rewardType?: "voucher_pct" | "gift" | "voucher_fixed";
      rewardLabel?: string | null;
      rewardAmountEuros?: number | null;
      rewardMinPurchaseEuros?: number | null;
      endowedProgressBonus?: number;
      referralEnabled?: boolean;
      referralReferrerReward?: string;
      referralRefereeReward?: string;
      emailHeaderBgColor?: string | null;
      emailHeaderLogoUrl?: string | null;
      emailHeaderBannerUrl?: string | null;
      walletPrimaryColor?: string | null;
      walletLogoUrl?: string | null;
      walletStripUrl?: string | null;
      rebookingPhone?: string | null;
      channelAutoEnabled?: boolean;
      channelFallbackHours?: number;
      frequencyCap7d?: number;
      frequencyCap30d?: number;
      stopOnPurchaseDays?: number;
    };

    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    const updates: Record<string, any> = {};

    if (Array.isArray(visitTags)) {
      // Dédupliquer et nettoyer les tags
      const cleaned = [...new Set(visitTags.map((t) => t.trim()).filter(Boolean))];
      if (cleaned.length === 0) {
        return NextResponse.json({ error: "Au moins un tag est requis" }, { status: 400 });
      }
      updates.visit_tags = cleaned;
    }

    if (rewardThreshold !== undefined) {
      const n = Number(rewardThreshold);
      if (!Number.isInteger(n) || n < 2 || n > 100) {
        return NextResponse.json({ error: "Seuil entre 2 et 100" }, { status: 400 });
      }
      updates.visit_reward_threshold = n;
    }

    if (rewardDiscountPct !== undefined) {
      const n = Number(rewardDiscountPct);
      if (!Number.isInteger(n) || n < 5 || n > 80) {
        return NextResponse.json({ error: "Remise entre 5% et 80%" }, { status: 400 });
      }
      updates.visit_reward_discount_pct = n;
    }

    if (rewardType !== undefined) {
      if (!["voucher_pct", "gift", "voucher_fixed"].includes(rewardType)) {
        return NextResponse.json({ error: "Type invalide" }, { status: 400 });
      }
      updates.reward_type = rewardType;
      if (rewardType === "gift" || rewardType === "voucher_fixed") {
        updates.visit_reward_discount_pct = 0;
      }
    }

    if (rewardLabel !== undefined) {
      updates.reward_label = rewardLabel ? rewardLabel.trim().slice(0, 200) : null;
    }

    if (rewardAmountEuros !== undefined) {
      updates.reward_amount_euros = rewardAmountEuros ?? null;
    }

    if (rewardMinPurchaseEuros !== undefined) {
      updates.reward_min_purchase_euros = rewardMinPurchaseEuros ?? null;
    }

    if (endowedProgressBonus !== undefined) {
      const n = Number(endowedProgressBonus);
      if (!Number.isInteger(n) || n < 0 || n > 5) {
        return NextResponse.json({ error: "Bonus entre 0 et 5" }, { status: 400 });
      }
      updates.endowed_progress_bonus = n;
    }

    if (referralEnabled !== undefined) updates.referral_enabled = referralEnabled;
    if (referralReferrerReward !== undefined) updates.referral_referrer_reward = referralReferrerReward?.trim() || null;
    if (referralRefereeReward  !== undefined) updates.referral_referee_reward  = referralRefereeReward?.trim()  || null;
    if (emailHeaderBgColor   !== undefined) updates.email_header_bg_color   = emailHeaderBgColor?.trim()   || null;
    if (emailHeaderLogoUrl   !== undefined) updates.email_header_logo_url   = emailHeaderLogoUrl?.trim()   || null;
    if (emailHeaderBannerUrl !== undefined) updates.email_header_banner_url = emailHeaderBannerUrl?.trim() || null;
    if (walletPrimaryColor   !== undefined) updates.wallet_primary_color    = walletPrimaryColor?.trim()   || null;
    if (walletLogoUrl        !== undefined) updates.wallet_logo_url         = walletLogoUrl?.trim()        || null;
    if (walletStripUrl       !== undefined) updates.wallet_strip_url        = walletStripUrl?.trim()       || null;
    if (rebookingPhone      !== undefined) updates.rebooking_phone        = rebookingPhone?.trim()      || null;
    if (channelAutoEnabled  !== undefined) updates.channel_auto_enabled   = channelAutoEnabled;
    if (channelFallbackHours !== undefined) updates.channel_fallback_hours = channelFallbackHours;
    if (frequencyCap7d      !== undefined) updates.frequency_cap_7d       = frequencyCap7d;
    if (frequencyCap30d     !== undefined) updates.frequency_cap_30d      = frequencyCap30d;
    if (stopOnPurchaseDays  !== undefined) updates.stop_on_purchase_days  = stopOnPurchaseDays;

    if (Object.keys(updates).length === 0) {
      return NextResponse.json({ error: "Aucun champ à mettre à jour" }, { status: 400 });
    }

    const admin = getSupabaseAdminClient();
    const { error } = await admin.from("shops").update(updates).eq("id", shopId);

    if (error) {
      return NextResponse.json({ error: "Erreur mise à jour" }, { status: 500 });
    }

    return NextResponse.json({ success: true });
  } catch (err) {
    console.error("[PATCH /api/admin/shop-settings]", err);
    return NextResponse.json({ error: "Erreur serveur" }, { status: 500 });
  }
}
