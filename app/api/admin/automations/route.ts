import { NextRequest, NextResponse } from "next/server";
import { requireAdmin } from "@/lib/auth-guards";
import { getDb } from "@/lib/db/client";

/** GET /api/admin/automations — retourne la config + stats basiques */
export async function GET() {
  const { error: authError, ctx } = await requireAdmin();
  if (authError) return authError;
  const { shopId } = ctx!;

  const db = getDb(shopId);

  const shop = db.prepare(
    "SELECT name, shop_type, referral_enabled, referral_referrer_reward, referral_referee_reward FROM shops WHERE id = ? LIMIT 1"
  ).get(shopId) as {
    name: string | null;
    shop_type: string | null;
    referral_enabled: number;
    referral_referrer_reward: string | null;
    referral_referee_reward: string | null;
  } | undefined;

  const config = db.prepare("SELECT * FROM automation_configs WHERE shop_id = ? LIMIT 1").get(shopId);

  const startOfMonth = new Date();
  startOfMonth.setDate(1); startOfMonth.setHours(0, 0, 0, 0);
  const currentYear = new Date().getFullYear();
  const inactiveCutoff = new Date(Date.now() - 30 * 864e5).toISOString();
  const reengagementWindowStart = new Date(startOfMonth.getTime() - 14 * 864e5).toISOString();

  // Inactive customers (opted-in, visited at least once, last visit > 30 days ago)
  const inactiveCount = (db.prepare(
    "SELECT COUNT(*) as cnt FROM customers WHERE shop_id = ? AND opted_in = 1 AND unsubscribed_at IS NULL AND visit_count > 0 AND last_visit_at < ?"
  ).get(shopId, inactiveCutoff) as { cnt: number }).cnt;

  // Customers with birthdate stored as birth_month_day
  const withBirthdateCount = (db.prepare(
    "SELECT COUNT(*) as cnt FROM customers WHERE shop_id = ? AND birth_month_day IS NOT NULL"
  ).get(shopId) as { cnt: number }).cnt;

  // Customers with Apple or Google wallet push
  const pushSegmentCount = (db.prepare(
    "SELECT COUNT(*) as cnt FROM customers WHERE shop_id = ? AND opted_in = 1 AND unsubscribed_at IS NULL AND (apple_push_token IS NOT NULL OR google_wallet_object_id IS NOT NULL)"
  ).get(shopId) as { cnt: number }).cnt;

  // Reengagement sent this month
  const reengagementSentMonth = (db.prepare(
    "SELECT COUNT(*) as cnt FROM customers WHERE shop_id = ? AND reengagement_sent_at >= ?"
  ).get(shopId, startOfMonth.toISOString()) as { cnt: number }).cnt;

  // Birthdays sent this year
  const birthdaySentYear = (db.prepare(
    "SELECT COUNT(*) as cnt FROM customers WHERE shop_id = ? AND birthday_sent_year = ?"
  ).get(shopId, currentYear) as { cnt: number }).cnt;

  // Reward sent this month (vouchers with reward_email_sent_at — check via issued_at as fallback)
  const rewardUnlockedSentMonth = (db.prepare(
    "SELECT COUNT(*) as cnt FROM vouchers WHERE shop_id = ? AND issued_at >= ?"
  ).get(shopId, startOfMonth.toISOString()) as { cnt: number }).cnt;

  // Reengagement return rate
  const reengagedCustomers = db.prepare(
    "SELECT reengagement_sent_at, last_visit_at FROM customers WHERE shop_id = ? AND reengagement_sent_at >= ? AND last_visit_at IS NOT NULL"
  ).all(shopId, reengagementWindowStart) as Array<{ reengagement_sent_at: string; last_visit_at: string }>;

  const reengagementReturnedMonth = reengagedCustomers.filter((c) => {
    const sentAt  = new Date(c.reengagement_sent_at).getTime();
    const visitAt = new Date(c.last_visit_at).getTime();
    return visitAt >= sentAt && visitAt <= sentAt + 14 * 864e5;
  }).length;

  return NextResponse.json({
    config: config ?? null,
    shopName: shop?.name ?? "",
    shopType: shop?.shop_type ?? "retail",
    referral: {
      referral_enabled:         shop?.referral_enabled === 1,
      referral_referrer_reward: shop?.referral_referrer_reward ?? "",
      referral_referee_reward:  shop?.referral_referee_reward  ?? "",
    },
    stats: {
      inactiveCount,
      withBirthdateCount,
      pushSegmentCount,
      reengagementSentMonth,
      birthdaySentYear,
      rewardUnlockedSentMonth,
      reengagementReturnedMonth,
    },
  });
}

/** PUT /api/admin/automations — upsert config */
export async function PUT(request: NextRequest) {
  const { error: authError, ctx } = await requireAdmin();
  if (authError) return authError;
  const { shopId } = ctx!;

  const body = await request.json() as {
    reengagement_enabled?: boolean | number;
    reengagement_days?: number;
    reengagement_channel?: string;
    reengagement_subject?: string;
    reengagement_message?: string;
    birthday_enabled?: boolean | number;
    birthday_channel?: string;
    birthday_subject?: string;
    birthday_message?: string;
    birthday_reward_label?: string;
    offer_expiring_enabled?: boolean | number;
    offer_expiring_reminder_days?: number;
    offer_expiring_second_reminder?: number;
    offer_expiring_subject?: string;
    offer_expiring_message?: string;
    points_expiring_enabled?: boolean | number;
    points_expiring_warning_days?: number;
    points_expiring_subject?: string;
    points_expiring_message?: string;
    tier_almost_enabled?: boolean | number;
    tier_almost_threshold?: number;
    tier_almost_subject?: string;
    tier_almost_message?: string;
  };

  const db  = getDb(shopId);
  const now = new Date().toISOString();

  db.prepare(`
    INSERT OR REPLACE INTO automation_configs (
      shop_id,
      reengagement_enabled, reengagement_days, reengagement_channel, reengagement_subject, reengagement_message,
      birthday_enabled, birthday_channel, birthday_subject, birthday_message, birthday_reward_label,
      offer_expiring_enabled, offer_expiring_reminder_days, offer_expiring_second_reminder, offer_expiring_subject, offer_expiring_message,
      points_expiring_enabled, points_expiring_warning_days, points_expiring_subject, points_expiring_message,
      tier_almost_enabled, tier_almost_threshold, tier_almost_subject, tier_almost_message,
      updated_at
    ) VALUES (
      ?,
      ?, ?, ?, ?, ?,
      ?, ?, ?, ?, ?,
      ?, ?, ?, ?, ?,
      ?, ?, ?, ?,
      ?, ?, ?, ?,
      ?
    )
  `).run(
    shopId,
    body.reengagement_enabled ? 1 : 0,
    body.reengagement_days ?? 60,
    body.reengagement_channel ?? "email",
    body.reengagement_subject ?? "Vous nous manquez !",
    body.reengagement_message ?? "Cela fait un moment que nous ne vous avons pas vu(e).",
    body.birthday_enabled ? 1 : 0,
    body.birthday_channel ?? "email",
    body.birthday_subject ?? "Joyeux anniversaire !",
    body.birthday_message ?? "Nous vous souhaitons un merveilleux anniversaire.",
    body.birthday_reward_label ?? null,
    body.offer_expiring_enabled ? 1 : 0,
    body.offer_expiring_reminder_days ?? 7,
    body.offer_expiring_second_reminder ?? 2,
    body.offer_expiring_subject ?? "Plus que {days} jours — votre offre expire bientôt",
    body.offer_expiring_message ?? "Bonjour {firstName},\n\nVotre offre chez {shopName} arrive à expiration. Présentez cet email ou votre pass Wallet en caisse.",
    body.points_expiring_enabled ? 1 : 0,
    body.points_expiring_warning_days ?? 30,
    body.points_expiring_subject ?? "{firstName}, vos {points} points expirent dans {days} jours",
    body.points_expiring_message ?? "Bonjour {firstName},\n\nVos {points} points de fidélité chez {shopName} arrivent à expiration.",
    body.tier_almost_enabled ? 1 : 0,
    body.tier_almost_threshold ?? 20,
    body.tier_almost_subject ?? "{firstName}, il vous manque {remaining} points pour votre prochaine récompense",
    body.tier_almost_message ?? "Bonjour {firstName},\n\nVous êtes si proche de votre prochaine récompense chez {shopName} !",
    now
  );

  const saved = db.prepare("SELECT * FROM automation_configs WHERE shop_id = ? LIMIT 1").get(shopId);
  return NextResponse.json(saved);
}
