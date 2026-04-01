import { redirect } from "next/navigation";
import { getSupabaseServerClient, getShopId } from "@/lib/supabase/server";
import { getSupabaseAdminClient } from "@/lib/supabase/admin";
import { VisitHeatmap } from "../../dashboard/VisitHeatmap";
import { PageWrapper } from "@/components/ui/PageWrapper";
import type { Metadata } from "next";

export const dynamic = "force-dynamic";
export const metadata: Metadata = { title: "Insights" };

// ─── Helpers ─────────────────────────────────────────────────────────────────

function parisMidnightUTC(year: number, month: number, day: number): Date {
  const utcMidnight = new Date(Date.UTC(year, month - 1, day));
  const parisHour = Number(
    new Intl.DateTimeFormat("en-US", {
      timeZone: "Europe/Paris", hour: "numeric", hour12: false,
    }).format(utcMidnight)
  );
  return new Date(utcMidnight.getTime() - parisHour * 3_600_000);
}

const SERVICES: Record<string, string> = {
  toilettage_complet: "Toilettage complet",
  bain_coupe: "Bain + Coupe",
  bain_seul: "Bain seul",
  coupe_seule: "Coupe seule",
  griffes: "Griffes",
  autre: "Autre",
};

const COLORS = ["#5865F2", "#34C759", "#FF9500", "#FF3B30", "#9333EA", "#06B6D4"];

// ─── Page ─────────────────────────────────────────────────────────────────────

export default async function InsightsPage() {
  const supabase = await getSupabaseServerClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user || user.app_metadata?.role !== "admin") redirect("/admin/dashboard");

  const shopId = await getShopId();
  if (!shopId) redirect("/login");

  const admin = getSupabaseAdminClient();
  const { data: shopData } = await admin.from("shops").select("shop_type").eq("id", shopId).single();
  if ((shopData as any)?.shop_type !== "grooming") redirect("/admin/dashboard");

  const now = new Date();
  const parisYMD = new Intl.DateTimeFormat("sv", { timeZone: "Europe/Paris" }).format(now);
  const [py, pm] = parisYMD.split("-").map(Number);

  const thisMonthStart = parisMidnightUTC(py, pm, 1).toISOString();
  const nextMonthStart = parisMidnightUTC(py, pm + 1, 1).toISOString();
  const lastMonthStart = parisMidnightUTC(py, pm - 1, 1).toISOString();
  const ninetyDaysAgo = new Date(now.getTime() - 90 * 86_400_000).toISOString();

  const [
    recentApptsRes,
    monthlyCountRes,
    lastMonthCountRes,
    newCustomersRes,
    totalCustomersRes,
  ] = await Promise.all([
    // RDV des 90 derniers jours pour heatmap + services
    admin.from("appointments")
      .select("starts_at, service, price_cents, status")
      .eq("shop_id", shopId)
      .not("status", "in", '("cancelled","no_show")')
      .gte("starts_at", ninetyDaysAgo)
      .order("starts_at"),
    // Compte ce mois
    admin.from("appointments").select("id", { count: "exact", head: true })
      .eq("shop_id", shopId)
      .not("status", "in", '("cancelled")')
      .gte("starts_at", thisMonthStart).lt("starts_at", nextMonthStart),
    // Compte mois dernier
    admin.from("appointments").select("id", { count: "exact", head: true })
      .eq("shop_id", shopId)
      .not("status", "in", '("cancelled")')
      .gte("starts_at", lastMonthStart).lt("starts_at", thisMonthStart),
    // Nouveaux clients ce mois
    admin.from("customers").select("id", { count: "exact", head: true })
      .eq("shop_id", shopId).gte("created_at", thisMonthStart),
    // Total clients
    admin.from("customers").select("id", { count: "exact", head: true })
      .eq("shop_id", shopId),
  ]);

  const recentAppts = (recentApptsRes.data ?? []) as any[];

  // ─── Heatmap ──────────────────────────────────────────────────────────────
  // 7 jours × 3 créneaux (matin 8-12, après-midi 12-17, soir 17-21)
  const heatmapGrid: number[][] = Array.from({ length: 7 }, () => [0, 0, 0]);
  for (const a of recentAppts) {
    const d = new Date(a.starts_at);
    const parisHour = parseInt(new Intl.DateTimeFormat("en-US", { timeZone: "Europe/Paris", hour: "numeric", hour12: false }).format(d));
    let day = ((d.getUTCDay() + 6) % 7); // Monday = 0
    const slot = parisHour < 12 ? 0 : parisHour < 17 ? 1 : 2;
    heatmapGrid[day][slot]++;
  }

  // ─── Top services ─────────────────────────────────────────────────────────
  const serviceCounts: Record<string, number> = {};
  for (const a of recentAppts) {
    if (!a.service) continue;
    serviceCounts[a.service] = (serviceCounts[a.service] ?? 0) + 1;
  }
  const topServices = Object.entries(serviceCounts)
    .sort((a, b) => b[1] - a[1])
    .slice(0, 6)
    .map(([key, count]) => ({ label: SERVICES[key] ?? key, count }));
  const maxService = Math.max(...topServices.map(s => s.count), 1);

  // ─── CA stats ─────────────────────────────────────────────────────────────
  const completedAppts = recentAppts.filter(a => ["completed", "done", "ready"].includes(a.status) && a.price_cents);
  const caThisMonth = completedAppts
    .filter(a => a.starts_at >= thisMonthStart && a.starts_at < nextMonthStart)
    .reduce((s: number, a: any) => s + (a.price_cents ?? 0), 0);
  const caLastMonth = completedAppts
    .filter((a: any) => a.starts_at >= lastMonthStart && a.starts_at < thisMonthStart)
    .reduce((s: number, a: any) => s + (a.price_cents ?? 0), 0);

  const rdvThisMonth = monthlyCountRes.count ?? 0;
  const rdvLastMonth = lastMonthCountRes.count ?? 0;
  const newCustomers = newCustomersRes.count ?? 0;
  const totalCustomers = totalCustomersRes.count ?? 0;

  const monthLabel = new Intl.DateTimeFormat("fr-FR", { month: "long" }).format(now);

  return (
    <PageWrapper className="space-y-8">
      <div>
        <h1 className="text-xl font-bold" style={{ color: "#1C1C1E", letterSpacing: "-0.02em" }}>
          Insights
        </h1>
        <p className="mt-0.5 text-sm capitalize" style={{ color: "#8E8E93" }}>
          {monthLabel} · données des 90 derniers jours
        </p>
      </div>

      {/* KPI cards */}
      <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
        {[
          {
            label: "CA ce mois",
            value: (caThisMonth / 100).toLocaleString("fr-FR", { style: "currency", currency: "EUR", maximumFractionDigits: 0 }),
            sub: caLastMonth > 0 ? `${caThisMonth > caLastMonth ? "+" : ""}${Math.round((caThisMonth - caLastMonth) / 100)} € vs mois dernier` : "—",
            trend: caLastMonth > 0 ? (caThisMonth >= caLastMonth ? "up" : "down") : "neutral",
          },
          {
            label: "RDV ce mois",
            value: String(rdvThisMonth),
            sub: rdvLastMonth > 0 ? `${rdvThisMonth > rdvLastMonth ? "+" : ""}${rdvThisMonth - rdvLastMonth} vs mois dernier` : "—",
            trend: rdvLastMonth > 0 ? (rdvThisMonth >= rdvLastMonth ? "up" : "down") : "neutral",
          },
          {
            label: "Nouvelles clientes",
            value: String(newCustomers),
            sub: "ce mois",
            trend: "neutral",
          },
          {
            label: "Total clientes",
            value: String(totalCustomers),
            sub: "dans la base",
            trend: "neutral",
          },
        ].map(({ label, value, sub, trend }) => (
          <div
            key={label}
            className="rounded-2xl p-4"
            style={{ background: "#FFFFFF", border: "1px solid #E5E5EA" }}
          >
            <p className="text-[11px]" style={{ color: "#8E8E93" }}>{label}</p>
            <p className="mt-1 text-2xl font-black" style={{ color: "#1C1C1E" }}>{value}</p>
            <p
              className="mt-0.5 text-[11px] font-medium"
              style={{ color: trend === "up" ? "#15803D" : trend === "down" ? "#DC2626" : "#8E8E93" }}
            >
              {trend === "up" ? "↑ " : trend === "down" ? "↓ " : ""}{sub}
            </p>
          </div>
        ))}
      </div>

      {/* Top services */}
      {topServices.length > 0 && (
        <div className="rounded-2xl p-5" style={{ background: "#FFFFFF", border: "1px solid #E5E5EA" }}>
          <p className="mb-4 text-sm font-semibold" style={{ color: "#1C1C1E" }}>
            Top prestations — 90 jours
          </p>
          <div className="space-y-3">
            {topServices.map(({ label, count }, i) => (
              <div key={label} className="flex items-center gap-3">
                <p className="w-36 shrink-0 text-[13px] font-medium truncate" style={{ color: "#1C1C1E" }}>{label}</p>
                <div className="flex-1 overflow-hidden rounded-full" style={{ background: "#F2F2F7", height: 6 }}>
                  <div
                    className="h-full rounded-full transition-all"
                    style={{ width: `${(count / maxService) * 100}%`, background: COLORS[i % COLORS.length] }}
                  />
                </div>
                <p className="w-8 shrink-0 text-right text-[12px] font-semibold tabular-nums" style={{ color: "#8E8E93" }}>
                  {count}
                </p>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Heatmap */}
      <div className="rounded-2xl p-5" style={{ background: "#FFFFFF", border: "1px solid #E5E5EA" }}>
        <p className="mb-4 text-sm font-semibold" style={{ color: "#1C1C1E" }}>
          Fréquentation — 90 jours
        </p>
        <VisitHeatmap grid={heatmapGrid} />
      </div>
    </PageWrapper>
  );
}
