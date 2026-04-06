import { NextRequest, NextResponse } from "next/server";
import { randomBytes, createHash } from "crypto";
import { getDb, allShopIds } from "@/lib/db/client";
import { shopKey, encrypt, decrypt } from "@/lib/db/crypto";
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
 *
 * Headers:
 *   x-recurrence-secret: <webhook_secret de la boutique>
 *
 * Body JSON:
 *   email          string   obligatoire
 *   firstName      string?
 *   lastName       string?
 *   orderId        string?
 *   amountEuros    number?
 *   sendWelcome    boolean? défaut false
 */

function opaqueId() {
  return createHash("md5").update(randomBytes(16)).digest("hex");
}

export async function POST(request: NextRequest) {
  try {
    // ── Auth ──────────────────────────────────────────────────────────────────────
    const secret = request.headers.get("x-recurrence-secret");
    if (!secret) {
      return NextResponse.json({ error: "Header x-recurrence-secret manquant" }, { status: 401 });
    }

    // Trouver le shop par webhook_secret — chercher dans toutes les DBs
    let shopId: string | null = null;
    let shopRow: any = null;
    let shopDb: ReturnType<typeof getDb> | null = null;

    for (const sid of allShopIds()) {
      const db = getDb(sid);
      const row = db.prepare(
        "SELECT * FROM shops WHERE id = ? AND webhook_secret = ? LIMIT 1"
      ).get(sid, secret) as any;
      if (row) { shopId = sid; shopRow = row; shopDb = db; break; }
    }

    if (!shopId || !shopRow || !shopDb) {
      return NextResponse.json({ error: "Secret invalide" }, { status: 401 });
    }

    const db  = shopDb;
    const key = shopKey(shopId);

    // ── Payload ───────────────────────────────────────────────────────────────────
    const body = await request.json().catch(() => ({}));
    const { email, firstName, lastName, orderId, amountEuros, sendWelcome = false } = body;

    if (!email || typeof email !== "string") {
      return NextResponse.json({ error: "email requis" }, { status: 400 });
    }

    const normalizedEmail = email.trim().toLowerCase();

    // ── Idempotence : même orderId → ne rien faire ────────────────────────────────
    if (orderId) {
      const existing = db.prepare(
        "SELECT id FROM visits WHERE shop_id = ? AND external_order_id = ? LIMIT 1"
      ).get(shopId, String(orderId)) as any;
      if (existing) {
        return NextResponse.json({ ok: true, skipped: true, reason: "already_recorded" });
      }
    }

    // ── Upsert client ─────────────────────────────────────────────────────────────
    const encEmail     = encrypt(normalizedEmail, key);
    const encFirstName = firstName?.trim() ? encrypt(firstName.trim(), key) : null;
    const encLastName  = lastName?.trim()  ? encrypt(lastName.trim(), key)  : null;
    const nowISO       = new Date().toISOString();

    // Chercher le client existant (scan mémoire car email chiffré)
    const allCustomers = db.prepare(
      "SELECT id, email, opted_in, opted_in_at, first_name, last_name FROM customers WHERE shop_id = ?"
    ).all(shopId) as any[];

    let customer = allCustomers.find((c) => decrypt(c.email, key) === normalizedEmail) ?? null;
    let isNewCustomer = false;

    if (customer) {
      // Mettre à jour les champs si nécessaire
      db.prepare(`
        UPDATE customers SET opted_in = 1, opted_in_at = COALESCE(opted_in_at, ?), marketing_accepted = 1,
          first_name = COALESCE(?, first_name), last_name = COALESCE(?, last_name)
        WHERE id = ? AND shop_id = ?
      `).run(nowISO, encFirstName, encLastName, customer.id, shopId);
      customer = db.prepare("SELECT * FROM customers WHERE id = ? LIMIT 1").get(customer.id) as any;
    } else {
      const newId = opaqueId();
      db.prepare(`
        INSERT INTO customers (id, shop_id, email, first_name, last_name, opted_in, opted_in_at, marketing_accepted)
        VALUES (?, ?, ?, ?, ?, 1, ?, 1)
      `).run(newId, shopId, encEmail, encFirstName, encLastName, nowISO);
      customer = db.prepare("SELECT * FROM customers WHERE id = ? LIMIT 1").get(newId) as any;
      isNewCustomer = true;
    }

    if (!customer) {
      return NextResponse.json({ error: "Erreur création client" }, { status: 500 });
    }

    // ── Enregistrement de la visite ────────────────────────────────────────────────
    const spendRange = amountEuros != null
      ? amountEuros < 50  ? "<50"
      : amountEuros < 100 ? "50-100"
      : amountEuros < 200 ? "100-200"
      : "200+"
      : null;

    const visitId = opaqueId();
    try {
      db.prepare(`
        INSERT INTO visits (id, customer_id, shop_id, source, spend_range, external_order_id, added_by)
        VALUES (?, ?, ?, 'online_order', ?, ?, 'webhook')
      `).run(visitId, customer.id, shopId, spendRange, orderId ? String(orderId) : null);
    } catch {
      // Conflit anti-fraude 3h ou autre contrainte
      return NextResponse.json({ ok: true, skipped: true, reason: "anti_fraud_window" });
    }

    const visitRow = db.prepare("SELECT visit_count FROM visits WHERE id = ? LIMIT 1").get(visitId) as any;
    const visitCount: number = visitRow?.visit_count ?? 0;

    // ── Règles de fidélité ──────────────────────────────────────────────────────────
    const rules = db.prepare(
      "SELECT * FROM reward_rules WHERE shop_id = ? AND active = 1"
    ).all(shopId) as unknown as RewardRule[];

    const visitHistory = db.prepare(
      "SELECT created_at, spend_range FROM visits WHERE customer_id = ? AND shop_id = ? ORDER BY created_at DESC LIMIT 200"
    ).all(customer.id, shopId) as any[];

    const prevVisitDate = visitHistory.length > 1 ? visitHistory[1].created_at : null;
    const estimatedSpend = computeEstimatedSpend(visitHistory);

    const bestRule = pickBestRule(rules, visitCount, {
      visit_count:           customer.visit_count,
      prev_visit_date:       prevVisitDate,
      estimated_spend_euros: estimatedSpend,
    });

    let voucherCreated = false;

    if (bestRule) {
      const existingVoucher = db.prepare(`
        SELECT id FROM vouchers WHERE customer_id = ? AND shop_id = ? AND source = 'auto'
          AND redeemed_at IS NULL AND expires_at > ? LIMIT 1
      `).get(customer.id, shopId, nowISO) as any;

      if (!existingVoucher) {
        const discountPct  = bestRule.reward_type === "voucher_pct" ? (bestRule.reward_pct ?? 0) : 0;
        const rewardLabel  = bestRule.reward_label ??
          (bestRule.reward_type === "voucher_fixed"
            ? (bestRule.reward_min_purchase_euros
                ? `-${bestRule.reward_amount_euros}€ à partir de ${bestRule.reward_min_purchase_euros}€`
                : `${bestRule.reward_amount_euros}€ offerts`)
            : null);

        const chars = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789";
        let code = "";
        for (let i = 0; i < 8; i++) code += chars[Math.floor(Math.random() * chars.length)];
        const voucherId = opaqueId();
        const expiresAt = new Date(Date.now() + 90 * 86_400_000).toISOString();

        try {
          db.prepare(`
            INSERT INTO vouchers (id, shop_id, customer_id, visit_id, discount_pct, reward_label, reward_rule_id, source, code, expires_at)
            VALUES (?, ?, ?, ?, ?, ?, ?, 'auto', ?, ?)
          `).run(voucherId, shopId, customer.id, visitId, discountPct, rewardLabel, bestRule.id, code, expiresAt);

          voucherCreated = true;

          const customerEmail = decrypt(customer.email, key);
          const customerFirstName = decrypt(customer.first_name, key);
          if (customerEmail) {
            const unsubToken = await signOptinToken(shopId, customerEmail, process.env.OPTIN_SECRET ?? "");
            sendVoucherEmail({
              to:            customerEmail,
              firstName:     customerFirstName ?? "",
              shopName:      shopRow.name,
              voucherCode:   code,
              discountPct,
              expiresAt,
              unsubscribeToken: unsubToken,
              appUrl:        process.env.NEXT_PUBLIC_APP_URL ?? "",
              rewardType:    bestRule.reward_type === "gift" ? "gift"
                             : bestRule.reward_type === "voucher_fixed" ? "voucher_fixed"
                             : "voucher_pct",
              rewardLabel,
              rewardAmountEuros:    bestRule.reward_amount_euros ?? null,
              rewardMinPurchaseEuros: bestRule.reward_min_purchase_euros ?? null,
              visitThreshold: bestRule.visit_threshold,
              headerBgColor:  shopRow.email_header_bg_color ?? shopRow.wallet_bg_color ?? null,
              headerLogoUrl:  shopRow.email_header_logo_url ?? shopRow.wallet_logo_url ?? null,
            }).catch(console.error);
          }
        } catch (e) {
          console.error("[webhook/order] voucher insert", e);
        }
      }
    }

    // ── Email de bienvenue ─────────────────────────────────────────────────────────
    if (sendWelcome && isNewCustomer) {
      const customerEmail = decrypt(customer.email, key);
      const customerFirstName = decrypt(customer.first_name, key);
      if (customerEmail) {
        const optinToken = await signOptinToken(shopId, customerEmail, process.env.OPTIN_SECRET ?? "");
        const defaultRule = rules.find((r: RewardRule) => (r as any).is_default) ?? rules[0];
        sendWelcomeEmail({
          to:            customerEmail,
          firstName:     customerFirstName ?? "",
          shopName:      shopRow.name,
          shopId,
          optinToken,
          appUrl:        process.env.NEXT_PUBLIC_APP_URL ?? "",
          visitThreshold: defaultRule?.visit_threshold ?? shopRow.visit_reward_threshold ?? 10,
          discountPct:   defaultRule?.reward_pct ?? shopRow.visit_reward_discount_pct ?? 20,
          rewardType:    defaultRule?.reward_type ?? shopRow.reward_type ?? "voucher_pct",
          rewardLabel:   defaultRule?.reward_label ?? shopRow.reward_label ?? null,
          rewardAmountEuros: defaultRule?.reward_amount_euros ?? shopRow.reward_amount_euros ?? null,
          rewardMinPurchaseEuros: defaultRule?.reward_min_purchase_euros ?? shopRow.reward_min_purchase_euros ?? null,
          headerBgColor: shopRow.email_header_bg_color ?? shopRow.wallet_bg_color ?? null,
          headerLogoUrl: shopRow.email_header_logo_url ?? shopRow.wallet_logo_url ?? null,
        }).catch(console.error);
      }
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
