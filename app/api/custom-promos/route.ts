import { NextRequest, NextResponse } from "next/server";
import { requireAdmin } from "@/lib/auth-guards";
import { getDb } from "@/lib/db/client";
import { shopKey, decryptRow } from "@/lib/db/crypto";
import { randomBytes, createHash } from "crypto";
import { signOptinToken } from "@/lib/utils";
import { sendVoucherEmail } from "@/lib/email/resend";
import { updateGoogleWalletPoints } from "@/lib/wallet/google";

function opaqueId() {
  return createHash("md5").update(randomBytes(16)).digest("hex");
}

async function issueVoucher(
  db: ReturnType<typeof getDb>,
  key: ReturnType<typeof shopKey>,
  shopRow: any,
  customerRaw: any,
  promo: {
    shop_id: string;
    customer_id: string;
    reward_type?: string | null;
    discount_pct?: number | null;
    reward_label?: string | null;
    trigger_at_visit?: number | null;
  }
) {
  const customer  = decryptRow(customerRaw, key, ["first_name", "last_name", "email", "phone"]);
  const expiresAt = new Date(Date.now() + 365 * 86_400_000).toISOString();
  const voucherId = opaqueId();
  const code      = randomBytes(4).toString("hex").toUpperCase();
  const now       = new Date().toISOString();

  db.prepare(
    `INSERT INTO vouchers (id, shop_id, customer_id, code, discount_pct, reward_label, expires_at, source, created_at)
     VALUES (?, ?, ?, ?, ?, ?, ?, 'manual', ?)`
  ).run(
    voucherId,
    promo.shop_id,
    promo.customer_id,
    code,
    promo.discount_pct ?? 0,
    promo.reward_label ?? null,
    expiresAt,
    now
  );

  const voucher = db.prepare("SELECT * FROM vouchers WHERE id = ?").get(voucherId) as any;
  if (!voucher) return null;

  if (customer.opted_in && !customer.unsubscribed_at) {
    const unsubToken = await signOptinToken(
      promo.shop_id,
      customer.email,
      process.env.OPTIN_SECRET ?? ""
    );
    sendVoucherEmail({
      to:               customer.email,
      firstName:        customer.first_name ?? "",
      shopName:         shopRow.name,
      voucherCode:      voucher.code,
      discountPct:      voucher.discount_pct,
      expiresAt:        voucher.expires_at,
      unsubscribeToken: unsubToken,
      appUrl:           process.env.NEXT_PUBLIC_APP_URL ?? "",
      rewardType:       ((promo.discount_pct ?? 0) > 0 ? "voucher_pct" : "gift") as "voucher_pct" | "gift",
      rewardLabel:      promo.reward_label ?? null,
      visitThreshold:   promo.trigger_at_visit ?? shopRow.visit_reward_threshold ?? 10,
      headerBgColor:    shopRow.email_header_bg_color ?? shopRow.wallet_bg_color ?? null,
      headerLogoUrl:    shopRow.email_header_logo_url ?? shopRow.wallet_logo_url ?? null,
    }).catch(console.error);
  }

  if (customer.google_wallet_object_id) {
    updateGoogleWalletPoints(
      promo.customer_id,
      promo.shop_id,
      customer.visit_count,
      shopRow.visit_reward_threshold
    ).catch(console.error);
  }

  return voucher;
}

// GET /api/custom-promos?status=pending|approved|all
export async function GET(request: NextRequest) {
  const { error: authError, ctx } = await requireAdmin();
  if (authError) return authError;
  const { shopId } = ctx!;

  const db  = getDb(shopId);
  const key = shopKey(shopId);

  const status = new URL(request.url).searchParams.get("status") ?? "pending";

  let sql  = "SELECT * FROM custom_promo_requests WHERE shop_id = ? ORDER BY created_at DESC";
  const args: unknown[] = [shopId];
  if (status !== "all") {
    sql  = "SELECT * FROM custom_promo_requests WHERE shop_id = ? AND status = ? ORDER BY created_at DESC";
    args.push(status);
  }

  const rows = db.prepare(sql).all(...args) as any[];

  // Enrich with customer (PII)
  const customerIds = [...new Set(rows.map((r) => r.customer_id).filter(Boolean))] as string[];
  const customerMap: Record<string, any> = {};
  if (customerIds.length > 0) {
    const ph = customerIds.map(() => "?").join(",");
    const custRows = db
      .prepare(`SELECT id, first_name, last_name, email, visit_count FROM customers WHERE id IN (${ph}) AND shop_id = ?`)
      .all(...customerIds, shopId) as any[];
    for (const c of custRows) {
      customerMap[c.id] = decryptRow(c, key, ["first_name", "last_name", "email"]);
    }
  }

  const data = rows.map((r) => ({
    ...r,
    customer: r.customer_id ? (customerMap[r.customer_id] ?? null) : null,
  }));

  return NextResponse.json(data);
}

// POST /api/custom-promos — création directe par l'admin
export async function POST(request: NextRequest) {
  const { error: authError, ctx } = await requireAdmin();
  if (authError) return authError;
  const { shopId, userId } = ctx!;

  try {
    const body = await request.json();
    const { customerId, rewardType, discountPct, rewardLabel, triggerType, triggerAtVisit } = body;

    if (!customerId || !rewardType) {
      return NextResponse.json({ error: "customerId et rewardType requis" }, { status: 400 });
    }

    const db  = getDb(shopId);
    const key = shopKey(shopId);

    const customerRaw = db
      .prepare("SELECT * FROM customers WHERE id = ? AND shop_id = ? LIMIT 1")
      .get(customerId, shopId) as any;
    if (!customerRaw) return NextResponse.json({ error: "Client introuvable" }, { status: 404 });

    const shopRow = db
      .prepare("SELECT * FROM shops WHERE id = ? LIMIT 1")
      .get(shopId) as any;
    if (!shopRow) return NextResponse.json({ error: "Boutique introuvable" }, { status: 404 });

    const isTriggerNow = triggerType !== "at_visit";
    const now          = new Date().toISOString();
    const reqId        = opaqueId();

    db.prepare(
      `INSERT INTO custom_promo_requests
         (id, shop_id, customer_id, requested_by, status, reward_type, discount_pct, reward_label, trigger_type, trigger_at_visit, reviewed_by, reviewed_at, created_at)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`
    ).run(
      reqId, shopId, customerId, userId,
      isTriggerNow ? "sent" : "approved",
      rewardType,
      discountPct ?? 0,
      rewardLabel ?? null,
      triggerType ?? "now",
      triggerAtVisit ?? null,
      userId,
      now, now
    );

    if (isTriggerNow) {
      await issueVoucher(db, key, shopRow, customerRaw, {
        shop_id:          shopId,
        customer_id:      customerId,
        reward_type:      rewardType,
        discount_pct:     discountPct ?? 0,
        reward_label:     rewardLabel ?? null,
        trigger_at_visit: null,
      });
    }

    return NextResponse.json({ success: true, id: reqId });
  } catch (e) {
    console.error("[POST /api/custom-promos]", e);
    return NextResponse.json({ error: "Erreur serveur" }, { status: 500 });
  }
}
