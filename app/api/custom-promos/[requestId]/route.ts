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

export async function PATCH(
  request: NextRequest,
  { params }: { params: Promise<{ requestId: string }> }
) {
  const { requestId } = await params;

  const { error: authError, ctx } = await requireAdmin();
  if (authError) return authError;
  const { shopId, userId } = ctx!;

  try {
    const body = await request.json();
    const { action, rewardType, discountPct, rewardLabel, triggerType, triggerAtVisit } = body;

    if (!["approve", "reject"].includes(action)) {
      return NextResponse.json({ error: "Action invalide" }, { status: 400 });
    }

    const db  = getDb(shopId);
    const key = shopKey(shopId);

    const reqRow = db
      .prepare(
        "SELECT * FROM custom_promo_requests WHERE id = ? AND shop_id = ? AND status = 'pending' LIMIT 1"
      )
      .get(requestId, shopId) as any;

    if (!reqRow) return NextResponse.json({ error: "Demande introuvable" }, { status: 404 });

    const now = new Date().toISOString();

    if (action === "reject") {
      db.prepare(
        "UPDATE custom_promo_requests SET status = 'rejected', reviewed_at = ?, reviewed_by = ? WHERE id = ?"
      ).run(now, userId, requestId);
      return NextResponse.json({ success: true });
    }

    // Approve
    if (!rewardType) {
      return NextResponse.json({ error: "rewardType requis pour approuver" }, { status: 400 });
    }

    const isTriggerNow = triggerType !== "at_visit";

    db.prepare(
      `UPDATE custom_promo_requests
       SET status = ?, reward_type = ?, discount_pct = ?, reward_label = ?, trigger_type = ?, trigger_at_visit = ?, reviewed_at = ?, reviewed_by = ?
       WHERE id = ?`
    ).run(
      isTriggerNow ? "sent" : "approved",
      rewardType,
      discountPct ?? 0,
      rewardLabel ?? null,
      triggerType ?? "now",
      triggerAtVisit ?? null,
      now,
      userId,
      requestId
    );

    if (isTriggerNow) {
      const shopRow = db.prepare("SELECT * FROM shops WHERE id = ? LIMIT 1").get(shopId) as any;
      const customerRaw = db
        .prepare("SELECT * FROM customers WHERE id = ? AND shop_id = ? LIMIT 1")
        .get(reqRow.customer_id, shopId) as any;

      await issueVoucher(db, key, shopRow, customerRaw, {
        shop_id:          shopId,
        customer_id:      reqRow.customer_id,
        reward_type:      rewardType,
        discount_pct:     discountPct ?? 0,
        reward_label:     rewardLabel ?? null,
        trigger_at_visit: null,
      });
    }

    return NextResponse.json({ success: true });
  } catch (e) {
    console.error("[PATCH /api/custom-promos/[requestId]]", e);
    return NextResponse.json({ error: "Erreur serveur" }, { status: 500 });
  }
}
