import { NextRequest, NextResponse } from "next/server";
import { requireAuth } from "@/lib/auth-guards";
import { getDb } from "@/lib/db/client";
import { shopKey, decrypt, decryptRow, encryptRow } from "@/lib/db/crypto";
import { checkAntiFraud } from "@/lib/anti-fraud";
import { sendVoucherEmail } from "@/lib/email/resend";
import { signOptinToken , getAppUrl} from "@/lib/utils";
import { updateGoogleWalletPoints } from "@/lib/wallet/google";
import { sendPushNotification, type WebPushSubscription } from "@/lib/push";
import { logAdminAction } from "@/lib/audit";
import { issueVoucherForPromo } from "@/lib/promos";
import { pickBestRule, computeEstimatedSpend, type RewardRule } from "@/lib/loyalty/evaluate-rules";
import { checkTierAlmost } from "@/lib/campaigns/tier-almost-trigger";
import { randomBytes, createHash } from "crypto";

const PII = ["email", "first_name", "last_name", "phone"] as const;

function opaqueId() {
  return createHash("md5").update(randomBytes(16)).digest("hex");
}

export async function POST(request: NextRequest) {
  try {
    const body = await request.json();
    const { customerId, tags = [], addedBy, storeLocation, spendRange, force = false, petId, observedNeeds } = body;

    if (!customerId) {
      return NextResponse.json({ error: "customerId requis" }, { status: 400 });
    }

    const { error: authError, ctx } = await requireAuth();
    if (authError) return authError;
    const { shopId, userId } = ctx!;

    const db  = getDb(shopId);
    const key = shopKey(shopId);

    const rawCustomer = db.prepare("SELECT * FROM customers WHERE id = ? AND shop_id = ?").get(customerId, shopId) as any;
    if (!rawCustomer) {
      return NextResponse.json({ error: "Client introuvable" }, { status: 404 });
    }
    const customer = decryptRow(rawCustomer, key, PII as unknown as (keyof typeof rawCustomer)[]);

    const shop = db.prepare("SELECT * FROM shops WHERE id = ?").get(shopId) as any;
    if (!shop) {
      return NextResponse.json({ error: "Boutique introuvable" }, { status: 404 });
    }

    // ─── Contrôle souple 30 min ───────────────────────────────────────────────
    if (!force) {
      const antiFraud = checkAntiFraud(customerId, shopId);
      if (antiFraud.requiresConfirmation) {
        const mins = antiFraud.lastVisitAt
          ? Math.round((Date.now() - new Date(antiFraud.lastVisitAt).getTime()) / 60_000)
          : 0;
        return NextResponse.json({ requiresConfirmation: true, minutesAgo: mins }, { status: 200 });
      }
    }

    // ─── Insertion de la visite ───────────────────────────────────────────────
    const visitId = opaqueId();
    db.prepare(`
      INSERT INTO visits (id, shop_id, customer_id, tags, added_by, store_location, spend_range, pet_id, observed_needs)
      VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)
    `).run(
      visitId,
      shopId,
      customerId,
      JSON.stringify(tags),
      addedBy ?? null,
      storeLocation ?? null,
      spendRange ?? null,
      petId ?? null,
      observedNeeds ? JSON.stringify(observedNeeds) : null,
    );

    // Trigger trg_visit_insert auto-increments customers.visit_count and sets visits.visit_count
    const updatedCustomer = db.prepare("SELECT visit_count, points_balance FROM customers WHERE id = ?").get(customerId) as any;
    const visitCount = updatedCustomer.visit_count;
    let pointsBalance = updatedCustomer.points_balance ?? 0;

    // ── Mode points : créditer points_balance (1€ = 1 point) ─────────────────
    if ((shop.loyalty_mode as string) === "points" && spendRange) {
      const pointsToAdd = Math.floor(parseFloat(spendRange));
      if (pointsToAdd > 0) {
        pointsBalance = pointsBalance + pointsToAdd;
        db.prepare("UPDATE customers SET points_balance = ? WHERE id = ? AND shop_id = ?").run(pointsBalance, customerId, shopId);
        checkTierAlmost(db, shopId, customerId, pointsBalance).catch(console.error);
      }
    }

    const visit = db.prepare("SELECT * FROM visits WHERE id = ?").get(visitId) as any;

    // ─── Règles de fidélité + création bon ───────────────────────────────────
    const rules = db.prepare("SELECT * FROM reward_rules WHERE shop_id = ? AND active = 1").all(shopId) as RewardRule[];
    const visitHistory = db.prepare(
      "SELECT created_at, spend_range FROM visits WHERE customer_id = ? AND shop_id = ? ORDER BY created_at DESC LIMIT 200"
    ).all(customerId, shopId) as { created_at: string; spend_range: string | null }[];

    const prevVisitDate = visitHistory.length > 1 ? visitHistory[1].created_at : null;
    const estimatedSpend = computeEstimatedSpend(visitHistory);

    const bestRule = pickBestRule(rules, visitCount, {
      visit_count: customer.visit_count,
      prev_visit_date: prevVisitDate,
      estimated_spend_euros: estimatedSpend,
    });

    let isReward = false;

    if (bestRule) {
      const existingVoucher = db.prepare(`
        SELECT id FROM vouchers
        WHERE customer_id = ? AND shop_id = ? AND source = 'auto'
          AND redeemed_at IS NULL AND expires_at > ?
        LIMIT 1
      `).get(customerId, shopId, new Date().toISOString()) as any;

      if (!existingVoucher) {
        isReward = true;
        const discountPct = bestRule.reward_type === "voucher_pct" ? (bestRule.reward_pct ?? 0) : 0;
        const rewardLabel = bestRule.reward_label ??
          (bestRule.reward_type === "voucher_fixed"
            ? (bestRule.reward_min_purchase_euros
                ? `-${bestRule.reward_amount_euros}€ à partir de ${bestRule.reward_min_purchase_euros}€`
                : `${bestRule.reward_amount_euros}€ offerts`)
            : null);

        const voucherId   = opaqueId();
        const voucherCode = randomBytes(4).toString("hex").toUpperCase();
        const expiresAt   = new Date(Date.now() + 90 * 86_400_000).toISOString();

        db.prepare(`
          INSERT INTO vouchers (id, shop_id, customer_id, visit_id, code, discount_pct, reward_label, reward_rule_id, source, expires_at)
          VALUES (?, ?, ?, ?, ?, ?, ?, ?, 'auto', ?)
        `).run(voucherId, shopId, customerId, visitId, voucherCode, discountPct, rewardLabel ?? null, bestRule.id, expiresAt);

        const voucher = db.prepare("SELECT * FROM vouchers WHERE id = ?").get(voucherId) as any;

        if (voucher && customer.opted_in && !customer.unsubscribed_at) {
          const unsubToken = await signOptinToken(shopId, customer.email, process.env.OPTIN_SECRET ?? "");
          sendVoucherEmail({
            to: customer.email,
            firstName: customer.first_name ?? "",
            shopName: shop.name,
            voucherCode: voucher.code,
            discountPct,
            expiresAt: voucher.expires_at,
            unsubscribeToken: unsubToken,
            appUrl: getAppUrl(),
            rewardType: bestRule.reward_type === "gift" ? "gift" : "voucher_pct",
            rewardLabel,
            visitThreshold: bestRule.visit_threshold,
            headerBgColor: shop.email_header_bg_color ?? shop.wallet_bg_color ?? null,
            headerLogoUrl: shop.email_header_logo_url ?? shop.wallet_logo_url ?? null,
          }).catch(console.error);
        }
      }
    }

    // ─── Google Wallet ────────────────────────────────────────────────────────
    if (customer.google_wallet_object_id) {
      (async () => {
        const themeJson = shop.theme ? JSON.parse(shop.theme) : null;
        const discountPct = (themeJson?.rewardDiscountPct as number | undefined) ?? (shop.visit_reward_discount_pct as number | undefined) ?? 20;
        const bgColor = (shop.wallet_bg_color as string | undefined) ?? (themeJson?.primaryColor as string | undefined) ?? null;
        const rewardType = (shop.reward_type as string | undefined) ?? "voucher_pct";
        const rewardLabelCustom = shop.reward_label as string | null | undefined;
        const shopRewardText = rewardType === "gift"
          ? (rewardLabelCustom ?? "Cadeau offert")
          : rewardType === "voucher_fixed"
          ? (rewardLabelCustom ?? "Bon de réduction")
          : `-${discountPct}% sur votre prochaine visite`;

        const v = db.prepare(`
          SELECT discount_pct, reward_label FROM vouchers
          WHERE customer_id = ? AND shop_id = ? AND redeemed_at IS NULL AND expires_at > ?
          LIMIT 1
        `).get(customerId, shopId, new Date().toISOString()) as any;

        const voucherLabel = v
          ? (v.discount_pct > 0 ? `-${v.discount_pct}% de réduction` : v.reward_label ?? "Cadeau offert")
          : null;
        const loyaltyMode = (shop.loyalty_mode as string | undefined) === "points" ? "points" : "visits";
        const logoUrl = (shop.wallet_logo_url as string | undefined) ?? null;
        const stripUrl = (shop.wallet_strip_url as string | undefined) ?? null;
        const programName = (shop.wallet_program_name as string | undefined) ?? shop.name ?? null;
        await updateGoogleWalletPoints(customerId, shopId, visitCount, pointsBalance, loyaltyMode, shop.visit_reward_threshold, discountPct, voucherLabel, bgColor, shopRewardText, logoUrl, stripUrl, programName);
      })().catch(console.error);
    }

    // ─── Push notifications ───────────────────────────────────────────────────
    (async () => {
      const subs = db.prepare(
        "SELECT endpoint, p256dh, auth FROM push_subscriptions WHERE customer_id = ? AND shop_id = ?"
      ).all(customerId, shopId) as { endpoint: string; p256dh: string; auth: string }[];
      if (subs.length === 0) return;

      const threshold2 = shop.visit_reward_threshold ?? 10;
      const remaining2 = threshold2 - (visitCount % threshold2);
      const title = isReward ? "🎁 Remise disponible !" : "✅ Passage enregistré";
      const body2 = isReward
        ? "Félicitations ! Présentez votre pass pour obtenir votre récompense."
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
        const placeholders = stale.map(() => "?").join(", ");
        db.prepare(`DELETE FROM push_subscriptions WHERE endpoint IN (${placeholders})`).run(...stale);
      }
    })().catch(console.error);

    // ─── Récompenses personnalisées déclenchées à cette visite ───────────────
    const triggeredPromos = db.prepare(`
      SELECT * FROM custom_promo_requests
      WHERE customer_id = ? AND shop_id = ? AND status = 'approved'
        AND trigger_type = 'at_visit' AND trigger_at_visit = ?
    `).all(customerId, shopId, visitCount) as any[];

    for (const promo of triggeredPromos) {
      db.prepare("UPDATE custom_promo_requests SET status = 'sent' WHERE id = ?").run(promo.id);
      issueVoucherForPromo(db, shop, customer, promo).catch(console.error);
    }

    logAdminAction({
      shopId,
      userId,
      userRole: "seller",
      action: "visit.create",
      resourceType: "customer",
      resourceId: customerId,
      metadata: { visit_count: visitCount, tags, is_reward: isReward, forced: force, added_by: addedBy ?? null, store_location: storeLocation ?? null },
      ip: request.headers.get("x-forwarded-for")?.split(",")[0].trim() ?? undefined,
    });

    return NextResponse.json({ success: true, visitId: visit.id, visitCount, isReward, newPointsBalance: pointsBalance });
  } catch (error) {
    console.error("[POST /api/visits]", error);
    return NextResponse.json({ error: "Erreur serveur" }, { status: 500 });
  }
}
