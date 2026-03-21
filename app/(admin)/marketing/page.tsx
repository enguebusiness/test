import { redirect } from "next/navigation";
import { getSupabaseServerClient, getShopId } from "@/lib/supabase/server";
import { getSupabaseAdminClient } from "@/lib/supabase/admin";
import { CampaignForm } from "./CampaignForm";
import { Badge } from "@/components/ui/badge";
import { formatDateShort } from "@/lib/utils";
import { Sparkles, ArrowRight } from "lucide-react";

export const metadata = { title: "Marketing" };

interface TagInsight {
  tag: string;
  customerCount: number;
  avgVisits: number;
  avgDaysBetween: number | null;
}

async function computePredictions(shopId: string): Promise<TagInsight[]> {
  const admin = getSupabaseAdminClient();

  // Récupérer toutes les visites avec tags des 6 derniers mois
  const sixMonthsAgo = new Date();
  sixMonthsAgo.setMonth(sixMonthsAgo.getMonth() - 6);

  const { data: visits } = await admin
    .from("visits")
    .select("customer_id, tags, created_at")
    .eq("shop_id", shopId)
    .gte("created_at", sixMonthsAgo.toISOString())
    .order("created_at", { ascending: true });

  if (!visits || visits.length === 0) return [];

  // Grouper par tag → liste de (customer_id, dates)
  const tagMap = new Map<string, Map<string, Date[]>>();

  for (const v of visits) {
    if (!v.tags || v.tags.length === 0) continue;
    for (const tag of v.tags) {
      if (!tagMap.has(tag)) tagMap.set(tag, new Map());
      const customerMap = tagMap.get(tag)!;
      if (!customerMap.has(v.customer_id)) customerMap.set(v.customer_id, []);
      customerMap.get(v.customer_id)!.push(new Date(v.created_at));
    }
  }

  const insights: TagInsight[] = [];

  for (const [tag, customerMap] of tagMap.entries()) {
    if (customerMap.size < 2) continue; // pas assez de données

    let totalVisits = 0;
    const intervals: number[] = [];

    for (const dates of customerMap.values()) {
      totalVisits += dates.length;
      if (dates.length >= 2) {
        for (let i = 1; i < dates.length; i++) {
          const diff = (dates[i].getTime() - dates[i - 1].getTime()) / (1000 * 60 * 60 * 24);
          if (diff > 0 && diff < 180) intervals.push(diff);
        }
      }
    }

    const avgDaysBetween =
      intervals.length > 0
        ? Math.round(intervals.reduce((a, b) => a + b, 0) / intervals.length)
        : null;

    insights.push({
      tag,
      customerCount: customerMap.size,
      avgVisits: Math.round(totalVisits / customerMap.size),
      avgDaysBetween,
    });
  }

  // Trier par nombre de clientes (les plus populaires d'abord)
  return insights.sort((a, b) => b.customerCount - a.customerCount).slice(0, 4);
}

export default async function MarketingPage() {
  const supabase = await getSupabaseServerClient();
  const { data: { user } } = await supabase.auth.getUser();

  if (user?.app_metadata?.role !== "admin") redirect("/admin/dashboard");

  const shopId = await getShopId();
  if (!shopId) return null;

  const admin = getSupabaseAdminClient();

  const [campaignsRes, tagsRes, audienceRes, predictions] = await Promise.all([
    admin
      .from("campaigns")
      .select("*")
      .eq("shop_id", shopId)
      .order("created_at", { ascending: false })
      .limit(20),
    admin
      .from("visits")
      .select("tags")
      .eq("shop_id", shopId)
      .limit(500),
    admin
      .from("customers")
      .select("id", { count: "exact", head: true })
      .eq("shop_id", shopId)
      .eq("opted_in", true)
      .is("unsubscribed_at", null),
    computePredictions(shopId),
  ]);

  const allTags = new Set<string>();
  tagsRes.data?.forEach((v) => v.tags?.forEach((t: string) => allTags.add(t)));

  const campaigns = campaignsRes.data ?? [];
  const totalAudience = audienceRes.count ?? 0;

  return (
    <div className="space-y-8">
      <div className="flex items-start justify-between">
        <div>
          <h1 className="text-xl font-semibold text-gray-900">Marketing</h1>
          <p className="mt-0.5 text-sm text-gray-500">
            {totalAudience} client{totalAudience > 1 ? "e" : "e"} dans votre audience
          </p>
        </div>
      </div>

      {/* ─── Prédictions ────────────────────────────────────────────────── */}
      {predictions.length > 0 && (
        <div>
          <div className="mb-3 flex items-center gap-2">
            <Sparkles className="h-3.5 w-3.5 text-amber-500" />
            <p className="text-xs font-medium uppercase tracking-wider text-gray-400">
              Insights — Habitudes d'achat
            </p>
          </div>
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            {predictions.map((p) => (
              <div
                key={p.tag}
                className="rounded-xl border border-amber-100 bg-amber-50 p-4"
              >
                <div className="flex items-start justify-between">
                  <div>
                    <p className="text-sm font-semibold text-amber-900">{p.tag}</p>
                    <p className="mt-0.5 text-xs text-amber-700">
                      {p.customerCount} cliente{p.customerCount > 1 ? "s" : ""} · {p.avgVisits} visite{p.avgVisits > 1 ? "s" : ""} en moy.
                      {p.avgDaysBetween && (
                        <> · reviennent <strong>tous les {p.avgDaysBetween} jours</strong></>
                      )}
                    </p>
                  </div>
                  <span className="shrink-0 rounded bg-amber-200 px-1.5 py-0.5 text-[10px] font-semibold text-amber-800">
                    {p.avgDaysBetween && p.avgDaysBetween < 30 ? "Fidèles" : "Occasionnelles"}
                  </span>
                </div>
                <div className="mt-3 flex items-center gap-2">
                  <p className="text-xs text-amber-600 italic">
                    {p.avgDaysBetween && p.avgDaysBetween < 30
                      ? `Vos clientes "${p.tag}" sont vos plus fidèles — pensez à leur envoyer un avant-goût de votre prochain arrivage.`
                      : `Vos clientes "${p.tag}" reviennent tous les ${p.avgDaysBetween ?? "?"} jours — relancez-les avec une offre ciblée.`}
                  </p>
                  <ArrowRight className="h-3.5 w-3.5 shrink-0 text-amber-400" />
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* ─── Nouvelle campagne ───────────────────────────────────────────── */}
      <div>
        <p className="mb-3 text-xs font-medium uppercase tracking-wider text-gray-400">
          Nouvelle campagne
        </p>
        <CampaignForm shopId={shopId} availableTags={[...allTags]} totalAudience={totalAudience} />
      </div>

      {/* ─── Historique ─────────────────────────────────────────────────── */}
      {campaigns.length > 0 && (
        <div>
          <p className="mb-3 text-xs font-medium uppercase tracking-wider text-gray-400">
            Historique
          </p>
          <div className="divide-y divide-gray-50 rounded-xl border border-gray-100 bg-white">
            {campaigns.map((c) => (
              <div key={c.id} className="flex items-start justify-between px-4 py-3">
                <div className="min-w-0">
                  <p className="text-sm font-medium text-gray-900 truncate">{c.title}</p>
                  <p className="mt-0.5 text-xs text-gray-500 truncate">{c.message}</p>
                  <div className="mt-1.5 flex items-center gap-2">
                    <Badge variant={c.status === "sent" ? "success" : "outline"}>
                      {c.status === "sent" ? "Envoyée" : "Brouillon"}
                    </Badge>
                    {c.target_tags && c.target_tags.length > 0 && (
                      <span className="text-xs text-gray-400">
                        Ciblage : {c.target_tags.join(", ")}
                      </span>
                    )}
                  </div>
                </div>
                <div className="ml-4 shrink-0 text-right">
                  {c.status === "sent" && (
                    <>
                      <p className="text-sm font-semibold" style={{ color: "var(--color-primary)" }}>
                        {c.sent_count} envoi{c.sent_count > 1 ? "s" : ""}
                      </p>
                      <p className="text-xs text-gray-400">{formatDateShort(c.sent_at!)}</p>
                    </>
                  )}
                </div>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}
