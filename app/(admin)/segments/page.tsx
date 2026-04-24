import { redirect } from "next/navigation";
import type { Metadata } from "next";
import { cookies } from "next/headers";
import { verifySession } from "@/lib/db/auth";
import { getDb } from "@/lib/db/client";
import { PageWrapper } from "@/components/ui/PageWrapper";
import { SegmentsClient } from "./SegmentsClient";
import type { CustomSegmentDef } from "./segment-definitions";

export const metadata: Metadata = { title: "Segments" };
export const dynamic = "force-dynamic";

export default async function SegmentsPage() {
  const jar = await cookies();
  const token = jar.get("admin_session")?.value;
  if (!token) redirect("/login");
  const session = await verifySession(token);
  if (!session) redirect("/login");
  const { shopId } = session;

  // Admin-only
  const db = getDb(shopId);
  const adminUser = db.prepare("SELECT id FROM admin_users WHERE id=? AND shop_id=?").get(session.userId, shopId);
  if (!adminUser) redirect("/admin/dashboard");

  const now = Date.now();
  const d30  = new Date(now - 30  * 86_400_000).toISOString();
  const d45  = new Date(now - 45  * 86_400_000).toISOString();
  const d60  = new Date(now - 60  * 86_400_000).toISOString();
  const d90  = new Date(now - 90  * 86_400_000).toISOString();
  const d120 = new Date(now - 120 * 86_400_000).toISOString();
  const d180 = new Date(now - 180 * 86_400_000).toISOString();

  const upcomingBirthdays: string[] = [];
  for (let i = 0; i < 7; i++) {
    const d = new Date(now + i * 86_400_000);
    upcomingBirthdays.push(
      `${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`
    );
  }

  const rewardRow = db.prepare(
    "SELECT points_cost FROM loyalty_rewards WHERE shop_id=? AND active=1 ORDER BY points_cost ASC LIMIT 1"
  ).get(shopId) as { points_cost: number } | undefined;
  const minRewardCost: number = rewardRow?.points_cost ?? 0;
  const graalThreshold = minRewardCost > 0 ? Math.floor(minRewardCost * 0.8) : null;

  // Helper: count opted-in, non-unsubscribed customers matching extra SQL
  const baseCount = (extraSql: string, ...args: unknown[]): number => {
    const row = db.prepare(
      `SELECT COUNT(*) as cnt FROM customers WHERE shop_id=? AND opted_in=1 AND unsubscribed_at IS NULL ${extraSql}`
    ).get(shopId, ...args) as { cnt: number };
    return row?.cnt ?? 0;
  };

  const birthdayPlaceholders = upcomingBirthdays.map(() => "?").join(",");

  const championsCount    = baseCount("AND last_visit_at>=? AND visit_count>=5", d30);
  const actifsCount       = baseCount("AND last_visit_at>=? AND visit_count>=3", d60);
  const nouveauxCount     = baseCount("AND created_at>=?", d30);
  const aRisqueCount      = baseCount("AND visit_count>=3 AND last_visit_at<? AND last_visit_at>=?", d60, d90);
  const fantomesCount     = baseCount("AND visit_count=1 AND last_visit_at<?", d180);
  const aRelancerCount    = baseCount("AND last_visit_at<? AND last_visit_at>=?", d45, d120);
  const perdusCount       = baseCount("AND last_visit_at<?", d120);
  const prochesGraalCount = graalThreshold !== null
    ? baseCount("AND points_balance>=? AND points_balance<?", graalThreshold, minRewardCost)
    : 0;
  const anniversaireCount = upcomingBirthdays.length > 0
    ? baseCount(`AND birth_month_day IN (${birthdayPlaceholders})`, ...upcomingBirthdays)
    : 0;

  // sans_wallet: opted_in, no push token and no google wallet
  const sansWalletRow = db.prepare(
    "SELECT COUNT(*) as cnt FROM customers WHERE shop_id=? AND opted_in=1 AND unsubscribed_at IS NULL AND apple_push_token IS NULL AND google_wallet_object_id IS NULL"
  ).get(shopId) as { cnt: number };
  const sansWalletCount = sansWalletRow?.cnt ?? 0;

  const totalRow = db.prepare(
    "SELECT COUNT(*) as cnt FROM customers WHERE shop_id=?"
  ).get(shopId) as { cnt: number };
  const total = totalRow?.cnt ?? 0;

  // custom_segments from shops JSON column
  const shopRow = db.prepare("SELECT custom_segments FROM shops WHERE id=?").get(shopId) as { custom_segments?: string | null } | null;
  let customSegments: CustomSegmentDef[] = [];
  if (shopRow?.custom_segments) {
    try { customSegments = JSON.parse(shopRow.custom_segments); } catch { customSegments = []; }
  }

  const counts: Record<string, number> = {
    champions:             championsCount,
    actifs:                actifsCount,
    nouveaux:              nouveauxCount,
    a_risque:              aRisqueCount,
    fantomes:              fantomesCount,
    a_relancer:            aRelancerCount,
    perdus:                perdusCount,
    proches_graal:         prochesGraalCount,
    anniversaire_imminent: anniversaireCount,
    sans_wallet:           sansWalletCount,
  };

  return (
    <PageWrapper className="max-w-2xl">
      <SegmentsClient
        counts={counts}
        total={total}
        initialCustomSegments={customSegments}
      />
    </PageWrapper>
  );
}
