import { getShopId } from "@/lib/supabase/server";
import { getSupabaseAdminClient } from "@/lib/supabase/admin";
import { formatCustomerName, customerInitial } from "@/lib/utils";
import { Users, Repeat2, Tag, Smartphone, ArrowRight, TrendingUp, ShoppingBag, Crown } from "lucide-react";
import Link from "next/link";

// ─── Types internes ─────────────────────────────────────────────────────────

interface SpendDistItem { range: string; label: string; count: number; pct: number; }
interface TopSpenderItem {
  score: number;
  visits: number;
  customer: { id: string; first_name: string | null; last_name: string | null; email: string };
  rangeCount: Record<string, number>;
}

// ─── Constantes panier ──────────────────────────────────────────────────────

const SPEND_META = [
  { range: "<50",     label: "< 50€",    color: "rgba(99,102,241,0.75)"  },
  { range: "50-100",  label: "50–100€",  color: "rgba(251,191,36,0.75)"  },
  { range: "100-200", label: "100–200€", color: "rgba(249,115,22,0.75)"  },
  { range: "200+",    label: "200€ +",   color: "rgba(34,197,94,0.8)"    },
];
const SPEND_SCORE: Record<string, number> = { "<50": 1, "50-100": 2, "100-200": 3, "200+": 4 };

function dimColor(rgba: string, alpha: number) {
  return rgba.replace(/[\d.]+\)$/, `${alpha})`);
}

// ─── Relative time ──────────────────────────────────────────────────────────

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

// ─── KPI Card ───────────────────────────────────────────────────────────────

function KpiCard({
  label, value, sub, icon, accent,
}: {
  label: string; value: string | number; sub?: string;
  icon: React.ReactNode; accent?: string;
}) {
  return (
    <div
      className="relative overflow-hidden rounded-2xl p-5"
      style={{
        background: "linear-gradient(145deg, rgba(255,255,255,0.04) 0%, rgba(255,255,255,0.015) 100%)",
        border: "0.5px solid rgba(229,229,229,0.1)",
      }}
    >
      {accent && (
        <div className="absolute inset-x-0 top-0 h-0.5 rounded-t-2xl" style={{ background: accent }} />
      )}
      <div className="flex items-start justify-between">
        <div className="min-w-0">
          <p className="text-[10px] font-semibold uppercase tracking-widest text-white/35">{label}</p>
          <p className="mt-2.5 text-3xl font-black text-white tabular-nums leading-none">{value}</p>
          {sub && <p className="mt-1.5 text-[11px] text-white/30 leading-tight">{sub}</p>}
        </div>
        <div
          className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl"
          style={{ background: accent ? dimColor(accent, 0.15) : "rgba(255,255,255,0.05)" }}
        >
          <span style={{ color: accent ?? "rgba(229,229,229,0.3)" }}>{icon}</span>
        </div>
      </div>
    </div>
  );
}

// ─── Heatmap ────────────────────────────────────────────────────────────────

function VisitHeatmap({ grid }: { grid: number[][] }) {
  const days = ["Lun", "Mar", "Mer", "Jeu", "Ven", "Sam", "Dim"];
  const slots = ["Matin", "Aprèm", "Soir"];
  const maxVal = Math.max(...grid.flat(), 1);

  return (
    <div className="space-y-2">
      <div className="grid grid-cols-8 gap-1">
        <div />
        {days.map((d) => (
          <div key={d} className="text-center text-[10px] font-medium text-white/25">{d}</div>
        ))}
      </div>
      {slots.map((slot, s) => (
        <div key={slot} className="grid grid-cols-8 gap-1">
          <div className="flex items-center text-[10px] text-white/25 pr-1">{slot}</div>
          {grid.map((dayData, d) => {
            const intensity = dayData[s] / maxVal;
            const alpha = Math.max(0.04, intensity);
            const isHot = intensity > 0.6;
            const isMed = intensity > 0.3;
            const bg = isHot
              ? `rgba(34,197,94,${(0.15 + intensity * 0.5).toFixed(2)})`
              : isMed
              ? `rgba(134,239,172,${(0.08 + intensity * 0.25).toFixed(2)})`
              : `rgba(229,229,229,${(alpha * 0.3).toFixed(3)})`;
            return (
              <div
                key={d}
                className="h-8 rounded-md transition-colors"
                style={{ background: bg }}
                title={`${days[d]} ${slot} : ${dayData[s]} visite(s)`}
              />
            );
          })}
        </div>
      ))}
      <div className="flex items-center gap-1.5 pt-2">
        <span className="text-[9px] text-white/20">Faible</span>
        {["rgba(229,229,229,0.06)", "rgba(134,239,172,0.12)", "rgba(34,197,94,0.25)", "rgba(34,197,94,0.45)", "rgba(34,197,94,0.65)"].map((bg, i) => (
          <div key={i} className="h-2.5 w-5 rounded-sm" style={{ background: bg }} />
        ))}
        <span className="text-[9px] text-white/20">Fort</span>
      </div>
    </div>
  );
}

// ─── Donut catégories ───────────────────────────────────────────────────────

function TagDonut({ tags }: { tags: [string, number][] }) {
  if (tags.length === 0) {
    return (
      <div className="flex flex-col items-center justify-center py-6 gap-2">
        <Tag className="h-8 w-8 text-white/10" />
        <p className="text-sm text-white/25">Aucun tag ce mois-ci</p>
      </div>
    );
  }

  const palette = [
    "rgba(229,229,229,0.85)", "rgba(134,239,172,0.75)", "rgba(99,102,241,0.7)",
    "rgba(251,191,36,0.65)", "rgba(244,114,182,0.6)",
  ];
  const total = tags.reduce((s, [, n]) => s + n, 0) || 1;
  const r = 40; const cx = 56; const cy = 56;
  const circumference = 2 * Math.PI * r;
  let offset = 0;

  const segments = tags.map(([label, count], i) => {
    const pct = count / total;
    const dashLen = pct * circumference;
    const seg = { label, count, pct, dashLen, offset, color: palette[i % palette.length] };
    offset += dashLen;
    return seg;
  });

  return (
    <div className="flex items-center gap-5">
      <div className="relative shrink-0">
        <svg viewBox="0 0 112 112" width={100} height={100}>
          <circle cx={cx} cy={cy} r={r} fill="none" stroke="rgba(255,255,255,0.05)" strokeWidth={12} />
          {segments.map((seg, i) => (
            <circle
              key={i} cx={cx} cy={cy} r={r} fill="none"
              stroke={seg.color} strokeWidth={12} strokeLinecap="round"
              strokeDasharray={`${seg.dashLen - 1} ${circumference - seg.dashLen + 1}`}
              strokeDashoffset={circumference / 4 - seg.offset}
            />
          ))}
          <circle cx={cx} cy={cy} r={28} fill="#050505" />
          <text x={cx} y={cy - 5} textAnchor="middle" fontSize="13" fontWeight="700" fill="rgba(229,229,229,0.7)">{total}</text>
          <text x={cx} y={cy + 8} textAnchor="middle" fontSize="7" fill="rgba(229,229,229,0.3)">tags</text>
        </svg>
      </div>
      <div className="flex flex-col gap-2 min-w-0 flex-1">
        {segments.map((seg, i) => (
          <div key={i} className="flex items-center gap-2 min-w-0">
            <div className="h-2 w-2 shrink-0 rounded-full" style={{ background: seg.color }} />
            <span className="truncate text-xs text-white/50 flex-1">{seg.label}</span>
            <span className="shrink-0 text-xs font-semibold tabular-nums" style={{ color: seg.color }}>
              {Math.round(seg.pct * 100)}%
            </span>
          </div>
        ))}
      </div>
    </div>
  );
}

// ─── Rétention cohorte ──────────────────────────────────────────────────────

function CohortBar({ lastMonthTotal, retained, rate }: { lastMonthTotal: number; retained: number; rate: number }) {
  const color = rate >= 60 ? "rgba(34,197,94,0.8)" : rate >= 35 ? "rgba(251,191,36,0.7)" : "rgba(244,114,182,0.6)";

  return (
    <div className="space-y-4">
      <div className="flex items-end justify-between">
        <div>
          <p className="text-4xl font-black tabular-nums leading-none" style={{ color }}>{rate}%</p>
          <p className="mt-1 text-xs text-white/35">{retained} sur {lastMonthTotal} revenues ce mois-ci</p>
        </div>
        <div
          className="inline-flex items-center gap-1.5 rounded-full px-3 py-1.5 text-[11px] font-semibold"
          style={{
            background: rate >= 60 ? "rgba(34,197,94,0.1)" : "rgba(255,255,255,0.05)",
            color: rate >= 60 ? "rgba(134,239,172,0.8)" : "rgba(229,229,229,0.3)",
          }}
        >
          <TrendingUp className="h-3 w-3" />
          {rate >= 60 ? "Excellent" : rate >= 35 ? "Moyen" : "À améliorer"}
        </div>
      </div>
      <div className="relative h-2 overflow-hidden rounded-full" style={{ background: "rgba(255,255,255,0.07)" }}>
        <div
          className="absolute inset-y-0 left-0 rounded-full transition-all duration-700"
          style={{ width: `${Math.min(rate, 100)}%`, background: color }}
        />
      </div>
      <p className="text-[11px] text-white/25">Clientes venues le mois dernier et revenues ce mois-ci</p>
    </div>
  );
}

// ─── Répartition paniers ────────────────────────────────────────────────────

function SpendBar({ dist, total }: { dist: SpendDistItem[]; total: number }) {
  if (total === 0) {
    return (
      <div className="flex flex-col items-center justify-center py-8 gap-2">
        <ShoppingBag className="h-8 w-8 text-white/10" />
        <p className="text-sm text-white/25">Aucune donnée de panier</p>
        <p className="text-[11px] text-white/15">Les tranches apparaîtront au fil des passages</p>
      </div>
    );
  }

  return (
    <div className="space-y-4">
      {dist.map(({ range, label, count, pct }) => {
        const meta = SPEND_META.find((m) => m.range === range)!;
        return (
          <div key={range}>
            <div className="mb-1.5 flex items-center justify-between">
              <span className="text-xs text-white/55">{label}</span>
              <div className="flex items-baseline gap-1.5">
                <span className="text-xs font-bold tabular-nums" style={{ color: meta.color }}>{pct}%</span>
                <span className="text-[10px] text-white/25">({count})</span>
              </div>
            </div>
            <div className="relative h-2 rounded-full overflow-hidden" style={{ background: "rgba(255,255,255,0.06)" }}>
              <div
                className="absolute inset-y-0 left-0 rounded-full transition-all duration-700"
                style={{ width: `${pct}%`, background: meta.color }}
              />
            </div>
          </div>
        );
      })}
      <p className="text-[10px] text-white/20">{total} passage{total > 1 ? "s" : ""} avec panier renseigné</p>
    </div>
  );
}

// ─── Top acheteuses ─────────────────────────────────────────────────────────

function TopSpendersList({ spenders }: { spenders: TopSpenderItem[] }) {
  return (
    <div className="space-y-1.5">
      {spenders.map((s, i) => {
        const topRange = [...SPEND_META].reverse().find((m) => (s.rangeCount[m.range] ?? 0) > 0);
        const rankColor = i === 0 ? "rgba(251,191,36,0.9)" : i === 1 ? "rgba(229,229,229,0.5)" : i === 2 ? "rgba(205,127,50,0.7)" : "rgba(255,255,255,0.2)";

        return (
          <Link
            key={s.customer.id}
            href={`/admin/customers/${s.customer.id}`}
            className="flex items-center gap-3 rounded-xl px-4 py-3 transition-colors hover:bg-white/[0.03] active:bg-white/[0.05]"
            style={{ border: "0.5px solid rgba(229,229,229,0.07)" }}
          >
            {/* Rang */}
            <span className="w-5 shrink-0 text-center text-[11px] font-black tabular-nums" style={{ color: rankColor }}>
              #{i + 1}
            </span>

            {/* Avatar */}
            <div
              className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full text-sm font-bold"
              style={{ background: "rgba(34,197,94,0.1)", color: "rgba(134,239,172,0.8)" }}
            >
              {customerInitial(s.customer)}
            </div>

            {/* Nom + stats */}
            <div className="min-w-0 flex-1">
              <p className="truncate text-sm font-semibold text-white/80">{formatCustomerName(s.customer)}</p>
              <p className="text-[11px] text-white/30">{s.visits} visite{s.visits > 1 ? "s" : ""} tracées</p>
            </div>

            {/* Panier habituel */}
            {topRange && (
              <span
                className="shrink-0 rounded-full px-2.5 py-1 text-[11px] font-semibold"
                style={{
                  background: dimColor(topRange.color, 0.12),
                  color: topRange.color,
                  border: `0.5px solid ${dimColor(topRange.color, 0.3)}`,
                }}
              >
                {topRange.label}
              </span>
            )}

            <ArrowRight className="h-3.5 w-3.5 shrink-0 text-white/20" />
          </Link>
        );
      })}
    </div>
  );
}

// ─── Data fetching ──────────────────────────────────────────────────────────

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

  const [totalRes, returnerRes, vouchersRes, walletRes, recentVisitsRes, allVisitsRes, spendVisitsRes] =
    await Promise.all([
      admin.from("customers").select("id", { count: "exact", head: true }).eq("shop_id", shopId),
      admin.from("customers").select("id", { count: "exact", head: true }).eq("shop_id", shopId).gt("visit_count", 3),
      admin.from("vouchers").select("id", { count: "exact", head: true }).eq("shop_id", shopId).gte("issued_at", startOfMonth.toISOString()),
      admin.from("push_subscriptions").select("customer_id", { count: "exact", head: true }).eq("shop_id", shopId),
      admin.from("visits")
        .select("id, created_at, visit_count, tags, customer:customers(id, first_name, email)")
        .eq("shop_id", shopId)
        .order("created_at", { ascending: false })
        .limit(8),
      admin.from("visits")
        .select("created_at, customer_id, tags, spend_range")
        .eq("shop_id", shopId)
        .gte("created_at", ninetyDaysAgo.toISOString())
        .limit(2000),
      // Visites avec panier renseigné pour le classement acheteuses
      admin.from("visits")
        .select("customer_id, spend_range, customer:customers(id, first_name, last_name, email)")
        .eq("shop_id", shopId)
        .not("spend_range", "is", null)
        .gte("created_at", ninetyDaysAgo.toISOString())
        .limit(1000),
    ]);

  const allVisits = (allVisitsRes.data ?? []) as any[];

  // Heatmap
  const heatmapGrid: number[][] = Array.from({ length: 7 }, () => [0, 0, 0]);
  for (const v of allVisits) {
    const d = new Date(v.created_at);
    const dow = (d.getDay() + 6) % 7;
    const h = d.getHours();
    const slot = h < 12 ? 0 : h < 17 ? 1 : 2;
    heatmapGrid[dow][slot]++;
  }

  // Top catégories (30j)
  const tagCount: Record<string, number> = {};
  for (const v of allVisits.filter((v) => new Date(v.created_at) >= thirtyDaysAgo)) {
    for (const tag of (v.tags as string[] | null) ?? []) {
      tagCount[tag] = (tagCount[tag] ?? 0) + 1;
    }
  }
  const topTags = Object.entries(tagCount).sort((a, b) => b[1] - a[1]).slice(0, 5) as [string, number][];

  // Cohorte rétention
  const lastMonthVisitors = new Set(
    allVisits.filter((v) => { const d = new Date(v.created_at); return d >= startOfLastMonth && d <= endOfLastMonth; }).map((v) => v.customer_id)
  );
  const thisMonthVisitors = new Set(
    allVisits.filter((v) => new Date(v.created_at) >= startOfMonth).map((v) => v.customer_id)
  );
  const retained = [...lastMonthVisitors].filter((id) => thisMonthVisitors.has(id)).length;
  const retentionCohort = lastMonthVisitors.size > 0 ? Math.round((retained / lastMonthVisitors.size) * 100) : 0;

  // ─── Répartition paniers ──────────────────────────────────────────────────
  const allWithSpend = allVisits.filter((v) => v.spend_range);
  const spendTotal = allWithSpend.length;
  const spendDistribution: SpendDistItem[] = SPEND_META.map(({ range, label }) => {
    const count = allWithSpend.filter((v) => v.spend_range === range).length;
    return { range, label, count, pct: spendTotal > 0 ? Math.round((count / spendTotal) * 100) : 0 };
  });

  // ─── Top acheteuses (90j) ─────────────────────────────────────────────────
  const spendVisits = (spendVisitsRes.data ?? []) as any[];
  const customerMap: Record<string, TopSpenderItem> = {};
  for (const v of spendVisits) {
    if (!v.customer) continue;
    const cid = v.customer_id as string;
    const score = SPEND_SCORE[v.spend_range as string] ?? 0;
    if (!customerMap[cid]) {
      customerMap[cid] = { score: 0, visits: 0, customer: v.customer, rangeCount: {} };
    }
    customerMap[cid].score += score;
    customerMap[cid].visits++;
    customerMap[cid].rangeCount[v.spend_range] = (customerMap[cid].rangeCount[v.spend_range] ?? 0) + 1;
  }
  const topSpenders: TopSpenderItem[] = Object.values(customerMap)
    .sort((a, b) => b.score - a.score || b.visits - a.visits)
    .slice(0, 5);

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
    spendDistribution,
    spendTotal,
    topSpenders,
  };
}

// ─── Main component ─────────────────────────────────────────────────────────

export async function AdminCockpit() {
  const shopId = await getShopId();
  if (!shopId) return null;

  const stats = await getAdminStats(shopId);

  const today = new Intl.DateTimeFormat("fr-FR", {
    weekday: "long", day: "numeric", month: "long",
  }).format(new Date());

  return (
    <div className="space-y-8">
      {/* En-tête */}
      <div className="flex items-end justify-between">
        <div>
          <h1 className="text-2xl font-semibold text-white">Vue d&apos;ensemble</h1>
          <p className="mt-0.5 text-sm text-white/30 capitalize">{today}</p>
        </div>
        <Link
          href="/admin/customers"
          className="flex items-center gap-1.5 rounded-xl px-3.5 py-2 text-xs font-medium text-white/40 transition-colors hover:text-white/70"
          style={{ background: "rgba(255,255,255,0.04)", border: "0.5px solid rgba(229,229,229,0.08)" }}
        >
          Toutes les clientes <ArrowRight className="h-3 w-3" />
        </Link>
      </div>

      {/* KPI Cards */}
      <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
        <KpiCard
          label="Total clientes"
          value={stats.total}
          icon={<Users className="h-4 w-4" />}
          accent="rgba(99,102,241,0.7)"
        />
        <KpiCard
          label="Taux de retour"
          value={`${stats.retentionRate}%`}
          sub="revenues 3× ou +"
          icon={<Repeat2 className="h-4 w-4" />}
          accent="rgba(34,197,94,0.7)"
        />
        <KpiCard
          label="Remises ce mois"
          value={stats.vouchersThisMonth}
          sub="bons générés"
          icon={<Tag className="h-4 w-4" />}
          accent="rgba(251,191,36,0.7)"
        />
        <KpiCard
          label="Wallet actif"
          value={`${stats.walletRate}%`}
          sub="push activées"
          icon={<Smartphone className="h-4 w-4" />}
          accent="rgba(244,114,182,0.7)"
        />
      </div>

      {/* ─── Heatmap + Top catégories ──────────────────────────────────────── */}
      <div className="grid gap-4 lg:grid-cols-5">
        <div
          className="rounded-2xl p-5 lg:col-span-3"
          style={{
            background: "linear-gradient(145deg, rgba(255,255,255,0.04) 0%, rgba(255,255,255,0.015) 100%)",
            border: "0.5px solid rgba(229,229,229,0.1)",
          }}
        >
          <div className="mb-5">
            <p className="text-sm font-semibold text-white/80">Intensité des passages</p>
            <p className="mt-0.5 text-[11px] text-white/30">Répartition jour × créneau — 90 jours</p>
          </div>
          <VisitHeatmap grid={stats.heatmapGrid} />
        </div>

        <div
          className="rounded-2xl p-5 lg:col-span-2"
          style={{
            background: "linear-gradient(145deg, rgba(255,255,255,0.04) 0%, rgba(255,255,255,0.015) 100%)",
            border: "0.5px solid rgba(229,229,229,0.1)",
          }}
        >
          <div className="mb-5">
            <p className="text-sm font-semibold text-white/80">Top catégories</p>
            <p className="mt-0.5 text-[11px] text-white/30">30 derniers jours</p>
          </div>
          <TagDonut tags={stats.topTags} />
        </div>
      </div>

      {/* ─── Rétention + Répartition paniers ──────────────────────────────── */}
      <div className="grid gap-4 lg:grid-cols-5">
        <div
          className="rounded-2xl p-5 lg:col-span-2"
          style={{
            background: "linear-gradient(145deg, rgba(255,255,255,0.04) 0%, rgba(255,255,255,0.015) 100%)",
            border: "0.5px solid rgba(229,229,229,0.1)",
          }}
        >
          <div className="mb-5">
            <p className="text-sm font-semibold text-white/80">Rétention mensuelle</p>
            <p className="mt-0.5 text-[11px] text-white/30">Cohorte mois précédent → ce mois</p>
          </div>
          <CohortBar
            lastMonthTotal={stats.cohort.lastMonthTotal}
            retained={stats.cohort.retained}
            rate={stats.cohort.rate}
          />
        </div>

        <div
          className="rounded-2xl p-5 lg:col-span-3"
          style={{
            background: "linear-gradient(145deg, rgba(255,255,255,0.04) 0%, rgba(255,255,255,0.015) 100%)",
            border: "0.5px solid rgba(229,229,229,0.1)",
          }}
        >
          <div className="mb-5 flex items-start justify-between">
            <div>
              <p className="text-sm font-semibold text-white/80">Répartition des paniers</p>
              <p className="mt-0.5 text-[11px] text-white/30">90 derniers jours — tranches de dépense</p>
            </div>
            {stats.spendTotal > 0 && (
              <div
                className="rounded-full px-2.5 py-1 text-[11px] font-semibold"
                style={{ background: "rgba(34,197,94,0.1)", color: "rgba(134,239,172,0.7)" }}
              >
                {stats.spendTotal} tracés
              </div>
            )}
          </div>
          <SpendBar dist={stats.spendDistribution} total={stats.spendTotal} />
        </div>
      </div>

      {/* ─── Meilleures acheteuses ─────────────────────────────────────────── */}
      {stats.topSpenders.length > 0 && (
        <div>
          <div className="mb-4 flex items-center justify-between">
            <div>
              <div className="flex items-center gap-2">
                <Crown className="h-4 w-4 text-amber-400/70" />
                <p className="text-sm font-semibold text-white/80">Meilleures acheteuses</p>
              </div>
              <p className="mt-0.5 text-[11px] text-white/30 pl-6">
                Classées par panier moyen — 90 jours
              </p>
            </div>
            <Link
              href="/admin/marketing"
              className="flex items-center gap-1.5 rounded-xl px-3 py-2 text-[11px] font-medium text-white/40 transition-colors hover:text-white/70"
              style={{ background: "rgba(255,255,255,0.04)", border: "0.5px solid rgba(229,229,229,0.08)" }}
            >
              Créer une offre <ArrowRight className="h-3 w-3" />
            </Link>
          </div>
          <TopSpendersList spenders={stats.topSpenders} />
        </div>
      )}

      {/* ─── Derniers passages ─────────────────────────────────────────────── */}
      {stats.recentVisits.length > 0 && (
        <div>
          <div className="mb-3 flex items-center justify-between">
            <p className="text-[10px] font-semibold uppercase tracking-widest text-white/30">
              Derniers passages
            </p>
            <Link
              href="/admin/customers"
              className="flex items-center gap-1 text-[11px] text-white/30 hover:text-white/60 transition-colors"
            >
              Voir tout <ArrowRight className="h-3 w-3" />
            </Link>
          </div>
          <div
            className="rounded-2xl overflow-hidden"
            style={{ background: "rgba(255,255,255,0.025)", border: "0.5px solid rgba(229,229,229,0.09)" }}
          >
            {stats.recentVisits.map((visit: any, idx: number) => (
              <Link
                key={visit.id}
                href={`/admin/customers/${visit.customer?.id ?? ""}`}
                className="flex items-center gap-3 px-4 py-3.5 transition-colors hover:bg-white/[0.03] active:bg-white/[0.05]"
                style={idx > 0 ? { borderTop: "0.5px solid rgba(229,229,229,0.06)" } : undefined}
              >
                <div
                  className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full text-xs font-bold"
                  style={{ background: "rgba(229,229,229,0.07)", color: "rgba(229,229,229,0.5)" }}
                >
                  {visit.customer ? customerInitial(visit.customer) : "?"}
                </div>
                <div className="min-w-0 flex-1">
                  <p className="truncate text-sm font-semibold text-white/75">
                    {visit.customer ? formatCustomerName(visit.customer) : "—"}
                  </p>
                  {visit.tags?.length > 0 && (
                    <p className="mt-0.5 truncate text-[11px] text-white/30">{visit.tags.join(" · ")}</p>
                  )}
                </div>
                <div className="shrink-0 text-right">
                  <p className="text-[11px] text-white/30">{relativeTime(visit.created_at)}</p>
                  <p className="mt-0.5 text-[10px] font-semibold tabular-nums" style={{ color: "rgba(229,229,229,0.4)" }}>
                    #{visit.visit_count}
                  </p>
                </div>
              </Link>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}
