import { NextRequest, NextResponse } from "next/server";
import { requireAuth } from "@/lib/auth-guards";
import { getDb } from "@/lib/db/client";
import { shopKey, encrypt, decryptRow } from "@/lib/db/crypto";
import { sendWelcomeEmail } from "@/lib/email/resend";
import { signOptinToken } from "@/lib/utils";
import { logAdminAction } from "@/lib/audit";
import { rateLimitRegister } from "@/lib/rate-limit";
import { randomBytes, createHash } from "crypto";

const PII = ["email", "first_name", "last_name", "phone"] as const;

function opaqueId() {
  return createHash("md5").update(randomBytes(16)).digest("hex");
}

export async function POST(request: NextRequest) {
  try {
    const body = await request.json();
    const {
      firstName, lastName, email, phone, phoneNormalized,
      smsOptedIn = false, marketingAccepted = false, birthMonthDay,
    } = body;

    if (!email) {
      return NextResponse.json({ error: "Email requis" }, { status: 400 });
    }

    const { error: authError, ctx } = await requireAuth();
    if (authError) return authError;
    const { shopId, userId } = ctx!;

    // Rate limit : max 20 inscriptions par boutique par heure
    const rl = rateLimitRegister(shopId);
    if (!rl.allowed) {
      return NextResponse.json(
        { error: "Trop d'inscriptions en peu de temps. Réessayez dans une heure." },
        { status: 429 }
      );
    }

    const db  = getDb(shopId);
    const key = shopKey(shopId);

    // Récupération de la boutique
    const shop = db.prepare("SELECT * FROM shops WHERE id = ?").get(shopId) as any;
    if (!shop) {
      return NextResponse.json({ error: "Boutique introuvable" }, { status: 404 });
    }

    const normalizedEmail = email.toLowerCase().trim();
    const encEmail     = encrypt(normalizedEmail, key);
    const encFirstName = firstName?.trim() ? encrypt(firstName.trim(), key) : null;
    const encLastName  = lastName?.trim()  ? encrypt(lastName.trim(), key)  : null;
    const encPhone     = phone?.trim()     ? encrypt(phone.trim(), key)     : null;

    // Upsert client (ON CONFLICT shop_id, email)
    const existing = db.prepare(
      "SELECT * FROM customers WHERE shop_id = ? AND email = ?"
    ).get(shopId, encEmail) as any;

    let customer: any;

    if (existing) {
      // Mise à jour
      const updates: string[] = [];
      const vals: unknown[]   = [];
      if (encFirstName !== null) { updates.push("first_name = ?"); vals.push(encFirstName); }
      if (encLastName  !== null) { updates.push("last_name = ?");  vals.push(encLastName); }
      if (encPhone     !== null) { updates.push("phone = ?");      vals.push(encPhone); }
      if (phoneNormalized)       { updates.push("phone_normalized = ?"); vals.push(phoneNormalized); }
      updates.push("marketing_accepted = ?"); vals.push(marketingAccepted ? 1 : 0);
      if (marketingAccepted)     { updates.push("opted_in = 1"); }
      if (smsOptedIn && phoneNormalized) {
        updates.push("sms_opted_in = 1");
        updates.push("sms_opted_in_at = ?"); vals.push(new Date().toISOString());
      }
      if (birthMonthDay && /^\d{2}-\d{2}$/.test(birthMonthDay)) {
        updates.push("birth_month_day = ?"); vals.push(birthMonthDay);
      }
      if (updates.length > 0) {
        db.prepare(`UPDATE customers SET ${updates.join(", ")} WHERE id = ?`)
          .run(...vals, existing.id);
      }
      customer = db.prepare("SELECT * FROM customers WHERE id = ?").get(existing.id) as any;
    } else {
      // Insertion
      const id = opaqueId();
      const now = new Date().toISOString();
      db.prepare(`
        INSERT INTO customers (
          id, shop_id, email, first_name, last_name, phone, phone_normalized,
          marketing_accepted, opted_in, sms_opted_in, sms_opted_in_at, birth_month_day, created_at
        ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
      `).run(
        id, shopId, encEmail, encFirstName, encLastName, encPhone,
        phoneNormalized ?? null,
        marketingAccepted ? 1 : 0,
        marketingAccepted ? 1 : 0,
        smsOptedIn && phoneNormalized ? 1 : 0,
        smsOptedIn && phoneNormalized ? now : null,
        birthMonthDay && /^\d{2}-\d{2}$/.test(birthMonthDay) ? birthMonthDay : null,
        now,
      );
      customer = db.prepare("SELECT * FROM customers WHERE id = ?").get(id) as any;
    }

    // Déchiffrer pour usage local (email, name)
    const decCustomer = decryptRow(customer, key, PII as unknown as (keyof typeof customer)[]);

    // Génération du token opt-in HMAC signé
    const optinToken = await signOptinToken(
      shopId,
      decCustomer.email,
      process.env.OPTIN_SECRET ?? ""
    );

    logAdminAction({
      shopId,
      userId,
      userRole: "seller",
      action: "customer.register",
      resourceType: "customer",
      resourceId: customer.id,
      metadata: { email: decCustomer.email, name: `${decCustomer.last_name ?? ""} ${decCustomer.first_name ?? ""}`.trim() },
      ip: request.headers.get("x-forwarded-for")?.split(",")[0].trim() ?? undefined,
    });

    // Envoi de l'email de bienvenue (non-bloquant) — pas pour les salons de toilettage
    if (shop.shop_type === "grooming") {
      return NextResponse.json({ customerId: customer.id });
    }

    sendWelcomeEmail({
      to: decCustomer.email,
      firstName: decCustomer.first_name ?? "",
      shopName: shop.name,
      shopId,
      optinToken,
      appUrl: process.env.NEXT_PUBLIC_APP_URL ?? "",
      visitThreshold: shop.visit_reward_threshold ?? 10,
      discountPct: shop.visit_reward_discount_pct ?? 20,
      headerBgColor: shop.email_header_bg_color ?? shop.wallet_bg_color ?? null,
      headerLogoUrl: shop.email_header_logo_url ?? shop.wallet_logo_url ?? null,
      rewardType: shop.reward_type ?? "voucher_pct",
      rewardLabel: shop.reward_label ?? null,
      rewardAmountEuros: shop.reward_amount_euros ?? null,
      rewardMinPurchaseEuros: shop.reward_min_purchase_euros ?? null,
    }).catch(console.error);

    return NextResponse.json({ customerId: customer.id });
  } catch (error) {
    console.error("[POST /api/customers/register]", error);
    return NextResponse.json({ error: "Erreur serveur" }, { status: 500 });
  }
}
