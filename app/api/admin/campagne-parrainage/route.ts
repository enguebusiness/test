import { NextRequest, NextResponse } from "next/server";
import { requireAdmin } from "@/lib/auth-guards";
import { getDb } from "@/lib/db/client";
import { shopKey, decryptRow } from "@/lib/db/crypto";
import { sendReferralInviteEmail } from "@/lib/email/resend";
import { randomBytes, createHash } from "crypto";

function opaqueId() {
  return createHash("md5").update(randomBytes(16)).digest("hex");
}

/** Génère un code unique alphanumérique de 8 caractères */
function genCode(): string {
  const chars = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789";
  let code = "";
  for (let i = 0; i < 8; i++) code += chars[Math.floor(Math.random() * chars.length)];
  return code;
}

/** GET — stats + liste des codes existants */
export async function GET(_req: NextRequest) {
  const { error: authError, ctx } = await requireAdmin();
  if (authError) return authError;
  const { shopId } = ctx!;

  const db = getDb(shopId);
  const key = shopKey(shopId);

  // Récompenses configurées
  const shopRow = db
    .prepare("SELECT referral_referrer_reward, referral_referee_reward FROM shops WHERE id = ?")
    .get(shopId) as any;

  // Nombre de clients éligibles (3+ visites, opted_in)
  const eligibleRow = db
    .prepare(
      "SELECT COUNT(*) as count FROM customers WHERE shop_id = ? AND opted_in = 1 AND unsubscribed_at IS NULL AND email IS NOT NULL AND visit_count >= 3"
    )
    .get(shopId) as any;

  // Codes existants avec stats de conversion
  const codesRaw = db
    .prepare(
      `SELECT rc.id, rc.code, rc.sent_at, rc.created_at,
              c.id as c_id, c.first_name as c_first_name, c.last_name as c_last_name, c.email as c_email,
              (SELECT COUNT(*) FROM referral_conversions rv WHERE rv.referral_code_id = rc.id) as conversions
       FROM referral_codes rc
       LEFT JOIN customers c ON c.id = rc.customer_id
       WHERE rc.shop_id = ?
       ORDER BY rc.created_at DESC
       LIMIT 200`
    )
    .all(shopId) as any[];

  const codes = codesRaw.map((r) => {
    const customer = decryptRow(
      { id: r.c_id, first_name: r.c_first_name, last_name: r.c_last_name, email: r.c_email },
      key,
      ["first_name", "last_name", "email"]
    );
    return {
      id: r.id,
      code: r.code,
      sent_at: r.sent_at,
      customer,
      conversions: r.conversions ?? 0,
    };
  });

  const totalSent = codes.filter((c) => c.sent_at).length;
  const totalConversions = codes.reduce((acc, c) => acc + c.conversions, 0);

  return NextResponse.json({
    eligible: eligibleRow?.count ?? 0,
    totalSent,
    totalConversions,
    referrerReward: shopRow?.referral_referrer_reward ?? null,
    refereeReward: shopRow?.referral_referee_reward ?? null,
    codes,
  });
}

/** POST — lancer la campagne (génère codes + envoie emails) */
export async function POST(request: NextRequest) {
  const { error: authError, ctx } = await requireAdmin();
  if (authError) return authError;
  const { shopId } = ctx!;

  const { rewardDescription, filleuleReward, minVisits = 3, onlyNew = false } =
    await request.json() as {
      rewardDescription: string;
      filleuleReward?: string | null;
      minVisits?: number;
      onlyNew?: boolean;
    };

  if (!rewardDescription?.trim()) {
    return NextResponse.json({ error: "rewardDescription requis" }, { status: 400 });
  }

  const db = getDb(shopId);
  const key = shopKey(shopId);

  // Persister la récompense filleule dans la boutique si fournie
  if (filleuleReward !== undefined) {
    db.prepare("UPDATE shops SET referral_referee_reward = ? WHERE id = ?").run(
      filleuleReward || null,
      shopId
    );
  }

  // Shop info
  const shopRaw = db.prepare("SELECT name, slug FROM shops WHERE id = ?").get(shopId) as any;
  const shopName = shopRaw?.name ?? "Votre boutique";
  const shopSlug = shopRaw?.slug ?? "";
  const appUrl = process.env.NEXT_PUBLIC_APP_URL
    ?? (process.env.VERCEL_URL ? `https://${process.env.VERCEL_URL}` : "https://app.hooklab.fr");

  // Clients éligibles
  const rawCustomers = db
    .prepare(
      `SELECT id, first_name, last_name, email FROM customers
       WHERE shop_id = ? AND opted_in = 1 AND unsubscribed_at IS NULL
       AND email IS NOT NULL AND visit_count >= ?
       LIMIT 1000`
    )
    .all(shopId, minVisits) as any[];

  if (!rawCustomers.length) {
    return NextResponse.json({ sent: 0, message: "Aucun client éligible" });
  }

  const customers = rawCustomers.map((c) => decryptRow(c, key, ["first_name", "last_name", "email"]));

  // Codes déjà existants
  const existingCodes = db
    .prepare("SELECT customer_id, code, sent_at FROM referral_codes WHERE shop_id = ?")
    .all(shopId) as any[];

  const existingMap = new Map<string, { code: string; sentAt: string | null }>(
    existingCodes.map((r: any) => [r.customer_id, { code: r.code, sentAt: r.sent_at }])
  );

  const insertCode = db.prepare(
    "INSERT INTO referral_codes (id, shop_id, customer_id, code, created_at) VALUES (?, ?, ?, ?, ?)"
  );
  const markSent = db.prepare(
    "UPDATE referral_codes SET sent_at = ? WHERE shop_id = ? AND customer_id = ?"
  );

  let sent = 0;
  const errors: string[] = [];

  for (const customer of customers) {
    if (onlyNew && existingMap.get(customer.id)?.sentAt) continue;

    let code = existingMap.get(customer.id)?.code;
    if (!code) {
      // Génère un code unique (retry si collision)
      let attempts = 0;
      do {
        code = genCode();
        attempts++;
        const exists = db
          .prepare("SELECT id FROM referral_codes WHERE code = ?")
          .get(code);
        if (!exists) break;
      } while (attempts < 5);

      try {
        insertCode.run(opaqueId(), shopId, customer.id, code, new Date().toISOString());
      } catch {
        errors.push(customer.email!);
        continue;
      }
    }

    const referralUrl = `${appUrl}/book/${shopSlug}?ref=${code}`;

    try {
      await sendReferralInviteEmail({
        to:                customer.email!,
        firstName:         customer.first_name ?? "Cliente",
        shopName,
        referralUrl,
        rewardDescription,
      });

      markSent.run(new Date().toISOString(), shopId, customer.id);
      sent++;
    } catch (e) {
      console.error("[campagne-parrainage] email error:", e);
      errors.push(customer.email!);
    }
  }

  return NextResponse.json({ sent, errors: errors.length, total: customers.length });
}
