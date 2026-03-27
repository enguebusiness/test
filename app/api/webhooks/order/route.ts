import { NextRequest, NextResponse } from "next/server";
import { getSupabaseAdminClient } from "@/lib/supabase/admin";
import { sendWelcomeEmail, sendVoucherEmail } from "@/lib/email/resend";
import { signOptinToken } from "@/lib/utils";
import { pickBestRule, computeEstimatedSpend, type RewardRule } from "@/lib/loyalty/evaluate-rules";

/**
 * POST /api/webhooks/order
 *
 * Reçoit une commande depuis une plateforme externe (live shopping, e-commerce,
 * Shopify, WooCommerce…) et :
 *   1. Authentifie la boutique via le header x-recurrence-secret
 *   2. Crée le client si inexistant (opted_in: true — achat = consentement)
 *   3. Enregistre une visite de type "online_order"
 *   4. Déclenche la récompense fidélité si le seuil est atteint
 *   5. Envoie l'email de bienvenue SEULEMENT si sendWelcome: true
 *      (par défaut false pour éviter les doublons avec la plateforme externe)
 *
 * Headers:
 *   x-recurrence-secret: <webhook_secret de la boutique>
 *
 * Body JSON:
 *   email          string   obligatoire
 *   firstName      string?
 *   lastName       string?
 *   orderId        string?  identifiant externe (idempotence : même orderId ignoré)
 *   amountEuros    number?  montant de la commande (informatif pour analytics)
 *   sendWelcome    boolean? défaut false — mettre true si la plateforme ne gère pas
 *                           son propre email de bienvenue
 */
export async function POST(request: NextRequest) {
  try {
    // ── Auth ─────────────────────────────────────────────────────────────────
    const secret = request.headers.get("x-recurrence-secret");
    if (!secret) {
      return NextResponse.json({ error: "Header x-recurrence-secret manquant" }, { status: 401 });
    }

    const admin = getSupabaseAdminClient();

    const { data: shop } = await admin
      .from("shops")
      .select("*")
      .eq("webhook_secret", secret)
      .single();

    if (!shop) {
      return NextResponse.json({ error: "Secret invalide" }, { status: 401 });
    }

    const shopId: string = shop.id;
    const shopAny = shop as any;

    // ── Payload ───────────────────────────────────────────────────────────────
    const body = await request.json().catch(() => ({}));
    const { email, firstName, lastName, orderId, amountEuros, sendWelcome = false } = body;

    if (!email || typeof email !== "string") {
      return NextResponse.json({ error: "email requis" }, { status: 400 });
    }

    const normalizedEmail = email.trim().toLowerCase();

    // ── Idempotence : même orderId → ne rien faire ───────────────────────────
    if (orderId) {
      const { data: existing } = await admin
        .from("visits")
        .select("id")
        .eq("shop_id", shopId)
        .eq("external_order_id", String(orderId))
        .maybeSingle();

      if (existing) {
        return NextResponse.json({ ok: true, skipped: true, reason: "already_recorded" });
      }
    }

    // ── Upsert client ─────────────────────────────────────────────────────────
    // opted_in: true dès la première commande (l'achat vaut consentement)
    const { data: customer, error: upsertError } = await admin
      .from("customers")
      .upsert(
        {
          shop_id: shopId,
          email: normalizedEmail,
          first_name: firstName?.trim() || null,
          last_name:  lastName?.trim()  || null,
          opted_in:   true,
          opted_in_at: new Date().toISOString(),
          marketing_accepted: true,
        },
        { onConflict: "shop_id,email", ignoreDuplicates: false }
      )
      .select("*")
      .single();

    if (upsertError || !customer) {
      console.error("[webhook/order] upsert customer", upsertError);
      return NextResponse.json({ error: "Erreur création client" }, { status: 500 });
    }

    const isNewCustomer = !customer.opted_in_at ||
      Math.abs(new Date(customer.opted_in_at).getTime() - Date.now()) < 5_000;

    // ── Enregistrement de la visite ──────────────────────────────────────────
    // ON CONFLICT DO NOTHING : la fenêtre anti-fraude 3h s'applique silencieusement.
    // Pour le live shopping c'est OK : une seule visite par session de 3h.
    const spendRange = amountEuros != null
      ? amountEuros < 50  ? "<50"
      : amountEuros < 100 ? "50-100"
      : amountEuros < 200 ? "100-200"
      : "200+"
      : null;

    const { data: visit } = await admin
      .from("visits")
      .insert({
        customer_id:        customer.id,
        shop_id:            shopId,
        source:             "online_order",
        spend_range:        spendRange,
        external_order_id:  orderId ? String(orderId) : null,
        added_by:           "webhook",
      })
      .select("id, visit_count")
      .single();

    // Si la visite n'a pas été créée (conflit anti-fraude 3h), on retourne quand même ok
    if (!visit) {
      return NextResponse.json({ ok: true, skipped: true, reason: "anti_fraud_window" });
    }

    const visitCount: number = visit.visit_count;

    // ── Règles de fidélité ────────────────────────────────────────────────────
    const [rulesRes, historyRes] = await Promise.all([
      admin.from("reward_rules").select("*").eq("shop_id", shopId).eq("active", true),
      admin.from("visits").select("created_at, spend_range")
        .eq("customer_id", customer.id).eq("shop_id", shopId)
        .order("created_at", { ascending: false }).limit(200),
    ]);

    const rules = (rulesRes.data ?? []) as unknown as RewardRule[];
    const visitHistory = historyRes.data ?? [];
    const prevVisitDate = visitHistory.length > 1 ? visitHistory[1].created_at : null;
    const estimatedSpend = computeEstimatedSpend(visitHistory);

    const bestRule = pickBestRule(rules, visitCount, {
      visit_count:           customer.visit_count,
      prev_visit_date:       prevVisitDate,
      estimated_spend_euros: estimatedSpend,
    });

    let voucherCreated = false;

    if (bestRule) {
      const { data: existingVoucher } = await admin
        .from("vouchers").select("id")
        .eq("customer_id", customer.id).eq("shop_id", shopId)
        .eq("source", "auto").is("redeemed_at", null)
        .gt("expires_at", new Date().toISOString())
        .limit(1).maybeSingle();

      if (!existingVoucher) {
        const discountPct  = bestRule.reward_type === "voucher_pct" ? (bestRule.reward_pct ?? 0) : 0;
        const rewardLabel  = bestRule.reward_label ??
          (bestRule.reward_type === "voucher_fixed"
            ? (bestRule.reward_min_purchase_euros
                ? `-${bestRule.reward_amount_euros}€ à partir de ${bestRule.reward_min_purchase_euros}€`
                : `${bestRule.reward_amount_euros}€ offerts`)
            : null);

        const { data: voucher } = await admin.from("vouchers").insert({
          shop_id:        shopId,
          customer_id:    customer.id,
          visit_id:       visit.id,
          discount_pct:   discountPct,
          reward_label:   rewardLabel,
          reward_rule_id: bestRule.id,
          source:         "auto",
        }).select("*").single();

        if (voucher) {
          voucherCreated = true;
          // Envoyer l'email de récompense (toujours, quelle que soit sendWelcome)
          const unsubToken = await signOptinToken(shopId, customer.email, process.env.OPTIN_SECRET ?? "fallback-secret");
          sendVoucherEmail({
            to:            customer.email,
            firstName:     customer.first_name ?? "",
            shopName:      shop.name,
            voucherCode:   voucher.code,
            discountPct,
            expiresAt:     voucher.expires_at,
            unsubscribeToken: unsubToken,
            appUrl:        process.env.NEXT_PUBLIC_APP_URL ?? "",
            rewardType:    bestRule.reward_type === "gift" ? "gift"
                           : bestRule.reward_type === "voucher_fixed" ? "voucher_fixed"
                           : "voucher_pct",
            rewardLabel,
            rewardAmountEuros:    bestRule.reward_amount_euros ?? null,
            rewardMinPurchaseEuros: bestRule.reward_min_purchase_euros ?? null,
            visitThreshold: bestRule.visit_threshold,
            headerBgColor:  shopAny.email_header_bg_color ?? shopAny.wallet_bg_color ?? null,
            headerLogoUrl:  shopAny.email_header_logo_url ?? shopAny.wallet_logo_url ?? null,
          }).catch(console.error);
        }
      }
    }

    // ── Email de bienvenue (opt-in explicite) ─────────────────────────────────
    // Envoyé UNIQUEMENT si sendWelcome: true pour éviter les doublons avec
    // les emails de la plateforme live shopping / e-commerce.
    if (sendWelcome && isNewCustomer) {
      const optinToken = await signOptinToken(shopId, customer.email, process.env.OPTIN_SECRET ?? "fallback-secret");
      const defaultRule = rules.find((r: RewardRule) => (r as any).is_default) ?? rules[0];
      sendWelcomeEmail({
        to:            customer.email,
        firstName:     customer.first_name ?? "",
        shopName:      shop.name,
        optinToken,
        appUrl:        process.env.NEXT_PUBLIC_APP_URL ?? "",
        visitThreshold: defaultRule?.visit_threshold ?? shopAny.visit_reward_threshold ?? 10,
        discountPct:   defaultRule?.reward_pct ?? shopAny.visit_reward_discount_pct ?? 20,
        rewardType:    defaultRule?.reward_type ?? shopAny.reward_type ?? "voucher_pct",
        rewardLabel:   defaultRule?.reward_label ?? shopAny.reward_label ?? null,
        rewardAmountEuros: defaultRule?.reward_amount_euros ?? shopAny.reward_amount_euros ?? null,
        rewardMinPurchaseEuros: defaultRule?.reward_min_purchase_euros ?? shopAny.reward_min_purchase_euros ?? null,
        headerBgColor: shopAny.email_header_bg_color ?? shopAny.wallet_bg_color ?? null,
        headerLogoUrl: shopAny.email_header_logo_url ?? shopAny.wallet_logo_url ?? null,
      }).catch(console.error);
    }

    return NextResponse.json({
      ok: true,
      customerId:     customer.id,
      visitCount,
      voucherCreated,
      isNewCustomer,
    });

  } catch (err) {
    console.error("[POST /api/webhooks/order]", err);
    return NextResponse.json({ error: "Erreur serveur" }, { status: 500 });
  }
}
