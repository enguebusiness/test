import { getShopId } from "@/lib/supabase/server";
import { getSupabaseAdminClient } from "@/lib/supabase/admin";
import { formatCustomerName, customerInitial } from "@/lib/utils";
import { Users, Repeat2, Tag, Smartphone, ArrowRight } from "lucide-react";
import Link from "next/link";

// ─── Relative time ─────────────────────────────────────────────────────────

function relativeTime(iso: string): string {
  const diff = Date.now() - new Date(iso).getTime();
  const min = Math.floor(diff / 60_000);
  if (min < 2) return "À l'instant";
  if (min < 60) return `Il y a ${min} min`;
  const h = Math.floor(min / 60);
  if (h < 24) return `Il y a ${h}h`;
  const d = Math.floor(h / 24);
  if (d === 1) return "Hier";
  if (d < 7) return `Il y a ${d}j`;
  return new Intl.DateTimeFormat("fr-FR", { day: "numeric", month: "short" }).format(new Date(iso));
}

// ─── KPI Card ──────────────────────────────────────────────────────────────

function KpiCard({
  label,
  value,
  sub,
  icon,
}: {
  label: string;
  value: string | number;
  sub?: string;
  icon: React.ReactNode;
}) {
  return (
    <div className="glass-card rounded-xl p-5">
      <div className="flex items-start justify-between">
        <div>
          <p className="text-[10px] font-medium uppercase tracking-widest text-white/40">{label}</p>
          <p className="mt-2 text-3xl font-bold text-white tabular-nums">{value}</p>
          {sub && <p className="mt-0.5 text-xs text-white/35">{sub}</p>}
        </div>
        <div
          className="rounded-lg p-2"
          style={{ background: "rgba(255,255,255,0.05)", color: "rgba(229,229,229,0.25)" }}
        >
          {icon}
        </div>
      </div>
    </div>
  );
}

// ─── Heatmap ───────────────────────────────────────────────────────────────

function VisitHeatmap({ grid }: { grid: number[][] }) {
  const days = ["Lun", "Mar", "Mer", "Jeu", "Ven", "Sam", "Dim"];
  const slots = ["Matin", "Aprèm", "Soir"];
  const maxVal = Math.max(...grid.flat(), 1);

  return (
    <div className="space-y-2">
      {/* Header row */}
      <div className="grid grid-cols-8 gap-1.5">
        <div />
        {days.map((d) => (
          <div key={d} className="text-center text-[10px] text-white/30">
            {d}
          </div>
        ))}
      </div>
      {/* Data rows */}
      {slots.map((slot, s) => (
        <div key={slot} className="grid grid-cols-8 gap-1.5">
          <div className="flex items-center text-[10px] text-white/30">{slot}</div>
          {grid.map((dayData, d) => {
            const intensity = dayData[s] / maxVal;
            return (
              <div
                key={d}
                className="h-8 rounded"
                style={{
                  background: `rgba(229,229,229,${Math.max(0.04, intensity * 0.35).toFixed(3)})`,
                }}
                title={`${days[d]} ${slot} : ${dayData[s]} visite(s)`}
              />
            );
          })}
        </div>
      ))}
      {/* Legend */}
      <div className="flex items-center gap-2 pt-1">
        <span className="text-[10px] text-white/25">Moins</span>
        {[0.04, 0.1, 0.18, 0.27, 0.35].map((op, i) => (
          <div
            key={i}
            className="h-3 w-5 rounded-sm"
            style={{ background: `rgba(229,229,229,${op})` }}
          />
        ))}
        <span className="text-[10px] text-white/25">Plus</span>
      </div>
    </div>
  );
}

// ─── Donut chart ───────────────────────────────────────────────────────────

function TagDonut({ tags }: { tags: [string, number][] }) {
  if (tags.length === 0) {
    return (
      <p className="text-sm text-white/25 py-4 text-center">Aucun tag enregistré ce mois-ci</p>
    );
  }

  const colors = [
    "rgba(229,229,229,0.9)",
    "rgba(190,190,210,0.75)",
    "rgba(140,140,175,0.65)",
    "rgba(90,90,130,0.6)",
    "rgba(50,50,90,0.55)",
  ];
  const total = tags.reduce((s, [, n]) => s + n, 0) || 1;
  const r = 38;
  const cx = 56;
  const cy = 56;
  const circumference = 2 * Math.PI * r;
  let offset = 0;

  const segments = tags.map(([label, count], i) => {
    const pct = count / total;
    const dashLen = pct * circumference;
    const seg = { label, count, pct, dashLen, offset, color: colors[i % colors.length] };
    offset += dashLen;
    return seg;
  });

  return (
    <div className="flex items-center gap-6">
      <svg viewBox="0 0 112 112" width={96} height={96} className="shrink-0">
        {segments.map((seg, i) => (
          <circle
            key={i}
            cx={cx}
            cy={cy}
            r={r}
            fill="none"
            stroke={seg.color}
            strokeWidth={12}
            strokeDasharray={`${seg.dashLen} ${circumference - seg.dashLen}`}
            strokeDashoffset={circumference / 4 - seg.offset}
          />
        ))}
        <circle cx={cx} cy={cy} r={30} fill="#050505" />
      </svg>
      <div className="flex flex-col gap-2 min-w-0">
        {segments.map((seg, i) => (
          <div key={i} className="flex items-center gap-2 text-xs min-w-0">
            <div className="h-2 w-2 shrink-0 rounded-full" style={{ background: seg.color }} />
            <span className="text-white/55 truncate">{seg.label}</span>
            <span className="ml-auto pl-2 text-white/30 tabular-nums">
              {Math.round(seg.pct * 100)}%
            </span>
          </div>
        ))}
      </div>
    </div>
  );
}

// ─── Cohort retention bar ──────────────────────────────────────────────────

function CohortBar({
  lastMonthTotal,
  retained,
  rate,
}: {
  lastMonthTotal: number;
  retained: number;
  rate: number;
}) {
  return (
    <div className="space-y-3">
      <div className="flex items-end justify-between">
        <div>
          <p className="text-2xl font-bold text-white tabular-nums">{rate}%</p>
          <p className="text-xs text-white/35 mt-0.5">
            {retained} sur {lastMonthTotal} revenues
          </p>
        </div>
        <p className="text-[10px] text-white/25 text-right">
          Clientes du mois dernier
          <br />
          revenues ce mois-ci
        </p>
      </div>
      <div className="h-1.5 rounded-full overflow-hidden" style={{ background: "rgba(229,229,229,0.08)" }}>
        <div
          className="h-full rounded-full transition-all"
          style={{
            width: `${rate}%`,
            background: "linear-gradient(90deg, rgba(229,229,229,0.25) 0%, rgba(229,229,229,0.6) 100%)",
          }}
        />
      </div>
    </div>
  );
}

// ─── Data fetching ─────────────────────────────────────────────────────────

async function getAdminStats(shopId: string) {
  const admin = getSupabaseAdminClient();
  const now = new Date();
  const startOfMonth = new Date(now.getFullYear(), now.getMonth(), 1);
  const startOfLastMonth = new Date(now.getFullYear(), now.getMonth() - 1, 1);
  const endOfLastMonth = new Date(now.getFullYear(), now.getMonth(), 0, 23, 59, 59);
  const ninetyDaysAgo = new Date(now);
  ninetyDaysAgo.setDate(ninetyDaysAgo.getDate() - 90);
  const thirtyDaysAgo = new Date(now);
  thirtyDaysAgo.setDate(thirtyDaysAgo.getDate() - 30);

  const [totalRes, returnerRes, vouchersRes, walletRes, recentVisitsRes, allVisitsRes] =
    await Promise.all([
      admin
        .from("customers")
        .select("id", { count: "exact", head: true })
        .eq("shop_id", shopId),
      admin
        .from("customers")
        .select("id", { count: "exact", head: true })
        .eq("shop_id", shopId)
        .gt("visit_count", 3),
      admin
        .from("vouchers")
        .select("id", { count: "exact", head: true })
        .eq("shop_id", shopId)
        .gte("issued_at", startOfMonth.toISOString()),
      admin
        .from("push_subscriptions")
        .select("customer_id", { count: "exact", head: true })
        .eq("shop_id", shopId),
      admin
        .from("visits")
        .select("id, created_at, visit_count, tags, customer:customers(id, first_name, email)")
        .eq("shop_id", shopId)
        .order("created_at", { ascending: false })
        .limit(8),
      admin
        .from("visits")
        .select("created_at, customer_id, tags")
        .eq("shop_id", shopId)
        .gte("created_at", ninetyDaysAgo.toISOString())
        .limit(2000),
    ]);

  const allVisits = allVisitsRes.data ?? [];

  // Heatmap: grid[dayOfWeek 0=Mon][timeSlot 0=Matin 1=Aprèm 2=Soir]
  const heatmapGrid: number[][] = Array.from({ length: 7 }, () => [0, 0, 0]);
  for (const v of allVisits) {
    const d = new Date(v.created_at);
    const dow = (d.getDay() + 6) % 7;
    const h = d.getHours();
    const slot = h < 12 ? 0 : h < 17 ? 1 : 2;
    heatmapGrid[dow][slot]++;
  }

  // Donut: top tags from last 30 days
  const tagCount: Record<string, number> = {};
  for (const v of allVisits.filter((v) => new Date(v.created_at) >= thirtyDaysAgo)) {
    for (const tag of (v.tags as string[] | null) ?? []) {
      tagCount[tag] = (tagCount[tag] ?? 0) + 1;
    }
  }
  const topTags = Object.entries(tagCount)
    .sort((a, b) => b[1] - a[1])
    .slice(0, 5) as [string, number][];

  // Cohort retention
  const lastMonthVisitors = new Set(
    allVisits
      .filter((v) => {
        const d = new Date(v.created_at);
        return d >= startOfLastMonth && d <= endOfLastMonth;
      })
      .map((v) => v.customer_id)
  );
  const thisMonthVisitors = new Set(
    allVisits
      .filter((v) => new Date(v.created_at) >= startOfMonth)
      .map((v) => v.customer_id)
  );
  const retained = [...lastMonthVisitors].filter((id) => thisMonthVisitors.has(id)).length;
  const retentionCohort =
    lastMonthVisitors.size > 0 ? Math.round((retained / lastMonthVisitors.size) * 100) : 0;

  const total = totalRes.count ?? 0;
  const returners = returnerRes.count ?? 0;
  const walletCount = walletRes.count ?? 0;

  return {
    total,
    retentionRate: total > 0 ? Math.round((returners / total) * 100) : 0,
    vouchersThisMonth: vouchersRes.count ?? 0,
    walletRate: total > 0 ? Math.round((walletCount / total) * 100) : 0,
    recentVisits: (recentVisitsRes.data ?? []) as any[],
    heatmapGrid,
    topTags,
    cohort: { lastMonthTotal: lastMonthVisitors.size, retained, rate: retentionCohort },
  };
}

// ─── Main component ────────────────────────────────────────────────────────

export async function AdminCockpit() {
  const shopId = await getShopId();
  if (!shopId) return null;

  const stats = await getAdminStats(shopId);

  const today = new Intl.DateTimeFormat("fr-FR", {
    weekday: "long",
    day: "numeric",
    month: "long",
    year: "numeric",
  }).format(new Date());

  return (
    <div className="space-y-8">
      {/* En-tête */}
      <div>
        <h1 className="serif text-2xl font-semibold text-white">Vue d'ensemble</h1>
        <p className="mt-0.5 text-sm text-white/35 capitalize">{today}</p>
      </div>

      {/* KPI Cards */}
      <div className="grid grid-cols-2 gap-4 lg:grid-cols-4">
        <KpiCard
          label="Total clients"
          value={stats.total}
          icon={<Users className="h-4 w-4" />}
        />
        <KpiCard
          label="Taux de retour"
          value={`${stats.retentionRate}%`}
          sub="clientes revenues 3×+"
          icon={<Repeat2 className="h-4 w-4" />}
        />
        <KpiCard
          label="Remises ce mois"
          value={stats.vouchersThisMonth}
          sub="-20% accordées"
          icon={<Tag className="h-4 w-4" />}
        />
        <KpiCard
          label="Engagement wallet"
          value={`${stats.walletRate}%`}
          sub="notifications actives"
          icon={<Smartphone className="h-4 w-4" />}
        />
      </div>

      {/* Heatmap + Donut */}
      <div className="grid gap-4 lg:grid-cols-5">
        {/* Heatmap — 3/5 */}
        <div className="glass-card rounded-xl p-5 lg:col-span-3">
          <div className="mb-5">
            <p className="serif text-sm font-medium text-white">Intensité des passages</p>
            <p className="text-xs text-white/35 mt-0.5">Répartition sur 90 jours</p>
          </div>
          <VisitHeatmap grid={stats.heatmapGrid} />
        </div>

        {/* Donut — 2/5 */}
        <div className="glass-card rounded-xl p-5 lg:col-span-2">
          <div className="mb-5">
            <p className="serif text-sm font-medium text-white">Top catégories</p>
            <p className="text-xs text-white/35 mt-0.5">30 derniers jours</p>
          </div>
          <TagDonut tags={stats.topTags} />
        </div>
      </div>

      {/* Cohort retention */}
      <div className="glass-card rounded-xl p-5">
        <div className="mb-4">
          <p className="serif text-sm font-medium text-white">Rétention cohorte</p>
        </div>
        <CohortBar
          lastMonthTotal={stats.cohort.lastMonthTotal}
          retained={stats.cohort.retained}
          rate={stats.cohort.rate}
        />
      </div>

      {/* Derniers passages */}
      {stats.recentVisits.length > 0 && (
        <div>
          <div className="mb-3 flex items-center justify-between">
            <p className="text-[10px] font-medium uppercase tracking-widest text-white/35">
              Derniers passages
            </p>
            <Link
              href="/admin/customers"
              className="flex items-center gap-1 text-[11px] text-white/35 hover:text-white/60 transition-colors"
            >
              Tous les clients <ArrowRight className="h-3 w-3" />
            </Link>
          </div>
          <div
            className="glass-card rounded-xl overflow-hidden"
            style={{ borderColor: "rgba(229,229,229,0.1)" }}
          >
            {stats.recentVisits.map((visit: any, idx: number) => (
              <Link
                key={visit.id}
                href={`/admin/customers/${visit.customer?.id ?? ""}`}
                className="flex items-center justify-between px-4 py-3 transition-colors hover:bg-white/[0.03]"
                style={
                  idx > 0
                    ? { borderTop: "0.5px solid rgba(229,229,229,0.07)" }
                    : undefined
                }
              >
                <div className="flex items-center gap-3 min-w-0">
                  <div
                    className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full text-xs font-semibold"
                    style={{
                      background: "rgba(229,229,229,0.07)",
                      color: "rgba(229,229,229,0.5)",
                    }}
                  >
                    {visit.customer ? customerInitial(visit.customer) : "?"}
                  </div>
                  <div className="min-w-0">
                    <p className="truncate text-sm font-medium text-white/80">
                      {visit.customer ? formatCustomerName(visit.customer) : "—"}
                    </p>
                    {visit.tags?.length > 0 && (
                      <p className="text-xs text-white/30 truncate">{visit.tags.join(", ")}</p>
                    )}
                  </div>
                </div>
                <div className="ml-4 shrink-0 text-right">
                  <p className="text-xs text-white/30">{relativeTime(visit.created_at)}</p>
                  <p className="text-xs font-medium text-white/50">Visite {visit.visit_count}</p>
                </div>
              </Link>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}
