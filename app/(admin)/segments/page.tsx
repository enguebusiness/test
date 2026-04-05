import { redirect } from "next/navigation";
import type { Metadata } from "next";
import { getSupabaseServerClient, getShopId } from "@/lib/supabase/server";
import { getSupabaseAdminClient } from "@/lib/supabase/admin";
import { PageWrapper } from "@/components/ui/PageWrapper";
import { SegmentsClient } from "./SegmentsClient";
import type { CustomSegmentDef } from "./segment-definitions";

export const metadata: Metadata = { title: "Segments" };
export const dynamic = "force-dynamic";

export default async function SegmentsPage() {
  const supabase = await getSupabaseServerClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (user?.app_metadata?.role !== "admin") redirect("/admin/dashboard");

  const shopId = await getShopId();
  if (!shopId) return null;

  const admin = getSupabaseAdminClient();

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

  const [
    championsRes, actifsRes, nouveauxRes, aRisqueRes,
    fantomesRes, aRelancerRes, perdusRes,
    prochesGraalRes, anniversaireRes, sansWalletRes,
    totalRes, shopRes,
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
      .eq("shop_id", shopId).eq("opted_in", true).is("unsubscribed_at", null)
      .is("apple_push_token", null).is("google_wallet_object_id", null),
    (admin as any).from("customers").select("id", { count: "exact", head: true }).eq("shop_id", shopId),
    (admin as any).from("shops").select("custom_segments").eq("id", shopId).single(),
  ]);

  const counts: Record<string, number> = {
    champions:             championsRes.count   ?? 0,
    actifs:                actifsRes.count      ?? 0,
    nouveaux:              nouveauxRes.count    ?? 0,
    a_risque:              aRisqueRes.count     ?? 0,
    fantomes:              fantomesRes.count    ?? 0,
    a_relancer:            aRelancerRes.count   ?? 0,
    perdus:                perdusRes.count      ?? 0,
    proches_graal:         prochesGraalRes.count ?? 0,
    anniversaire_imminent: anniversaireRes.count ?? 0,
    sans_wallet:           sansWalletRes.count  ?? 0,
  };

  const total = (totalRes as any).count ?? 0;
  const customSegments: CustomSegmentDef[] = (shopRes as any)?.data?.custom_segments ?? [];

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
