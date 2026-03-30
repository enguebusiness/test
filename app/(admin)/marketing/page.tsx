import { redirect } from "next/navigation";
import { getSupabaseServerClient, getShopId } from "@/lib/supabase/server";
import { getSupabaseAdminClient } from "@/lib/supabase/admin";
import { CampaignForm } from "./CampaignForm";
import { Sparkles } from "lucide-react";
import type { Metadata } from "next";

export const dynamic = "force-dynamic";
export const metadata: Metadata = { title: "Campagnes" };

const T = {
  text: "#1C1C1E", textSec: "#48484A", textTer: "#8E8E93", textQ: "#AEAEB2",
  border: "1px solid #E5E5EA", accent: "#5865F2", accentLight: "#EEF0FF",
};

interface TagInsight {
  tag: string; customerCount: number; avgVisits: number; avgDaysBetween: number | null;
}

async function computePredictions(shopId: string): Promise<TagInsight[]> {
  const admin = getSupabaseAdminClient();
  const sixMonthsAgo = new Date();
  sixMonthsAgo.setMonth(sixMonthsAgo.getMonth() - 6);

  const { data: visits } = await admin
    .from("visits").select("customer_id, tags, created_at")
    .eq("shop_id", shopId).gte("created_at", sixMonthsAgo.toISOString())
    .order("created_at", { ascending: true }).limit(15000);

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
      tag, customerCount: cm.size, avgVisits: Math.round(total / cm.size),
      avgDaysBetween: intervals.length > 0
        ? Math.round(intervals.reduce((a, b) => a + b) / intervals.length) : null,
    });
  }
  return insights.sort((a, b) => b.customerCount - a.customerCount).slice(0, 4);
}

export default async function MarketingPage() {
  const supabase = await getSupabaseServerClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (user?.app_metadata?.role !== "admin") redirect("/admin/dashboard");

  const shopId = await getShopId();
  if (!shopId) return null;

  const admin = getSupabaseAdminClient();
  const sixtyDaysAgo = new Date();
  sixtyDaysAgo.setDate(sixtyDaysAgo.getDate() - 60);

  const [campaignsRes, tagsRes, audienceRes, activeVisitorsRes, customersRes, cityVisitsRes, shopRes, predictions] =
    await Promise.all([
      admin.from("campaigns").select("id, title, message, status, sent_count, target_tags, channel, sent_at, created_at").eq("shop_id", shopId).order("created_at", { ascending: false }).limit(50),
      admin.from("visits").select("tags").eq("shop_id", shopId).order("created_at", { ascending: false }).limit(300),
      admin.from("customers").select("id", { count: "exact", head: true }).eq("shop_id", shopId).eq("opted_in", true).is("unsubscribed_at", null),
      admin.from("visits").select("customer_id").eq("shop_id", shopId).gte("created_at", sixtyDaysAgo.toISOString()).limit(20000),
      admin.from("customers").select("id, first_name, last_name, email, visit_count").eq("shop_id", shopId).eq("opted_in", true).is("unsubscribed_at", null).order("last_name", { ascending: true }).limit(300),
      admin.from("visits").select("customer_id, store_location").eq("shop_id", shopId).not("store_location", "is", null).gte("created_at", sixtyDaysAgo.toISOString()).limit(20000),
      admin.from("shops").select("name").eq("id", shopId).single(),
      computePredictions(shopId).catch(() => [] as TagInsight[]),
    ]);

  const allTags = new Set<string>();
  tagsRes.data?.forEach((v) => v.tags?.forEach((t: string) => allTags.add(t)));

  // Fetch new columns (open_count, scheduled_at) via raw cast — not yet in generated types
  type CampaignExtra = { id: string; open_count: number; scheduled_at: string | null };
  const { data: campaignExtras } = await (admin as any)
    .from("campaigns")
    .select("id, open_count, scheduled_at")
    .eq("shop_id", shopId)
    .order("created_at", { ascending: false })
    .limit(50) as { data: CampaignExtra[] | null };
  const extraMap = new Map((campaignExtras ?? []).map((e) => [e.id, e]));

  const campaigns = (campaignsRes.data ?? []).map((c) => ({
    ...c,
    open_count: extraMap.get(c.id)?.open_count ?? 0,
    scheduled_at: extraMap.get(c.id)?.scheduled_at ?? null,
  }));
  const shopName = (shopRes.data as any)?.name as string | undefined;
  const totalAudience = audienceRes.count ?? 0;
  const recentVisitorIds = new Set((activeVisitorsRes.data ?? []).map((v) => v.customer_id));
  const allCustomers = (customersRes.data ?? []) as { id: string; first_name: string | null; last_name: string | null; email: string; visit_count: number; }[];

  const allCustomerIdSet = new Set(allCustomers.map((c) => c.id));
  const cityMap = new Map<string, Set<string>>();
  for (const v of cityVisitsRes.data ?? []) {
    const loc = (v as { customer_id: string; store_location: string | null }).store_location;
    if (!loc) continue;
    if (!cityMap.has(loc)) cityMap.set(loc, new Set());
    if (allCustomerIdSet.has(v.customer_id)) cityMap.get(loc)!.add(v.customer_id);
  }
  const availableCities = Array.from(cityMap.entries())
    .map(([city, ids]) => ({ city, count: ids.size })).filter((c) => c.count > 0).sort((a, b) => b.count - a.count);

  const sleepingCount = allCustomers.filter((c) => !recentVisitorIds.has(c.id)).length;
  const almostRewardCount = allCustomers.filter((c) => (c.visit_count % 10) === 9).length;

  const segments = [
    { id: "sleeping", label: "Client(e)s endormi(e)s", description: "Aucune visite depuis +60 jours", count: sleepingCount, type: "sleeping" as const },
    { id: "almost_reward", label: "Presque récompensé(e)s", description: "À 1 visite d'obtenir leur bon de réduction", count: almostRewardCount, type: "almost_reward" as const },
  ];

  return (
    <div className="space-y-10">
      <div>
        <h1 className="text-2xl font-bold" style={{ color: T.text }}>Envoyer un message</h1>
        <p className="mt-0.5 text-sm" style={{ color: T.textTer }}>
          {totalAudience} client(e){totalAudience > 1 ? "s" : ""} peuvent recevoir vos messages
        </p>
      </div>

      {/* Guide intro */}
      <div className="rounded-2xl px-4 py-3 flex items-start gap-3" style={{ background: "#EEF0FF", border: "1px solid #C7CCFF" }}>
        <Sparkles className="h-4 w-4 shrink-0 mt-0.5" style={{ color: "#5865F2" }} />
        <div>
          <p className="text-sm font-semibold" style={{ color: "#3730A3" }}>Comment ça marche ?</p>
          <p className="text-xs mt-0.5 leading-relaxed" style={{ color: "#4338CA" }}>
            Écrivez un message, choisissez à qui l'envoyer, et cliquez Envoyer. Vos client(e)s reçoivent un email ou une notification sur leur téléphone. C'est tout.
          </p>
        </div>
      </div>

      {/* Segments Or */}
      <div>
        <div className="mb-4 flex items-center gap-2">
          <Sparkles className="h-3.5 w-3.5" style={{ color: "#FF9500" }} />
          <p className="text-[10px] font-semibold uppercase tracking-widest" style={{ color: T.textQ }}>
            À qui écrire maintenant ?
          </p>
        </div>
        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
          {segments.map((seg) => (
            <div key={seg.id} className="rounded-2xl p-4" style={{ background: "#FFF9E6", border: "1px solid #FDE68A" }}>
              <div className="flex items-start justify-between">
                <div>
                  <p className="text-sm font-semibold" style={{ color: "#92610A" }}>{seg.label}</p>
                  <p className="mt-0.5 text-xs" style={{ color: "#B07A20" }}>{seg.description}</p>
                </div>
                <span className="text-2xl font-black tabular-nums" style={{ color: "#FF9500" }}>
                  {seg.count}
                </span>
              </div>
            </div>
          ))}
        </div>
      </div>

      {/* Insights */}
      {predictions.length > 0 && (
        <div>
          <p className="mb-4 text-[10px] font-semibold uppercase tracking-widest" style={{ color: T.textQ }}>
            Ce que vos client(e)s achètent
          </p>
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            {predictions.map((p) => {
              const parts = p.tag.split(" > ");
              const leaf = parts.at(-1)!;
              const breadcrumb = parts.length > 1 ? parts.slice(0, -1).join(" › ") : null;
              const isFidele = p.avgDaysBetween != null && p.avgDaysBetween < 30;
              return (
                <div key={p.tag} className="bento-card p-4">
                  <div className="flex items-start justify-between gap-2">
                    <div className="min-w-0">
                      {breadcrumb && (
                        <p className="text-[10px] truncate" style={{ color: T.textQ }}>{breadcrumb}</p>
                      )}
                      <p className="text-sm font-semibold truncate" style={{ color: T.text }}>{leaf}</p>
                      <p className="mt-0.5 text-xs" style={{ color: T.textTer }}>
                        {p.customerCount} client(e){p.customerCount > 1 ? "s" : ""} ·{" "}
                        {p.avgVisits} visite{p.avgVisits > 1 ? "s" : ""} en moy.
                        {p.avgDaysBetween && (
                          <> · tous les <strong style={{ color: T.textSec }}>{p.avgDaysBetween}j</strong></>
                        )}
                      </p>
                    </div>
                    <span
                      className="shrink-0 rounded-full px-2 py-0.5 text-[9px] font-semibold"
                      style={isFidele
                        ? { background: "#E8FAF0", color: "#15803D" }
                        : { background: "#EEF0FF", color: "#5865F2" }}
                    >
                      {isFidele ? "Fidèles" : "Occasionnel(le)s"}
                    </span>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      )}

      {/* Nouvelle campagne */}
      <div>
        <p className="mb-4 text-[10px] font-semibold uppercase tracking-widest" style={{ color: T.textQ }}>
          Composer votre message
        </p>
        <CampaignForm
          shopId={shopId}
          shopName={shopName}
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
          <p className="mb-4 text-[10px] font-semibold uppercase tracking-widest" style={{ color: T.textQ }}>
            Messages déjà envoyés
          </p>
          <div className="bento-card overflow-hidden">
            {campaigns.map((c, idx) => {
              const casted = c as typeof c & { channel?: string; sent_at?: string };
              const channelLabel =
                casted.channel === "push" ? "Notification" :
                casted.channel === "both" ? "Email + Notif." : "Email";
              const channelColor =
                casted.channel === "push" ? { background: "#FFF3E0", color: "#FF9500" } :
                casted.channel === "both" ? { background: "#EEF0FF", color: "#5865F2" } :
                { background: "#E8F4FF", color: "#0A84FF" };
              const sentDate = casted.sent_at
                ? new Date(casted.sent_at).toLocaleDateString("fr-FR", { day: "numeric", month: "short", year: "numeric" })
                : c.scheduled_at
                ? new Date(c.scheduled_at).toLocaleDateString("fr-FR", { day: "numeric", month: "short", hour: "2-digit", minute: "2-digit" })
                : new Date(c.created_at).toLocaleDateString("fr-FR", { day: "numeric", month: "short", year: "numeric" });
              const openRate = c.status === "sent" && (c.sent_count ?? 0) > 0 && c.open_count > 0
                ? Math.round((c.open_count / (c.sent_count ?? 1)) * 100)
                : null;
              return (
                <div
                  key={c.id}
                  className="flex items-start justify-between px-4 py-3.5"
                  style={idx > 0 ? { borderTop: "1px solid #F2F2F7" } : undefined}
                >
                  <div className="min-w-0 flex-1">
                    <p className="text-sm font-semibold truncate" style={{ color: T.text }}>{c.title}</p>
                    <p className="mt-0.5 text-xs truncate" style={{ color: T.textTer }}>{c.message}</p>
                    <div className="mt-2 flex flex-wrap items-center gap-1.5">
                      {c.status === "sent" ? (
                        <span className="rounded-full px-2 py-0.5 text-[10px] font-semibold" style={{ background: "#E8FAF0", color: "#15803D" }}>
                          Envoyé
                        </span>
                      ) : c.status === "scheduled" ? (
                        <span className="rounded-full px-2 py-0.5 text-[10px] font-semibold" style={{ background: "#FFF3E0", color: "#FF9500" }}>
                          Planifié · {c.scheduled_at ? new Date(c.scheduled_at).toLocaleDateString("fr-FR", { day: "numeric", month: "short", hour: "2-digit", minute: "2-digit" }) : ""}
                        </span>
                      ) : (
                        <span className="rounded-full px-2 py-0.5 text-[10px] font-medium" style={{ background: "#F2F2F7", color: T.textTer }}>
                          Brouillon
                        </span>
                      )}
                      <span className="rounded-full px-2 py-0.5 text-[10px] font-medium" style={channelColor}>
                        {channelLabel}
                      </span>
                      {(c.target_tags as string[] | null)?.length && (
                        <span className="rounded-full px-2 py-0.5 text-[10px]" style={{ background: "#F2F2F7", color: T.textQ }}>
                          {(c.target_tags as string[]).join(", ")}
                        </span>
                      )}
                      <span className="text-[10px]" style={{ color: T.textQ }}>{sentDate}</span>
                    </div>
                  </div>
                  {c.status === "sent" && (
                    <div className="ml-4 shrink-0 text-right space-y-1">
                      <div>
                        <p className="text-xl font-black tabular-nums leading-none" style={{ color: T.text }}>
                          {c.sent_count}
                        </p>
                        <p className="text-[10px]" style={{ color: T.textQ }}>
                          envoi{(c.sent_count ?? 0) > 1 ? "s" : ""}
                        </p>
                      </div>
                      {openRate !== null && (
                        <div>
                          <p className="text-sm font-bold tabular-nums leading-none" style={{ color: "#15803D" }}>
                            {openRate}%
                          </p>
                          <p className="text-[10px]" style={{ color: T.textQ }}>ouvertures</p>
                        </div>
                      )}
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        </div>
      )}
    </div>
  );
}
