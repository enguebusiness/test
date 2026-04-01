import { NextRequest, NextResponse } from "next/server";
import { getSupabaseServerClient, getShopId } from "@/lib/supabase/server";
import { getSupabaseAdminClient } from "@/lib/supabase/admin";
import { checkAntiFraud } from "@/lib/anti-fraud";
import { sendVoucherEmail } from "@/lib/email/resend";
import { signOptinToken } from "@/lib/utils";
import { updateGoogleWalletPoints } from "@/lib/wallet/google";
import { sendPushNotification, type WebPushSubscription } from "@/lib/push";
import { logAdminAction } from "@/lib/audit";
import { issueVoucherForPromo } from "@/lib/promos";
import { pickBestRule, computeEstimatedSpend, type RewardRule } from "@/lib/loyalty/evaluate-rules";

export async function POST(request: NextRequest) {
  try {
    const body = await request.json();
    const { customerId, tags = [], addedBy, storeLocation, spendRange, force = false, petId, observedNeeds } = body;

    if (!customerId) {
      return NextResponse.json({ error: "customerId requis" }, { status: 400 });
    }

    // Vérification d'authentification
    const supabase = await getSupabaseServerClient();
    const { data: { user } } = await supabase.auth.getUser();
    if (!user) {
      return NextResponse.json({ error: "Non authentifié" }, { status: 401 });
    }

    const shopId = await getShopId();
    if (!shopId) {
      return NextResponse.json({ error: "Boutique non configurée" }, { status: 403 });
    }

    const admin = getSupabaseAdminClient();
    const { data: customer, error: customerError } = await admin
      .from("customers")
      .select("*")
      .eq("id", customerId)
      .eq("shop_id", shopId)
      .single();

    if (customerError || !customer) {
      return NextResponse.json({ error: "Client introuvable" }, { status: 404 });
    }

    const { data: shop } = await admin.from("shops").select("*").eq("id", shopId).single();
    if (!shop) {
      return NextResponse.json({ error: "Boutique introuvable" }, { status: 404 });
    }

    // ─── Contrôle souple 30 min ───────────────────────────────────────────────
    // Si la vendeuse n'a pas explicitement confirmé (force=false) et qu'un
    // passage existe dans les 30 dernières minutes, on demande confirmation.
    if (!force) {
      const antiFraud = await checkAntiFraud(customerId, shopId);
      if (antiFraud.requiresConfirmation) {
        const mins = antiFraud.lastVisitAt
          ? Math.round((Date.now() - new Date(antiFraud.lastVisitAt).getTime()) / 60_000)
          : 0;
        return NextResponse.json(
          { requiresConfirmation: true, minutesAgo: mins },
          { status: 200 }
        );
      }
    }

    // ─── Insertion de la visite ───────────────────────────────────────────────
    const { data: visit, error: visitError } = await admin
      .from("visits")
      .insert({
        customer_id: customerId,
        shop_id: shopId,
        tags,
        added_by: addedBy ?? null,
        store_location: storeLocation ?? null,
        spend_range: spendRange ?? null,
        pet_id: petId ?? null,
        observed_needs: observedNeeds ?? null,
      })
      .select("*")
      .single();

    if (visitError) throw visitError;

    const visitCount = visit.visit_count;

    // ─── Règles de fidélité + création bon ───────────────────────────────────────
    const [rulesRes, visitHistoryRes] = await Promise.all([
      admin.from("reward_rules").select("*").eq("shop_id", shopId).eq("active", true),
      admin.from("visits").select("created_at, spend_range").eq("customer_id", customerId).eq("shop_id", shopId).order("created_at", { ascending: false }).limit(200),
    ]);

    const rules = (rulesRes.data ?? []) as unknown as RewardRule[];
    const visitHistory = visitHistoryRes.data ?? [];
    const prevVisitDate = visitHistory.length > 1 ? visitHistory[1].created_at : null;
    const estimatedSpend = computeEstimatedSpend(visitHistory);

    const bestRule = pickBestRule(rules, visitCount, {
      visit_count: customer.visit_count,
      prev_visit_date: prevVisitDate,
      estimated_spend_euros: estimatedSpend,
    });

    let isReward = false;

    if (bestRule) {
      // Ne pas créer un 2e bon si un bon actif non utilisé existe déjà
      const { data: existingVoucher } = await admin
        .from("vouchers").select("id")
        .eq("customer_id", customerId).eq("shop_id", shopId)
        .eq("source", "auto").is("redeemed_at", null)
        .gt("expires_at", new Date().toISOString())
        .limit(1).maybeSingle();

      if (!existingVoucher) {
        isReward = true;
        const discountPct = bestRule.reward_type === "voucher_pct" ? (bestRule.reward_pct ?? 0) : 0;
        const rewardLabel = bestRule.reward_label ??
          (bestRule.reward_type === "voucher_fixed"
            ? (bestRule.reward_min_purchase_euros
                ? `-${bestRule.reward_amount_euros}€ à partir de ${bestRule.reward_min_purchase_euros}€`
                : `${bestRule.reward_amount_euros}€ offerts`)
            : null);

        const { data: voucher } = await admin.from("vouchers").insert({
          shop_id: shopId,
          customer_id: customerId,
          visit_id: visit.id,
          discount_pct: discountPct,
          reward_label: rewardLabel,
          reward_rule_id: bestRule.id,
          source: "auto",
        }).select("*").single();

        if (voucher && customer.opted_in && !customer.unsubscribed_at) {
          const unsubToken = await signOptinToken(shopId, customer.email, process.env.OPTIN_SECRET ?? "fallback-secret");
          const shopAny = shop as any;
          sendVoucherEmail({
            to: customer.email,
            firstName: customer.first_name ?? "",
            shopName: shop.name,
            voucherCode: voucher.code,
            discountPct,
            expiresAt: voucher.expires_at,
            unsubscribeToken: unsubToken,
            appUrl: process.env.NEXT_PUBLIC_APP_URL ?? "",
            rewardType: bestRule.reward_type === "gift" ? "gift" : "voucher_pct",
            rewardLabel,
            visitThreshold: bestRule.visit_threshold,
            headerBgColor: shopAny.email_header_bg_color ?? shopAny.wallet_bg_color ?? null,
            headerLogoUrl: shopAny.email_header_logo_url ?? shopAny.wallet_logo_url ?? null,
          }).catch(console.error);
        }
      }
    }

    // ─── Google Wallet ────────────────────────────────────────────────────────
    if (customer.google_wallet_object_id) {
      (async () => {
        const s = shop as any;
        const themeJson = shop.theme as Record<string, unknown> | null;
        const discountPct = (themeJson?.rewardDiscountPct as number | undefined) ?? (s.visit_reward_discount_pct as number | undefined) ?? 20;
        const bgColor = (s.wallet_bg_color as string | undefined) ?? (themeJson?.primaryColor as string | undefined) ?? null;
        const rewardType = (s.reward_type as string | undefined) ?? "voucher_pct";
        const rewardLabelCustom = s.reward_label as string | null | undefined;
        const shopRewardText = rewardType === "gift"
          ? (rewardLabelCustom ?? "Cadeau offert")
          : rewardType === "voucher_fixed"
          ? (rewardLabelCustom ?? "Bon de réduction")
          : `-${discountPct}% sur votre prochaine visite`;
        const { data: v } = await admin
          .from("vouchers")
          .select("discount_pct, reward_label")
          .eq("customer_id", customerId)
          .eq("shop_id", shopId)
          .is("redeemed_at", null)
          .gt("expires_at", new Date().toISOString())
          .limit(1)
          .maybeSingle();
        const voucherLabel = v
          ? (v.discount_pct > 0 ? `-${v.discount_pct}% de réduction` : v.reward_label ?? "Cadeau offert")
          : null;
        await updateGoogleWalletPoints(customerId, shopId, visitCount, shop.visit_reward_threshold, discountPct, voucherLabel, bgColor, shopRewardText);
      })().catch(console.error);
    }

    // ─── Push notifications ───────────────────────────────────────────────────
    (async () => {
      const { data: subs } = await admin
        .from("push_subscriptions")
        .select("endpoint, p256dh, auth")
        .eq("customer_id", customerId)
        .eq("shop_id", shopId);
      if (!subs || subs.length === 0) return;

      const threshold2 = shop.visit_reward_threshold ?? 10;
      const remaining2 = threshold2 - (visitCount % threshold2);
      const title = isReward ? "🎁 Remise disponible !" : "✅ Passage enregistré";
      const body2 = isReward
        ? `Félicitations ! Présentez votre pass pour obtenir votre récompense.`
        : `Plus que ${remaining2} visite${remaining2 > 1 ? "s" : ""} avant votre prochaine récompense.`;

      const stale: string[] = [];
      await Promise.allSettled(
        subs.map(async (sub) => {
          const pushSub: WebPushSubscription = {
            endpoint: sub.endpoint,
            keys: { p256dh: sub.p256dh, auth: sub.auth },
          };
          const ok = await sendPushNotification(pushSub, {
            title,
            body: body2,
            icon: "/icons/icon-192x192.png",
            url: "/welcome",
          });
          if (!ok) stale.push(sub.endpoint);
        })
      );
      if (stale.length > 0) {
        await admin.from("push_subscriptions").delete().in("endpoint", stale);
      }
    })().catch(console.error);

    // ─── Récompenses personnalisées déclenchées à cette visite ───────────────
    const { data: triggeredPromos } = await admin
      .from("custom_promo_requests")
      .select("*")
      .eq("customer_id", customerId)
      .eq("shop_id", shopId)
      .eq("status", "approved")
      .eq("trigger_type", "at_visit")
      .eq("trigger_at_visit", visitCount);

    for (const promo of triggeredPromos ?? []) {
      await admin
        .from("custom_promo_requests")
        .update({ status: "sent" })
        .eq("id", promo.id);
      issueVoucherForPromo(admin, shop, customer, promo).catch(console.error);
    }

    logAdminAction({
      shopId,
      userId: user.id,
      userRole: (user.app_metadata?.role ?? "seller") as "admin" | "seller",
      action: "visit.create",
      resourceType: "customer",
      resourceId: customerId,
      metadata: { visit_count: visitCount, tags, is_reward: isReward, forced: force, added_by: addedBy ?? null, store_location: storeLocation ?? null },
      ip: request.headers.get("x-forwarded-for")?.split(",")[0].trim() ?? undefined,
    });

    return NextResponse.json({ success: true, visitId: visit.id, visitCount, isReward });
  } catch (error) {
    console.error("[POST /api/visits]", error);
    return NextResponse.json({ error: "Erreur serveur" }, { status: 500 });
  }
}
