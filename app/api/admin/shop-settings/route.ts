import { NextRequest, NextResponse } from "next/server";
import { requireAdmin } from "@/lib/auth-guards";
import { getDb } from "@/lib/db/client";

/**
 * PATCH /api/admin/shop-settings
 * Mise à jour des paramètres configurables de la boutique.
 */
export async function PATCH(request: NextRequest) {
  try {
    const { error: authError, ctx } = await requireAdmin();
    if (authError) return authError;
    const { shopId } = ctx!;

    const body = await request.json();
    const {
      visitTags,
      rewardThreshold,
      rewardDiscountPct,
      rewardType,
      rewardLabel,
      rewardAmountEuros,
      rewardMinPurchaseEuros,
      endowedProgressBonus,
      referralEnabled,
      referralReferrerReward,
      referralRefereeReward,
      emailHeaderBgColor,
      emailHeaderLogoUrl,
      emailHeaderBannerUrl,
      walletPrimaryColor,
      walletLogoUrl,
      walletStripUrl,
      rebookingPhone,
      channelAutoEnabled,
      channelFallbackHours,
      frequencyCap7d,
      frequencyCap30d,
      campaignIntervalDays,
      stopOnPurchaseDays,
      storeAddress,
      storePhone,
      storeHours,
      storeMapUrl,
      pointsExpiryDays,
      pointsExpiryMode,
      welcomePageBgColor,
      welcomePageBannerUrl,
      welcomePageAccentColor,
      welcomePageLogoUrl,
      birthdayReward,
    } = body as {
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
      campaignIntervalDays?: number;
      stopOnPurchaseDays?: number;
      storeAddress?: string | null;
      storePhone?: string | null;
      storeHours?: string | null;
      storeMapUrl?: string | null;
      pointsExpiryDays?: number | null;
      pointsExpiryMode?: "inactivity" | "fixed_january" | null;
      welcomePageBgColor?: string | null;
      welcomePageBannerUrl?: string | null;
      welcomePageAccentColor?: string | null;
      welcomePageLogoUrl?: string | null;
      birthdayReward?: string | null;
    };

    const db = getDb(shopId);

    // Load current JSON blobs once to allow safe patching
    const shopRow = db.prepare("SELECT theme, sms_settings FROM shops WHERE id = ? LIMIT 1").get(shopId) as {
      theme: string | null;
      sms_settings: string | null;
    } | undefined;

    let theme: Record<string, unknown> = {};
    let sms:   Record<string, unknown> = {};
    try { if (shopRow?.theme)        theme = JSON.parse(shopRow.theme); }        catch { /* ignore */ }
    try { if (shopRow?.sms_settings) sms   = JSON.parse(shopRow.sms_settings); } catch { /* ignore */ }

    let themeModified = false;
    let smsModified   = false;

    const setCols: string[] = [];
    const params: unknown[] = [];

    function set(col: string, value: unknown) {
      setCols.push(`${col} = ?`);
      params.push(value);
    }

    // ── visitTags → flat column (read by dashboard + caisse pages) ──
    if (Array.isArray(visitTags)) {
      const cleaned = [...new Set(visitTags.map((t) => t.trim()).filter(Boolean))];
      if (cleaned.length === 0) {
        return NextResponse.json({ error: "Au moins un tag est requis" }, { status: 400 });
      }
      set("visit_tags", JSON.stringify(cleaned));
    }

    // ── rewardThreshold → flat column ──
    if (rewardThreshold !== undefined) {
      const n = Number(rewardThreshold);
      if (!Number.isInteger(n) || n < 2 || n > 100) {
        return NextResponse.json({ error: "Seuil entre 2 et 100" }, { status: 400 });
      }
      set("visit_reward_threshold", n);
    }

    // ── rewardType + related reward fields → stored in theme ──
    if (rewardType !== undefined) {
      if (!["voucher_pct", "gift", "voucher_fixed"].includes(rewardType)) {
        return NextResponse.json({ error: "Type invalide" }, { status: 400 });
      }
      theme.reward_type = rewardType;
      themeModified = true;
    }

    if (rewardDiscountPct !== undefined) {
      const n = Number(rewardDiscountPct);
      if (!Number.isInteger(n) || n < 5 || n > 80) {
        return NextResponse.json({ error: "Remise entre 5% et 80%" }, { status: 400 });
      }
      theme.reward_discount_pct = n;
      themeModified = true;
    }

    if (rewardLabel !== undefined) {
      theme.reward_label = rewardLabel ? rewardLabel.trim().slice(0, 200) : null;
      themeModified = true;
    }

    if (rewardAmountEuros !== undefined) {
      theme.reward_amount_euros = rewardAmountEuros ?? null;
      themeModified = true;
    }

    if (rewardMinPurchaseEuros !== undefined) {
      theme.reward_min_purchase_euros = rewardMinPurchaseEuros ?? null;
      themeModified = true;
    }

    // ── endowedProgressBonus → flat column ──
    if (endowedProgressBonus !== undefined) {
      const n = Number(endowedProgressBonus);
      if (!Number.isInteger(n) || n < 0 || n > 5) {
        return NextResponse.json({ error: "Bonus entre 0 et 5" }, { status: 400 });
      }
      set("endowed_progress_bonus", n);
    }

    // ── Flat columns ──
    if (referralEnabled        !== undefined) set("referral_enabled",          referralEnabled ? 1 : 0);
    if (referralReferrerReward !== undefined) set("referral_referrer_reward",   referralReferrerReward?.trim() || null);
    if (referralRefereeReward  !== undefined) set("referral_referee_reward",    referralRefereeReward?.trim()  || null);
    if (emailHeaderBgColor     !== undefined) set("email_header_bg_color",      emailHeaderBgColor?.trim()     || null);
    if (emailHeaderLogoUrl     !== undefined) set("email_header_logo_url",      emailHeaderLogoUrl?.trim()     || null);
    if (walletLogoUrl          !== undefined) set("wallet_logo_url",            walletLogoUrl?.trim()          || null);
    if (walletStripUrl         !== undefined) set("wallet_strip_url",           walletStripUrl?.trim()         || null);

    // ── Fields not in schema → stored in sms_settings JSON ──
    if (emailHeaderBannerUrl !== undefined) { sms.email_header_banner_url = emailHeaderBannerUrl?.trim() || null; smsModified = true; }
    if (rebookingPhone       !== undefined) { sms.rebooking_phone         = rebookingPhone?.trim()       || null; smsModified = true; }

    // ── Flat columns (previously misrouted to sms_settings) ──
    if (walletPrimaryColor   !== undefined) set("wallet_bg_color",  walletPrimaryColor?.trim()  || null);
    if (channelAutoEnabled   !== undefined) set("channel_auto_enabled",  channelAutoEnabled ? 1 : 0);
    if (channelFallbackHours !== undefined) set("channel_fallback_hours", channelFallbackHours);
    if (frequencyCap7d          !== undefined) set("frequency_cap_7d",       frequencyCap7d);
    if (frequencyCap30d         !== undefined) set("frequency_cap_30d",      frequencyCap30d);
    if (campaignIntervalDays    !== undefined) set("campaign_interval_days",  campaignIntervalDays);
    if (stopOnPurchaseDays      !== undefined) set("stop_on_purchase_days",   stopOnPurchaseDays);

    // ── Store info → theme JSON ──
    if (storeAddress !== undefined)  { theme.store_address = storeAddress?.trim()  || null; themeModified = true; }
    if (storePhone   !== undefined)  { theme.store_phone   = storePhone?.trim()    || null; themeModified = true; }
    if (storeHours   !== undefined)  { theme.store_hours   = storeHours?.trim()    || null; themeModified = true; }
    if (storeMapUrl  !== undefined)  { theme.store_map_url = storeMapUrl?.trim()   || null; themeModified = true; }

    // ── Points expiry → theme JSON ──
    if (pointsExpiryDays !== undefined) { theme.points_expiry_days = pointsExpiryDays ?? null; themeModified = true; }
    if (pointsExpiryMode !== undefined) { theme.points_expiry_mode = pointsExpiryMode ?? null; themeModified = true; }

    // ── Welcome page customization → theme JSON ──
    if (welcomePageBgColor     !== undefined) { theme.welcome_page_bg_color     = welcomePageBgColor?.trim()     || null; themeModified = true; }
    if (welcomePageBannerUrl   !== undefined) { theme.welcome_page_banner_url   = welcomePageBannerUrl?.trim()   || null; themeModified = true; }
    if (welcomePageAccentColor !== undefined) { theme.welcome_page_accent_color = welcomePageAccentColor?.trim() || null; themeModified = true; }
    if (welcomePageLogoUrl     !== undefined) { theme.welcome_page_logo_url     = welcomePageLogoUrl?.trim()     || null; themeModified = true; }

    // ── Cadeau anniversaire → theme JSON ──
    if (birthdayReward !== undefined) { theme.birthday_reward = birthdayReward?.trim() || null; themeModified = true; }

    // Flush JSON blobs into SET list
    if (themeModified) set("theme",        JSON.stringify(theme));
    if (smsModified)   set("sms_settings", JSON.stringify(sms));

    if (setCols.length === 0) {
      return NextResponse.json({ error: "Aucun champ à mettre à jour" }, { status: 400 });
    }

    params.push(shopId);
    db.prepare(`UPDATE shops SET ${setCols.join(", ")} WHERE id = ?`).run(...params);

    return NextResponse.json({ success: true });
  } catch (err) {
    console.error("[PATCH /api/admin/shop-settings]", err);
    return NextResponse.json({ error: "Erreur serveur" }, { status: 500 });
  }
}
