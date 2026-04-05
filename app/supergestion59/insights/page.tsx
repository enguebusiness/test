import { listShops } from "@/lib/db/superadmin";
import { getDb } from "@/lib/db/client";
import { requireSuperRole } from "@/lib/supergestion59-guard";
import { redirect } from "next/navigation";

export const metadata = { title: "Tendances — SG59" };

const DAYS = ["Dim", "Lun", "Mar", "Mer", "Jeu", "Ven", "Sam"];

function getCrossShopInsights() {
  const shops = listShops();
  const sixMonthsAgo = new Date(Date.now() - 180 * 24 * 60 * 60 * 1000).toISOString();

  const byDay: number[] = Array(7).fill(0);
  const byHour: number[] = Array(24).fill(0);
  const tagCount: Record<string, number> = {};
  let total = 0;

  for (const shop of shops) {
    try {
      const db = getDb(shop.id);
      const visits = db.prepare(
        "SELECT created_at, tags FROM visits WHERE created_at >= ?"
      ).all(sixMonthsAgo) as { created_at: string; tags: string | null }[];

      for (const v of visits) {
        total++;
        const d = new Date(v.created_at);
        byDay[d.getDay()]++;
        byHour[d.getHours()]++;

        if (v.tags) {
          let tags: string[] = [];
          try { tags = JSON.parse(v.tags); } catch { /* ignore */ }
          for (const t of tags) {
            tagCount[t] = (tagCount[t] ?? 0) + 1;
          }
        }
      }
    } catch {
      // Shop DB might not exist yet
    }
  }

  const topTags = Object.entries(tagCount)
    .sort(([, a], [, b]) => b - a)
    .slice(0, 10);

  const peakHour = byHour.indexOf(Math.max(...byHour));
  const maxDay = Math.max(...byDay, 1);
  const maxTag = topTags[0]?.[1] ?? 1;

  return { byDay, topTags, peakHour, total, maxDay, maxTag };
}

export default async function InsightsPage() {
  const { response } = await requireSuperRole();
  if (response) redirect("/supergestion59/login");

  const data = getCrossShopInsights();
  const quietDay = DAYS[data.byDay.indexOf(Math.min(...data.byDay))];
  const busiestDay = DAYS[data.byDay.indexOf(Math.max(...data.byDay))];

  return (
    <div className="space-y-8">
      <div>
        <h1 className="text-2xl font-semibold text-white">Tendances globales</h1>
        <p className="mt-0.5 text-sm text-gray-500">
          Données anonymisées — {data.total.toLocaleString("fr-FR")} visites sur 6 mois
        </p>
      </div>

      {/* Insight clé */}
      <div className="rounded-xl border border-indigo-800 bg-indigo-950 p-5">
        <p className="text-xs font-medium uppercase tracking-wider text-indigo-400 mb-1">Insight du mois</p>
        <p className="text-lg font-semibold text-white">
          Le <span className="text-indigo-300">{quietDay}</span> est le jour le plus calme.
        </p>
        <p className="mt-1 text-sm text-indigo-300">
          Conseil à partager avec tes boutiques : envoyer une notification &quot;{quietDay} : offre flash&quot; pour relancer le trafic.
          Le créneau de pointe global est <span className="font-semibold">{data.peakHour}h</span>.
        </p>
      </div>

      <div className="grid gap-6 lg:grid-cols-2">
        {/* Fréquentation par jour */}
        <div className="rounded-xl border border-gray-800 bg-gray-900 p-5">
          <p className="mb-4 text-sm font-medium text-gray-300">Passages par jour de la semaine</p>
          <div className="flex h-28 items-end gap-1.5">
            {data.byDay.map((count, i) => (
              <div key={i} className="flex flex-1 flex-col items-center gap-1">
                <div
                  className={`w-full rounded-t transition-all ${i === data.byDay.indexOf(Math.max(...data.byDay)) ? "bg-indigo-400" : "bg-gray-700"}`}
                  style={{ height: `${Math.max((count / data.maxDay) * 88, count > 0 ? 4 : 0)}px` }}
                />
                <span className="text-[10px] text-gray-500">{DAYS[i]}</span>
              </div>
            ))}
          </div>
          <p className="mt-3 text-xs text-gray-500">
            Jour le plus actif : <span className="text-white">{busiestDay}</span>
          </p>
        </div>

        {/* Top tags */}
        <div className="rounded-xl border border-gray-800 bg-gray-900 p-5">
          <p className="mb-4 text-sm font-medium text-gray-300">Tags les plus fréquents</p>
          {data.topTags.length === 0 ? (
            <p className="text-sm text-gray-500">Aucune donnée</p>
          ) : (
            <div className="space-y-2">
              {data.topTags.map(([tag, count]) => (
                <div key={tag} className="flex items-center gap-2">
                  <span className="w-20 truncate text-xs text-gray-400">{tag}</span>
                  <div className="flex-1 h-2 bg-gray-800 rounded-full overflow-hidden">
                    <div
                      className="h-full bg-indigo-500 rounded-full"
                      style={{ width: `${(count / data.maxTag) * 100}%` }}
                    />
                  </div>
                  <span className="w-8 text-right text-xs text-gray-500">{count}</span>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
