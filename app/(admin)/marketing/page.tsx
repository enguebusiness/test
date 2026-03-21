import { redirect } from "next/navigation";
import { getSupabaseServerClient, getShopId } from "@/lib/supabase/server";
import { getSupabaseAdminClient } from "@/lib/supabase/admin";
import { CampaignForm } from "./CampaignForm";
import { Sparkles, ArrowRight } from "lucide-react";

export const metadata = { title: "Campagnes" };

interface TagInsight {
  tag: string;
  customerCount: number;
  avgVisits: number;
  avgDaysBetween: number | null;
}

async function computePredictions(shopId: string): Promise<TagInsight[]> {
  const admin = getSupabaseAdminClient();
  const sixMonthsAgo = new Date();
  sixMonthsAgo.setMonth(sixMonthsAgo.getMonth() - 6);

  const { data: visits } = await admin
    .from("visits")
    .select("customer_id, tags, created_at")
    .eq("shop_id", shopId)
    .gte("created_at", sixMonthsAgo.toISOString())
    .order("created_at", { ascending: true });

  if (!visits || visits.length === 0) return [];

  const tagMap = new Map<string, Map<string, Date[]>>();
  for (const v of visits) {
    if (!v.tags?.length) continue;
    for (const tag of v.tags) {
      if (!tagMap.has(tag)) tagMap.set(tag, new Map());
      const cm = tagMap.get(tag)!;
      if (!cm.has(v.customer_id)) cm.set(v.customer_id, []);
      cm.get(v.customer_id)!.push(new Date(v.created_at));
    }
  }

  const insights: TagInsight[] = [];
  for (const [tag, cm] of tagMap.entries()) {
    if (cm.size < 2) continue;
    let total = 0;
    const intervals: number[] = [];
    for (const dates of cm.values()) {
      total += dates.length;
      for (let i = 1; i < dates.length; i++) {
        const diff = (dates[i].getTime() - dates[i - 1].getTime()) / 86_400_000;
        if (diff > 0 && diff < 180) intervals.push(diff);
      }
    }
    insights.push({
      tag,
      customerCount: cm.size,
      avgVisits: Math.round(total / cm.size),
      avgDaysBetween:
        intervals.length > 0
          ? Math.round(intervals.reduce((a, b) => a + b) / intervals.length)
          : null,
    });
  }

  return insights.sort((a, b) => b.customerCount - a.customerCount).slice(0, 4);
}

export default async function MarketingPage() {
  const supabase = await getSupabaseServerClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (user?.app_metadata?.role !== "admin") redirect("/admin/dashboard");

  const shopId = await getShopId();
  if (!shopId) return null;

  const admin = getSupabaseAdminClient();

  const sixtyDaysAgo = new Date();
  sixtyDaysAgo.setDate(sixtyDaysAgo.getDate() - 60);

  const [campaignsRes, tagsRes, audienceRes, activeVisitorsRes, customersRes, cityVisitsRes, predictions] =
    await Promise.all([
      admin
        .from("campaigns")
        .select("*")
        .eq("shop_id", shopId)
        .order("created_at", { ascending: false })
        .limit(20),
      admin.from("visits").select("tags").eq("shop_id", shopId).limit(500),
      admin
        .from("customers")
        .select("id", { count: "exact", head: true })
        .eq("shop_id", shopId)
        .eq("opted_in", true)
        .is("unsubscribed_at", null),
      // Customers who visited in last 60 days
      admin
        .from("visits")
        .select("customer_id")
        .eq("shop_id", shopId)
        .gte("created_at", sixtyDaysAgo.toISOString()),
      // All opted-in customers (for segment counts + individual picker)
      admin
        .from("customers")
        .select("id, first_name, last_name, email, visit_count")
        .eq("shop_id", shopId)
        .eq("opted_in", true)
        .is("unsubscribed_at", null)
        .order("last_name", { ascending: true })
        .limit(300),
      // Villes disponibles (store_location des visites)
      admin
        .from("visits")
        .select("customer_id, store_location")
        .eq("shop_id", shopId)
        .not("store_location", "is", null),
      computePredictions(shopId),
    ]);

  const allTags = new Set<string>();
  tagsRes.data?.forEach((v) => v.tags?.forEach((t: string) => allTags.add(t)));

  const campaigns = campaignsRes.data ?? [];
  const totalAudience = audienceRes.count ?? 0;

  // Compute segment counts
  const recentVisitorIds = new Set(
    (activeVisitorsRes.data ?? []).map((v) => v.customer_id)
  );
  const allCustomers = (customersRes.data ?? []) as {
    id: string;
    first_name: string | null;
    last_name: string | null;
    email: string;
    visit_count: number;
  }[];

  // Compute cities: customers (opted-in) who visited each city at least once
  const allCustomerIdSet = new Set(allCustomers.map((c) => c.id));
  const cityMap = new Map<string, Set<string>>();
  for (const v of cityVisitsRes.data ?? []) {
    const loc = (v as { customer_id: string; store_location: string | null }).store_location;
    if (!loc) continue;
    if (!cityMap.has(loc)) cityMap.set(loc, new Set());
    if (allCustomerIdSet.has(v.customer_id)) cityMap.get(loc)!.add(v.customer_id);
  }
  const availableCities = Array.from(cityMap.entries())
    .map(([city, ids]) => ({ city, count: ids.size }))
    .filter((c) => c.count > 0)
    .sort((a, b) => b.count - a.count);
  const sleepingCount = allCustomers.filter((c) => !recentVisitorIds.has(c.id)).length;
  const almostRewardCount = allCustomers.filter((c) => (c.visit_count % 10) === 9).length;

  const segments = [
    {
      id: "sleeping",
      label: "Clientes endormies",
      description: "Aucune visite depuis +60 jours",
      count: sleepingCount,
      type: "sleeping" as const,
    },
    {
      id: "almost_reward",
      label: "Presque récompensées",
      description: "À 1 visite d'un bon -20%",
      count: almostRewardCount,
      type: "almost_reward" as const,
    },
  ];

  return (
    <div className="space-y-10">
      {/* En-tête */}
      <div>
        <h1 className="text-2xl font-semibold text-white">Campagnes</h1>
        <p className="mt-0.5 text-sm text-white/35">
          {totalAudience} cliente{totalAudience > 1 ? "s" : ""} dans votre audience
        </p>
      </div>

      {/* Segments Or */}
      <div>
        <div className="mb-4 flex items-center gap-2">
          <Sparkles className="h-3.5 w-3.5 text-yellow-400/60" />
          <p className="text-[10px] font-medium uppercase tracking-widest text-white/30">
            Segments Or — Recommandés
          </p>
        </div>
        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
          {segments.map((seg) => (
            <div
              key={seg.id}
              className="rounded-xl p-4"
              style={{
                background: "rgba(229,179,0,0.04)",
                border: "0.5px solid rgba(229,179,0,0.15)",
              }}
            >
              <div className="flex items-start justify-between">
                <div>
                  <p className="text-sm font-medium text-yellow-300/70">{seg.label}</p>
                  <p className="mt-0.5 text-xs text-yellow-300/40">{seg.description}</p>
                </div>
                <span
                  className="text-lg font-bold tabular-nums"
                  style={{ color: "rgba(229,179,0,0.6)" }}
                >
                  {seg.count}
                </span>
              </div>
            </div>
          ))}
        </div>
      </div>

      {/* Prédictions */}
      {predictions.length > 0 && (
        <div>
          <div className="mb-4 flex items-center gap-2">
            <p className="text-[10px] font-medium uppercase tracking-widest text-white/30">
              Insights — Habitudes d'achat
            </p>
          </div>
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            {predictions.map((p) => (
              <div key={p.tag} className="glass-card rounded-xl p-4">
                <div className="flex items-start justify-between">
                  <div>
                    <p className="text-sm font-medium text-white/75">{p.tag}</p>
                    <p className="mt-0.5 text-xs text-white/35">
                      {p.customerCount} cliente{p.customerCount > 1 ? "s" : ""} ·{" "}
                      {p.avgVisits} visite{p.avgVisits > 1 ? "s" : ""} en moy.
                      {p.avgDaysBetween && (
                        <> · tous les <strong className="text-white/50">{p.avgDaysBetween}j</strong></>
                      )}
                    </p>
                  </div>
                  <span
                    className="shrink-0 rounded px-1.5 py-0.5 text-[9px] font-medium"
                    style={{
                      background: "rgba(229,229,229,0.06)",
                      color: "rgba(229,229,229,0.4)",
                      border: "0.5px solid rgba(229,229,229,0.12)",
                    }}
                  >
                    {p.avgDaysBetween && p.avgDaysBetween < 30 ? "Fidèles" : "Occasionnelles"}
                  </span>
                </div>
                <div className="mt-3 flex items-center gap-2">
                  <p className="text-xs text-white/30 italic">
                    {p.avgDaysBetween && p.avgDaysBetween < 30
                      ? `Vos clientes "${p.tag}" sont vos plus fidèles.`
                      : `Relancez vos clientes "${p.tag}" avec une offre ciblée.`}
                  </p>
                  <ArrowRight className="h-3 w-3 shrink-0 text-white/20" />
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Nouvelle campagne */}
      <div>
        <p className="mb-4 text-[10px] font-medium uppercase tracking-widest text-white/30">
          Nouvelle campagne
        </p>
        <CampaignForm
          shopId={shopId}
          availableTags={[...allTags]}
          availableCities={availableCities}
          totalAudience={totalAudience}
          segments={segments}
          customers={allCustomers}
        />
      </div>

      {/* Historique */}
      {campaigns.length > 0 && (
        <div>
          <p className="mb-4 text-[10px] font-medium uppercase tracking-widest text-white/30">
            Historique
          </p>
          <div className="glass-card rounded-xl overflow-hidden">
            {campaigns.map((c, idx) => (
              <div
                key={c.id}
                className="flex items-start justify-between px-4 py-3"
                style={
                  idx > 0 ? { borderTop: "0.5px solid rgba(229,229,229,0.06)" } : undefined
                }
              >
                <div className="min-w-0">
                  <p className="text-sm font-medium text-white/70 truncate">{c.title}</p>
                  <p className="mt-0.5 text-xs text-white/35 truncate">{c.message}</p>
                  <div className="mt-1.5 flex items-center gap-2">
                    <span
                      className="rounded px-1.5 py-0.5 text-[10px] font-medium"
                      style={
                        c.status === "sent"
                          ? {
                              background: "rgba(34,197,94,0.08)",
                              color: "rgba(74,222,128,0.7)",
                              border: "0.5px solid rgba(34,197,94,0.15)",
                            }
                          : {
                              background: "rgba(255,255,255,0.04)",
                              color: "rgba(229,229,229,0.3)",
                              border: "0.5px solid rgba(229,229,229,0.08)",
                            }
                      }
                    >
                      {c.status === "sent" ? "Envoyée" : "Brouillon"}
                    </span>
                    {(c.target_tags as string[] | null)?.length && (
                      <span className="text-[10px] text-white/25">
                        {(c.target_tags as string[]).join(", ")}
                      </span>
                    )}
                  </div>
                </div>
                {c.status === "sent" && (
                  <div className="ml-4 shrink-0 text-right">
                    <p className="text-sm font-semibold text-white/60 tabular-nums">
                      {c.sent_count} envoi{c.sent_count > 1 ? "s" : ""}
                    </p>
                  </div>
                )}
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}
