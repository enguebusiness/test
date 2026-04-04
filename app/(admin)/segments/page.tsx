import { redirect } from "next/navigation";
import Link from "next/link";
import type { Metadata } from "next";
import { getSupabaseServerClient, getShopId } from "@/lib/supabase/server";
import { getSupabaseAdminClient } from "@/lib/supabase/admin";
import { PageWrapper } from "@/components/ui/PageWrapper";
import { SEGMENT_DEFS, GROUP_META, type SegmentGroup } from "./segment-definitions";

export const metadata: Metadata = { title: "Segments" };
export const dynamic = "force-dynamic";

const T = { text: "#1C1C1E", textTer: "#8E8E93", accent: "#5865F2" };

export default async function SegmentsPage() {
  const supabase = await getSupabaseServerClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (user?.app_metadata?.role !== "admin") redirect("/admin/dashboard");

  const shopId = await getShopId();
  if (!shopId) return null;

  const admin = getSupabaseAdminClient();

  const now = Date.now();
  const d7   = new Date(now - 7   * 86_400_000).toISOString();
  const d30  = new Date(now - 30  * 86_400_000).toISOString();
  const d45  = new Date(now - 45  * 86_400_000).toISOString();
  const d60  = new Date(now - 60  * 86_400_000).toISOString();
  const d90  = new Date(now - 90  * 86_400_000).toISOString();
  const d120 = new Date(now - 120 * 86_400_000).toISOString();
  const d180 = new Date(now - 180 * 86_400_000).toISOString();

  // Birthday: next 7 days as MM-DD strings
  const upcomingBirthdays: string[] = [];
  for (let i = 0; i < 7; i++) {
    const d = new Date(now + i * 86_400_000);
    upcomingBirthdays.push(
      `${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`
    );
  }

  // Minimum loyalty reward threshold for "Proches du Graal"
  const { data: rewardData } = await (admin as any)
    .from("loyalty_rewards")
    .select("points_cost")
    .eq("shop_id", shopId)
    .eq("active", true)
    .order("points_cost", { ascending: true })
    .limit(1);
  const minRewardCost: number = (rewardData?.[0] as any)?.points_cost ?? 0;
  const graalThreshold = minRewardCost > 0 ? Math.floor(minRewardCost * 0.8) : null;

  const base = () => (admin as any)
    .from("customers")
    .select("id", { count: "exact", head: true })
    .eq("shop_id", shopId)
    .eq("opted_in", true)
    .is("unsubscribed_at", null);

  // Run all count queries in parallel
  const [
    championsRes, actifsRes, nouveauxRes, aRisqueRes,
    fantomesRes, aRelancerRes, perdusRes,
    prochesGraalRes, anniversaireRes, sansWalletRes,
    totalRes,
  ] = await Promise.all([
    base().gte("last_visit_at", d30).gte("visit_count", 5),
    base().gte("last_visit_at", d60).gte("visit_count", 3),
    base().gte("created_at", d30),
    base().gte("visit_count", 3).lt("last_visit_at", d60).gte("last_visit_at", d90),
    base().eq("visit_count", 1).lt("last_visit_at", d180),
    base().lt("last_visit_at", d45).gte("last_visit_at", d120),
    base().lt("last_visit_at", d120),
    graalThreshold !== null
      ? base().gte("points_balance", graalThreshold).lt("points_balance", minRewardCost)
      : Promise.resolve({ count: 0 }),
    base().in("birth_month_day", upcomingBirthdays),
    (admin as any)
      .from("customers")
      .select("id", { count: "exact", head: true })
      .eq("shop_id", shopId)
      .eq("opted_in", true)
      .is("unsubscribed_at", null)
      .is("apple_push_token", null)
      .is("google_wallet_object_id", null),
    (admin as any)
      .from("customers")
      .select("id", { count: "exact", head: true })
      .eq("shop_id", shopId),
  ]);

  const counts: Record<string, number> = {
    champions:              championsRes.count   ?? 0,
    actifs:                 actifsRes.count      ?? 0,
    nouveaux:               nouveauxRes.count    ?? 0,
    a_risque:               aRisqueRes.count     ?? 0,
    fantomes:               fantomesRes.count    ?? 0,
    a_relancer:             aRelancerRes.count   ?? 0,
    perdus:                 perdusRes.count      ?? 0,
    proches_graal:          prochesGraalRes.count ?? 0,
    anniversaire_imminent:  anniversaireRes.count ?? 0,
    sans_wallet:            sansWalletRes.count  ?? 0,
  };

  const total = (totalRes as any).count ?? 0;

  const groups: SegmentGroup[] = ["rfm", "fidelite", "engagement"];

  return (
    <PageWrapper className="max-w-2xl space-y-8">
      <div>
        <h1 className="text-2xl font-bold" style={{ color: T.text }}>Segments</h1>
        <p className="mt-1 text-sm" style={{ color: T.textTer }}>
          Groupes dynamiques · {total} client{total !== 1 ? "s" : ""} au total
        </p>
      </div>

      {groups.map(group => {
        const segs = SEGMENT_DEFS.filter(s => s.group === group);
        const meta = GROUP_META[group];
        return (
          <div key={group}>
            <div className="mb-3">
              <p className="text-xs font-bold tracking-wide uppercase" style={{ color: T.textTer }}>
                {meta.label}
              </p>
              <p className="text-xs mt-0.5" style={{ color: "#AEAEB2" }}>{meta.description}</p>
            </div>
            <div className="space-y-2">
              {segs.map(seg => {
                const count = counts[seg.id] ?? 0;
                return (
                  <div
                    key={seg.id}
                    className="flex items-center justify-between rounded-2xl px-5 py-3.5"
                    style={{ background: "#FFFFFF", border: "1px solid #E5E5EA" }}
                  >
                    <div className="flex items-center gap-4 min-w-0">
                      <span className="text-xl shrink-0">{seg.icon}</span>
                      <div className="min-w-0">
                        <p className="text-sm font-semibold" style={{ color: T.text }}>{seg.label}</p>
                        <p className="text-xs mt-0.5" style={{ color: T.textTer }}>{seg.description}</p>
                      </div>
                    </div>
                    <div className="flex items-center gap-3 shrink-0">
                      <div className="text-right">
                        <p className="text-lg font-bold tabular-nums" style={{ color: count > 0 ? T.text : "#AEAEB2" }}>
                          {count}
                        </p>
                        <p className="text-[10px]" style={{ color: T.textTer }}>clients</p>
                      </div>
                      {count > 0 && (
                        <Link
                          href="/admin/campagnes"
                          className="flex items-center rounded-xl px-3 py-1.5 text-xs font-semibold transition-all hover:opacity-80"
                          style={{ background: "#EEF0FF", color: T.accent }}
                        >
                          Campagne →
                        </Link>
                      )}
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        );
      })}
    </PageWrapper>
  );
}
