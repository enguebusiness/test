import { redirect } from "next/navigation";
import { cookies } from "next/headers";
import { verifySession } from "@/lib/db/auth";
import { getDb } from "@/lib/db/client";
import { shopKey, decryptRow } from "@/lib/db/crypto";
import { MarketingClient } from "./MarketingClient";
import type { Metadata } from "next";
import { PageWrapper } from "@/components/ui/PageWrapper";

export const dynamic = "force-dynamic";
export const metadata: Metadata = { title: "Campagnes" };

const T = {
  text: "#1C1C1E", textSec: "#48484A", textTer: "#8E8E93", textQ: "#AEAEB2",
  border: "1px solid #E5E5EA", accent: "#5865F2", accentLight: "#EEF0FF",
};

interface TagInsight {
  tag: string; customerCount: number; avgVisits: number; avgDaysBetween: number | null;
}

function computePredictions(visitRows: any[]): TagInsight[] {
  if (!visitRows || visitRows.length === 0) return [];

  const tagMap = new Map<string, Map<string, Date[]>>();
  for (const v of visitRows) {
    const tags: string[] = v.tags ? JSON.parse(v.tags) : [];
    if (!tags.length) continue;
    for (const tag of tags) {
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

export default async function MarketingPage({
  searchParams,
}: {
  searchParams: Promise<{ segment?: string; tag?: string }>;
}) {
  const { segment: preSelectedSegment, tag: preSelectedTag } = await searchParams;

  const jar = await cookies();
  const token = jar.get("admin_session")?.value;
  if (!token) redirect("/login");
  const session = await verifySession(token);
  if (!session) redirect("/login");
  const { shopId } = session;
  const db = getDb(shopId);
  const key = shopKey(shopId);

  const sixtyDaysAgo = new Date();
  sixtyDaysAgo.setDate(sixtyDaysAgo.getDate() - 60);
  const sixMonthsAgo = new Date();
  sixMonthsAgo.setMonth(sixMonthsAgo.getMonth() - 6);

  const shopRow = db.prepare("SELECT name FROM shops WHERE id = ?").get(shopId) as any;
  const shopName = shopRow?.name as string | undefined;

  // Campaigns
  const campaignRows = db.prepare(
    "SELECT id, name, offer, channels, segment_rules, timing, status, sent_at, created_at FROM campaigns WHERE shop_id = ? ORDER BY created_at DESC LIMIT 50"
  ).all(shopId) as any[];

  const campaigns = campaignRows.map((c) => {
    const offer = c.offer ? JSON.parse(c.offer) : {};
    const channels = c.channels ? JSON.parse(c.channels) : [];
    const segmentRules = c.segment_rules ? JSON.parse(c.segment_rules) : {};
    const timing = c.timing ? JSON.parse(c.timing) : {};
    return {
      id: c.id as string,
      title: (c.name as string) ?? "",
      message: (offer.message as string) ?? "",
      status: c.status as string,
      sent_count: null as number | null,
      target_tags: (segmentRules.tags as string[] | null) ?? null,
      channel: channels.length > 0 ? (channels[0] as string) : null,
      sent_at: c.sent_at as string | null,
      created_at: c.created_at as string,
      open_count: 0,
      scheduled_at: (timing.scheduled_at as string | null) ?? null,
    };
  });

  // Tags for audience analysis (recent visits)
  const recentVisitTagRows = db.prepare(
    "SELECT tags FROM visits WHERE shop_id = ? ORDER BY created_at DESC LIMIT 300"
  ).all(shopId) as any[];

  const allTags = new Set<string>();
  for (const v of recentVisitTagRows) {
    const tags: string[] = v.tags ? JSON.parse(v.tags) : [];
    tags.forEach((t) => allTags.add(t));
  }

  // Total audience (opted in, not unsubscribed)
  const totalAudience = (db.prepare(
    "SELECT COUNT(*) as cnt FROM customers WHERE shop_id = ? AND opted_in = 1 AND unsubscribed_at IS NULL"
  ).get(shopId) as any)?.cnt ?? 0;

  // Active visitors (last 60 days)
  const activeVisitorRows = db.prepare(
    "SELECT DISTINCT customer_id FROM visits WHERE shop_id = ? AND created_at >= ? LIMIT 20000"
  ).all(shopId, sixtyDaysAgo.toISOString()) as any[];
  const recentVisitorIds = new Set(activeVisitorRows.map((v) => v.customer_id as string));

  // All opted-in customers (for segments + city)
  const customerRows = db.prepare(
    "SELECT id, first_name, last_name, email, visit_count FROM customers WHERE shop_id = ? AND opted_in = 1 AND unsubscribed_at IS NULL ORDER BY last_name ASC LIMIT 300"
  ).all(shopId) as any[];

  const allCustomers = customerRows.map((r) =>
    decryptRow(r, key, ["first_name", "last_name", "email"])
  ) as { id: string; first_name: string | null; last_name: string | null; email: string; visit_count: number }[];

  // City map (store_location from visits)
  const cityVisitRows = db.prepare(
    "SELECT customer_id, store_location FROM visits WHERE shop_id = ? AND store_location IS NOT NULL AND created_at >= ? LIMIT 20000"
  ).all(shopId, sixtyDaysAgo.toISOString()) as any[];

  const allCustomerIdSet = new Set(allCustomers.map((c) => c.id));
  const cityMap = new Map<string, Set<string>>();
  for (const v of cityVisitRows) {
    const loc = v.store_location as string;
    if (!loc) continue;
    if (!cityMap.has(loc)) cityMap.set(loc, new Set());
    if (allCustomerIdSet.has(v.customer_id)) cityMap.get(loc)!.add(v.customer_id);
  }
  const availableCities = Array.from(cityMap.entries())
    .map(([city, ids]) => ({ city, count: ids.size }))
    .filter((c) => c.count > 0)
    .sort((a, b) => b.count - a.count);

  // Segments
  const sleepingCount = allCustomers.filter((c) => !recentVisitorIds.has(c.id)).length;
  const almostRewardCount = allCustomers.filter((c) => (c.visit_count % 10) === 9).length;

  const segments = [
    { id: "sleeping", label: "Client(e)s endormi(e)s", description: "Aucune visite depuis +60 jours", count: sleepingCount, type: "sleeping" as const },
    { id: "almost_reward", label: "Presque récompensé(e)s", description: "À 1 visite d'obtenir leur bon de réduction", count: almostRewardCount, type: "almost_reward" as const },
  ];

  // Predictions (visits from last 6 months)
  const predictionVisitRows = db.prepare(
    "SELECT customer_id, tags, created_at FROM visits WHERE shop_id = ? AND created_at >= ? ORDER BY created_at ASC LIMIT 15000"
  ).all(shopId, sixMonthsAgo.toISOString()) as any[];
  const predictions = computePredictions(predictionVisitRows);

  return (
    <PageWrapper className="space-y-10">
      <div>
        <h1 className="text-2xl font-bold" style={{ color: T.text }}>Envoyer un message</h1>
        <p className="mt-0.5 text-sm" style={{ color: T.textTer }}>
          {totalAudience} client(e){totalAudience > 1 ? "s" : ""} peuvent recevoir vos messages
        </p>
      </div>

      {/* À qui écrire maintenant ? */}
      <div>
        <p className="mb-4 text-sm font-semibold" style={{ color: T.text }}>À qui écrire maintenant ?</p>
        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
          {/* Behavioral segments - yellow cards */}
          {segments.map((seg) => (
            <a key={seg.id} href={`/admin/marketing?segment=${seg.id}#campaign-form`}
              className="block rounded-2xl p-4 transition-all hover:opacity-80 active:scale-[0.98]"
              style={{ background: "#FFF9E6", border: "1px solid #FDE68A" }}
            >
              <div className="flex items-start justify-between">
                <div>
                  <p className="text-sm font-semibold" style={{ color: "#92610A" }}>{seg.label}</p>
                  <p className="mt-0.5 text-xs" style={{ color: "#B07A20" }}>{seg.description}</p>
                </div>
                <div className="flex flex-col items-end gap-1">
                  <span className="text-2xl font-black tabular-nums" style={{ color: "#FF9500" }}>{seg.count}</span>
                  <span className="text-[10px] font-semibold" style={{ color: "#FF9500" }}>Écrire →</span>
                </div>
              </div>
            </a>
          ))}
          {/* Insight cards - purple cards with CTA */}
          {predictions.map((p) => {
            const leaf = p.tag.split(" > ").at(-1)!;
            const isFidele = p.avgDaysBetween != null && p.avgDaysBetween < 30;
            return (
              <a key={p.tag} href={`/admin/marketing?tag=${encodeURIComponent(p.tag)}#campaign-form`}
                className="block rounded-2xl p-4 transition-all hover:opacity-80 active:scale-[0.98]"
                style={{ background: T.accentLight, border: "1px solid #C7CCFF" }}
              >
                <div className="flex items-start justify-between gap-2">
                  <div className="min-w-0">
                    <p className="text-sm font-semibold truncate" style={{ color: T.text }}>{leaf}</p>
                    <p className="mt-0.5 text-xs" style={{ color: T.textTer }}>
                      {p.customerCount} clientes · {p.avgVisits} visites moy.
                      {p.avgDaysBetween && <> · tous les {p.avgDaysBetween}j</>}
                    </p>
                  </div>
                  <div className="flex flex-col items-end gap-1 shrink-0">
                    <span className="rounded-full px-2 py-0.5 text-[9px] font-semibold"
                      style={isFidele ? { background: "#E8FAF0", color: "#15803D" } : { background: "#EEF0FF", color: T.accent }}>
                      {isFidele ? "Fidèles" : "Occ."}
                    </span>
                    <span className="text-[10px] font-semibold" style={{ color: T.accent }}>Écrire →</span>
                  </div>
                </div>
              </a>
            );
          })}
        </div>
      </div>

      {/* MarketingClient: form + history */}
      <MarketingClient
        formProps={{
          shopId,
          shopName,
          availableTags: [...allTags],
          availableCities,
          totalAudience,
          segments,
          customers: allCustomers,
          defaultSegmentId: preSelectedSegment,
          defaultTag: preSelectedTag ?? null,
        }}
        campaigns={campaigns}
      />
    </PageWrapper>
  );
}
