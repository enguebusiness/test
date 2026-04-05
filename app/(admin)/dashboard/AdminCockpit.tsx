import { getShopId } from "@/lib/supabase/server";
import { getSupabaseAdminClient } from "@/lib/supabase/admin";
import { formatCustomerName, customerInitial } from "@/lib/utils";
import { Users, Repeat2, Tag, Smartphone, ArrowRight, TrendingUp, Crown, Zap, Megaphone, RefreshCw } from "lucide-react";
import Link from "next/link";
import { PageWrapper } from "@/components/ui/PageWrapper";
import { KpiCardAnimated } from "./KpiCardAnimated";
import { TagDonutClient } from "./TagDonutClient";
import { VisitsChartClient } from "./VisitsChartClient";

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
  { range: "<50",     label: "< 50€",    color: "#5865F2" },
  { range: "50-100",  label: "50–100€",  color: "#34C759" },
  { range: "100-200", label: "100–200€", color: "#FF9500" },
  { range: "200+",    label: "200€ +",   color: "#FF375F" },
];
const SPEND_SCORE: Record<string, number> = { "<50": 1, "50-100": 2, "100-200": 3, "200+": 4 };

// ─── Design tokens ───────────────────────────────────────────────────────────
const T = {
  bg: "#F2F2F7",
  surface: "#FFFFFF",
  border: "#E5E5EA",
  text: "#1C1C1E",
  textSec: "#48484A",
  textTer: "#8E8E93",
  textQuaternary: "#6E6E73",
  accent: "#5865F2",
  accentLight: "#EEF0FF",
  radius: "24px",
  radiusSm: "12px",
  radiusXs: "8px",
};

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


// ─── Heatmap ────────────────────────────────────────────────────────────────

import { VisitHeatmap } from "./VisitHeatmap";


// ─── Rétention cohorte ──────────────────────────────────────────────────────

function CohortBar({ lastMonthTotal, retained, rate, totalCustomers }: { lastMonthTotal: number; retained: number; rate: number; totalCustomers: number }) {
  if (totalCustomers < 50) {
    return (
      <div className="flex flex-col items-center justify-center py-8 gap-2 text-center">
        <p className="text-sm font-semibold" style={{ color: T.textSec }}>Pas encore assez de données</p>
        <p className="text-[11px]" style={{ color: T.textQuaternary }}>Cette statistique s'affiche à partir de 50 client(e)s</p>
      </div>
    );
  }

  const color = rate >= 60 ? "#34C759" : rate >= 35 ? "#FF9500" : "#FF3B30";
  const bgColor = rate >= 60 ? "#E8FAF0" : rate >= 35 ? "#FFF3E0" : "#FFE5E5";
  const label = rate >= 60 ? "Excellent" : rate >= 35 ? "Moyen" : "À améliorer";

  return (
    <div className="space-y-4">
      <div className="flex items-end justify-between">
        <div>
          <p className="text-4xl font-black tabular-nums leading-none" style={{ color }}>{rate}%</p>
          <p className="mt-1 text-xs" style={{ color: T.textTer }}>
            {retained} sur {lastMonthTotal} sont revenu(e)s ce mois
          </p>
        </div>
        <div
          className="inline-flex items-center gap-1.5 rounded-full px-3 py-1.5 text-[11px] font-semibold"
          style={{ background: bgColor, color }}
        >
          <TrendingUp className="h-3 w-3" aria-hidden="true" />
          {label}
        </div>
      </div>
      <div
        role="progressbar"
        aria-valuenow={rate}
        aria-valuemin={0}
        aria-valuemax={100}
        aria-label={`Rétention : ${rate}%`}
        className="relative h-2 overflow-hidden rounded-full"
        style={{ background: "#F2F2F7" }}
      >
        <div
          className="absolute inset-y-0 left-0 rounded-full transition-all duration-700"
          style={{ width: `${Math.min(rate, 100)}%`, background: color }}
        />
      </div>
      <p className="text-[11px]" style={{ color: T.textQuaternary }}>
        Client(e)s venu(e)s le mois dernier et revenu(e)s ce mois-ci
      </p>
    </div>
  );
}

// ─── Top acheteuses ─────────────────────────────────────────────────────────

function TopSpendersList({ spenders }: { spenders: TopSpenderItem[] }) {
  return (
    <div className="space-y-1">
      {spenders.map((s, i) => {
        const topRange = [...SPEND_META].reverse().find((m) => (s.rangeCount[m.range] ?? 0) > 0);
        const rankColors = ["#FF9500", "#8E8E93", "#A0522D", T.textQuaternary, T.textQuaternary];
        const rankColor = rankColors[i] ?? T.textQuaternary;

        return (
          <Link
            key={s.customer.id}
            href={`/admin/customers/${s.customer.id}`}
            aria-label={`Voir la fiche de ${formatCustomerName(s.customer)}, ${s.visits} visite${s.visits > 1 ? "s" : ""}`}
            className="flex items-center gap-3 rounded-2xl px-4 py-3 transition-all hover:bg-[#F2F2F7] active:bg-[#E5E5EA] active:scale-[0.98]"
          >
            <span className="w-5 shrink-0 text-center text-[11px] font-black tabular-nums" style={{ color: rankColor }}>
              #{i + 1}
            </span>
            <div
              className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full text-sm font-bold"
              style={{ background: T.accentLight, color: T.accent }}
            >
              {customerInitial(s.customer)}
            </div>
            <div className="min-w-0 flex-1">
              <p className="truncate text-sm font-semibold" style={{ color: T.text }}>{formatCustomerName(s.customer)}</p>
              <p className="text-[11px]" style={{ color: T.textTer }}>{s.visits} visite{s.visits > 1 ? "s" : ""} tracées</p>
            </div>
            {topRange && (
              <span
                className="shrink-0 rounded-full px-2.5 py-1 text-[11px] font-semibold"
                style={{
                  background: `${topRange.color}18`,
                  color: topRange.color,
                  border: `1px solid ${topRange.color}30`,
                }}
              >
                {topRange.label}
              </span>
            )}
            <ArrowRight className="h-3.5 w-3.5 shrink-0" aria-hidden="true" style={{ color: T.textQuaternary }} />
          </Link>
        );
      })}
    </div>
  );
}

// ─── Impact programme ───────────────────────────────────────────────────────

function ProgramImpact({
  visitsThisMonth,
  loyalVisitsThisMonth,
  secondVisitRate,
  newVisitsThisMonth,
  vouchersThisMonth,
}: {
  visitsThisMonth: number;
  loyalVisitsThisMonth: number;
  secondVisitRate: number;
  newVisitsThisMonth: number;
  vouchersThisMonth: number;
}) {
  const loyalPct = visitsThisMonth > 0 ? Math.round((loyalVisitsThisMonth / visitsThisMonth) * 100) : 0;

  return (
    <div
      className="rounded-3xl p-5"
      style={{ background: T.accentLight, border: `1px solid #C7CCFF` }}
    >
      <div className="mb-4 flex items-center justify-between">
        <div className="flex items-center gap-2">
          <div
            className="flex h-7 w-7 items-center justify-center rounded-lg"
            style={{ background: T.accent }}
          >
            <Zap className="h-3.5 w-3.5 text-white" aria-hidden="true" />
          </div>
          <div>
            <p className="text-sm font-semibold" style={{ color: T.accent }}>Ce mois en un coup d'œil</p>
          </div>
        </div>
        {loyalPct > 0 && (
          <span
            className="rounded-full px-2.5 py-1 text-[11px] font-bold"
            style={{ background: T.accent, color: "#FFFFFF" }}
          >
            {loyalPct}% de retours
          </span>
        )}
      </div>
      <div className="grid grid-cols-3 gap-4">
        <div>
          <p className="text-2xl font-black tabular-nums leading-none" style={{ color: T.accent }}>
            {visitsThisMonth}
          </p>
          <p className="mt-1 text-[11px] font-semibold uppercase tracking-widest" style={{ color: "#4338CA" }}>
            passages
          </p>
          {loyalVisitsThisMonth > 0 && (
            <p className="mt-0.5 text-[11px]" style={{ color: "#4338CA" }}>dont {loyalVisitsThisMonth} revenu(e)s</p>
          )}
        </div>
        <div>
          <p className="text-2xl font-black tabular-nums leading-none" style={{ color: T.accent }}>
            {secondVisitRate > 0 ? `${secondVisitRate}%` : "—"}
          </p>
          <p className="mt-1 text-[11px] font-semibold uppercase tracking-widest" style={{ color: "#4338CA" }}>
            Reviennent 2 fois
          </p>
          {secondVisitRate > 0 && (
            <p className="mt-0.5 text-[11px]" style={{ color: "#4338CA" }}>Plus ce chiffre est haut, mieux c'est.</p>
          )}
        </div>
        <div>
          <p className="text-2xl font-black tabular-nums leading-none" style={{ color: T.accent }}>
            {vouchersThisMonth}
          </p>
          <p className="mt-1 text-[11px] font-semibold uppercase tracking-widest" style={{ color: "#4338CA" }}>
            remises
          </p>
        </div>
      </div>
      {visitsThisMonth > 0 && (
        <div className="mt-5 pt-4" style={{ borderTop: `1px solid #C7CCFF` }}>
          <div className="mb-2.5 flex items-center justify-between">
            <p className="text-[11px] font-semibold" style={{ color: "#4338CA" }}>Nouveaux(elles) client(e)s / Habitué(e)s</p>
            <p className="text-[11px] tabular-nums" style={{ color: "#4338CA" }}>
              {newVisitsThisMonth} nouveaux(elles) · {loyalVisitsThisMonth} revenu(e)s
            </p>
          </div>
          <div
            role="progressbar"
            aria-valuenow={loyalPct}
            aria-valuemin={0}
            aria-valuemax={100}
            aria-label={`${loyalPct}% de passages habitués`}
            className="relative h-2 overflow-hidden rounded-full"
            style={{ background: "#C7CCFF" }}
          >
            <div
              className="absolute inset-y-0 left-0 rounded-full transition-all duration-700"
              style={{ width: `${loyalPct}%`, background: T.accent }}
            />
          </div>
          <p className="mt-1.5 text-[11px]" style={{ color: "#4338CA" }}>
            {loyalPct}% des passages ce mois viennent de client(e)s connu(e)s
          </p>
        </div>
      )}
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

  const sixtyDaysAgo = new Date(now);
  sixtyDaysAgo.setDate(sixtyDaysAgo.getDate() - 60);

  const [totalRes, returnerRes, vouchersRes, appleWalletRes, googleWalletRes, walletAnyRes, webPushRes, recentVisitsRes, allVisitsRes, spendVisitsRes, secondVisitRes, inactiveRes, prevVouchersRes] =
    await Promise.all([
      admin.from("customers").select("id", { count: "exact", head: true }).eq("shop_id", shopId),
      admin.from("customers").select("id", { count: "exact", head: true }).eq("shop_id", shopId).gt("visit_count", 3),
      admin.from("vouchers").select("id", { count: "exact", head: true }).eq("shop_id", shopId).gte("issued_at", startOfMonth.toISOString()),
      // Wallet Apple (apple_push_token enregistré)
      admin.from("customers").select("id", { count: "exact", head: true }).eq("shop_id", shopId).not("apple_push_token", "is", null),
      // Wallet Google (google_wallet_object_id enregistré)
      admin.from("customers").select("id", { count: "exact", head: true }).eq("shop_id", shopId).not("google_wallet_object_id", "is", null),
      // Au moins un wallet actif (Apple OU Google)
      admin.from("customers").select("id", { count: "exact", head: true }).eq("shop_id", shopId).or("apple_push_token.not.is.null,google_wallet_object_id.not.is.null"),
      // Abonnements push web (PWA)
      admin.from("push_subscriptions").select("customer_id", { count: "exact", head: true }).eq("shop_id", shopId),
      admin.from("visits")
        .select("id, created_at, visit_count, tags, customer:customers(id, first_name, email)")
        .eq("shop_id", shopId)
        .order("created_at", { ascending: false })
        .limit(8),
      admin.from("visits")
        .select("created_at, customer_id, tags, spend_range, visit_count")
        .eq("shop_id", shopId)
        .gte("created_at", ninetyDaysAgo.toISOString())
        .limit(2000),
      admin.from("visits")
        .select("customer_id, spend_range, customer:customers(id, first_name, last_name, email)")
        .eq("shop_id", shopId)
        .not("spend_range", "is", null)
        .gte("created_at", ninetyDaysAgo.toISOString())
        .limit(1000),
      admin.from("customers").select("id", { count: "exact", head: true }).eq("shop_id", shopId).gte("visit_count", 2),
      // Clients inactifs (opted-in, pas vus depuis 30j)
      admin.from("customers").select("id", { count: "exact", head: true }).eq("shop_id", shopId).eq("opted_in", true).is("unsubscribed_at", null).not("last_visit_at", "is", null).lt("last_visit_at", thirtyDaysAgo.toISOString()),
      // Bons du mois précédent (pour delta)
      admin.from("vouchers").select("id", { count: "exact", head: true }).eq("shop_id", shopId).gte("issued_at", startOfLastMonth.toISOString()).lte("issued_at", endOfLastMonth.toISOString()),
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

  // Top catégories (30j) — regroupées par catégorie parente
  const tagCount: Record<string, number> = {};
  for (const v of allVisits.filter((v) => new Date(v.created_at) >= thirtyDaysAgo)) {
    for (const tag of (v.tags as string[] | null) ?? []) {
      const parent = tag.split(/\s*>\s*/)[0].trim();
      tagCount[parent] = (tagCount[parent] ?? 0) + 1;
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

  // Répartition paniers
  const allWithSpend = allVisits.filter((v) => v.spend_range);
  const spendTotal = allWithSpend.length;
  const spendDistribution: SpendDistItem[] = SPEND_META.map(({ range, label }) => {
    const count = allWithSpend.filter((v) => v.spend_range === range).length;
    return { range, label, count, pct: spendTotal > 0 ? Math.round((count / spendTotal) * 100) : 0 };
  });

  // Top acheteuses (90j)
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

  // Impact programme ce mois
  const SPEND_MID: Record<string, number> = { "<50": 35, "50-100": 75, "100-200": 150, "200+": 260 };
  const visitsThisMonth = allVisits.filter((v) => new Date(v.created_at) >= startOfMonth);
  const loyalVisitsThisMonth = visitsThisMonth.filter((v) => (v.visit_count ?? 0) > 1).length;
  const newVisitsThisMonth = visitsThisMonth.length - loyalVisitsThisMonth;

  // Signal santé : 30 derniers jours vs 30 jours précédents
  const last30Visits = allVisits.filter((v) => new Date(v.created_at) >= thirtyDaysAgo).length;
  const prev30Visits = allVisits.filter((v) => { const d = new Date(v.created_at); return d >= sixtyDaysAgo && d < thirtyDaysAgo; }).length;
  const visitDelta = last30Visits - prev30Visits;
  const visitDeltaPct = prev30Visits > 0 ? Math.round((visitDelta / prev30Visits) * 100) : 0;

  const total = totalRes.count ?? 0;
  const returners = returnerRes.count ?? 0;
  const walletApple = appleWalletRes.count ?? 0;
  const walletGoogle = googleWalletRes.count ?? 0;
  const walletTotal = walletAnyRes.count ?? 0;
  const webPushCount = webPushRes.count ?? 0;
  const inactiveCount = inactiveRes.count ?? 0;

  // Panier moyen pondéré (90j)
  const avgBasket = allWithSpend.length > 0
    ? Math.round(allWithSpend.reduce((sum, v) => sum + (SPEND_MID[v.spend_range as string] ?? 0), 0) / allWithSpend.length)
    : 0;

  // Indice 2ème visite
  const secondVisitCount = secondVisitRes.count ?? 0;
  const secondVisitRate = total > 0 ? Math.round((secondVisitCount / total) * 100) : 0;

  // Delta bons
  const vouchersThisMonth = vouchersRes.count ?? 0;
  const vouchersPrevMonth = prevVouchersRes.count ?? 0;
  const voucherDelta = vouchersThisMonth - vouchersPrevMonth;

  // Membres récupérés : clients qui reviennent après 30j+ d'inactivité
  // Critère : visite dans les 30 derniers jours ET aucune visite dans les 31-60j précédents
  // mais au moins une visite entre 61-90j (prouve qu'ils étaient là avant)
  const visitsByCustomer: Record<string, string[]> = {};
  for (const v of allVisits) {
    if (!visitsByCustomer[v.customer_id]) visitsByCustomer[v.customer_id] = [];
    visitsByCustomer[v.customer_id].push(v.created_at);
  }
  const now30 = new Date(Date.now() - 30 * 86_400_000);
  const now60 = new Date(Date.now() - 60 * 86_400_000);
  let recoveredCount = 0;
  for (const visits of Object.values(visitsByCustomer)) {
    const hasRecent = visits.some(d => new Date(d) >= now30);
    const hasMid = visits.some(d => { const dt = new Date(d); return dt >= now60 && dt < now30; });
    if (hasRecent && !hasMid) recoveredCount++;
  }

  // Opportunités du jour : clients à 1 visite d'une récompense
  const { data: rulesData } = await (admin as any)
    .from("reward_rules")
    .select("visit_threshold, reward_label, reward_type, reward_pct, reward_amount_euros")
    .eq("shop_id", shopId)
    .eq("active", true)
    .order("is_default", { ascending: false })
    .limit(1);
  const defaultRule = ((rulesData as any[])?.[0] ?? null) as { visit_threshold: number; reward_label: string | null; reward_type: string; reward_pct: number | null; reward_amount_euros: number | null } | null;
  const threshold = defaultRule?.visit_threshold ?? 0;

  let nearThresholdCustomers: { id: string; first_name: string | null; last_name: string | null; email: string; visit_count: number }[] = [];
  if (threshold >= 2) {
    const nearVals: number[] = [];
    for (let i = 1; i <= 30; i++) nearVals.push(i * threshold - 1);
    const { data: nearData } = await (admin as any)
      .from("customers")
      .select("id, first_name, last_name, email, visit_count")
      .eq("shop_id", shopId)
      .eq("opted_in", true)
      .is("unsubscribed_at", null)
      .in("visit_count", nearVals)
      .gte("last_visit_at", thirtyDaysAgo.toISOString())
      .order("last_visit_at", { ascending: false })
      .limit(5);
    nearThresholdCustomers = (nearData as any[]) ?? [];
  }

  return {
    total,
    retentionRate: total > 0 ? Math.round((returners / total) * 100) : 0,
    vouchersThisMonth,
    voucherDelta,
    walletApple,
    walletGoogle,
    walletTotal,
    webPushCount,
    avgBasket,
    inactiveCount,
    last30Visits,
    visitDelta,
    visitDeltaPct,
    recentVisits: (recentVisitsRes.data ?? []) as any[],
    heatmapGrid,
    topTags,
    cohort: { lastMonthTotal: lastMonthVisitors.size, retained, rate: retentionCohort },
    spendDistribution,
    spendTotal,
    topSpenders,
    programImpact: {
      visitsThisMonth: visitsThisMonth.length,
      loyalVisitsThisMonth,
      secondVisitRate,
      newVisitsThisMonth,
      vouchersThisMonth,
    },
    nearThresholdCustomers,
    defaultRule,
    recoveredCount,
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

  const healthIsPositive = stats.visitDelta >= 0;
  const healthColor = healthIsPositive ? "#34C759" : "#FF3B30";
  const healthBg = healthIsPositive ? "#E8FAF0" : "#FFE5E5";
  const healthBorder = healthIsPositive ? "#BBF7D0" : "#FECACA";

  return (
    <PageWrapper className="space-y-5">
      {/* En-tête */}
      <div className="flex items-end justify-between">
        <div>
          <h1 className="text-2xl font-bold" style={{ color: T.text }}>Vue d&apos;ensemble</h1>
          <p className="mt-0.5 text-sm capitalize" style={{ color: T.textTer }}>{today}</p>
        </div>
        <Link
          href="/admin/customers"
          className="flex items-center gap-1.5 rounded-xl px-3.5 py-2.5 text-xs font-medium transition-all hover:opacity-80"
          style={{ background: T.accentLight, color: T.accent, border: `1px solid #C7CCFF` }}
        >
          Tous(tes) les client(e)s <ArrowRight className="h-3 w-3" aria-hidden="true" />
        </Link>
      </div>

      {/* Signal santé */}
      {stats.last30Visits > 0 && (
        <div
          className="flex items-center gap-3 rounded-2xl px-4 py-3"
          style={{ background: healthBg, border: `1px solid ${healthBorder}` }}
        >
          <TrendingUp className="h-4 w-4 shrink-0" aria-hidden="true" style={{ color: healthColor }} />
          <div className="flex-1 min-w-0">
            <p className="text-sm font-semibold" style={{ color: healthColor }}>
              {stats.last30Visits} passages ces 30 derniers jours
              {stats.visitDeltaPct !== 0 && (
                <span className="ml-2 text-[12px] font-normal">
                  ({stats.visitDelta > 0 ? "+" : ""}{stats.visitDeltaPct}% vs le mois précédent)
                </span>
              )}
            </p>
          </div>
          {stats.inactiveCount > 0 && (
            <Link
              href="/admin/campagnes"
              className="flex shrink-0 items-center gap-1.5 rounded-xl px-3 py-2 text-[11px] font-semibold transition-all hover:opacity-80"
              style={{ background: "#FF9500", color: "#fff" }}
            >
              <Megaphone className="h-3 w-3" aria-hidden="true" />
              Relancer {stats.inactiveCount} silencieux
            </Link>
          )}
        </div>
      )}

      {/* Graphique visites + KPI cards */}
      <VisitsChartClient
        totalMembers={stats.total}
        vouchersThisMonth={stats.vouchersThisMonth}
      />

      {/* Membres récupérés */}
      {stats.recoveredCount > 0 && (
        <div className="bento-card p-5">
          <div className="flex items-center gap-3">
            <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-2xl"
              style={{ background: "#E8FAF0" }}>
              <RefreshCw className="h-4 w-4" style={{ color: "#34C759" }} />
            </div>
            <div className="flex-1 min-w-0">
              <p className="text-sm font-semibold" style={{ color: T.text }}>
                {stats.recoveredCount} client{stats.recoveredCount > 1 ? "s" : ""} récupéré{stats.recoveredCount > 1 ? "s" : ""}
              </p>
              <p className="text-[11px]" style={{ color: T.textTer }}>
                Revenu{stats.recoveredCount > 1 ? "s" : ""} ces 30 jours après 30j+ d&apos;absence
              </p>
            </div>
            <Link
              href="/admin/segments"
              className="flex shrink-0 items-center gap-1.5 rounded-xl px-3 py-2 text-[11px] font-semibold transition-all hover:opacity-80"
              style={{ background: "#E8FAF0", color: "#16A34A" }}
            >
              Voir les segments <ArrowRight className="h-3 w-3" aria-hidden="true" />
            </Link>
          </div>
        </div>
      )}

      {/* À faire aujourd'hui */}
      <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
        {stats.inactiveCount > 0 && (
          <Link href="/admin/segments" className="bento-card p-4 flex items-center gap-3 transition-all hover:shadow-sm">
            <span className="text-lg">📩</span>
            <div className="min-w-0 flex-1">
              <p className="text-sm font-semibold" style={{ color: T.text }}>{stats.inactiveCount} clients à relancer</p>
              <p className="text-[11px]" style={{ color: T.textTer }}>Inactifs depuis 30+ jours</p>
            </div>
            <ArrowRight className="h-3.5 w-3.5 shrink-0" style={{ color: T.textTer }} />
          </Link>
        )}
        {stats.vouchersThisMonth > 0 && (
          <Link href="/admin/campagnes" className="bento-card p-4 flex items-center gap-3 transition-all hover:shadow-sm">
            <span className="text-lg">🎁</span>
            <div className="min-w-0 flex-1">
              <p className="text-sm font-semibold" style={{ color: T.text }}>{stats.vouchersThisMonth} récompenses ce mois</p>
              <p className="text-[11px]" style={{ color: T.textTer }}>Bons envoyés automatiquement</p>
            </div>
            <ArrowRight className="h-3.5 w-3.5 shrink-0" style={{ color: T.textTer }} />
          </Link>
        )}
        <Link href="/admin/segments" className="bento-card p-4 flex items-center gap-3 transition-all hover:shadow-sm">
          <span className="text-lg">⭐</span>
          <div className="min-w-0 flex-1">
            <p className="text-sm font-semibold" style={{ color: T.text }}>Voir les segments</p>
            <p className="text-[11px]" style={{ color: T.textTer }}>VIP, actifs, inactifs, perdus</p>
          </div>
          <ArrowRight className="h-3.5 w-3.5 shrink-0" style={{ color: T.textTer }} />
        </Link>
      </div>

      {/* Opportunités du jour */}
      {stats.nearThresholdCustomers.length > 0 && stats.defaultRule && (
        <div className="bento-card overflow-hidden">
          <div className="flex items-center justify-between px-5 py-4" style={{ borderBottom: `1px solid #F2F2F7` }}>
            <div>
              <p className="text-[11px] font-bold uppercase tracking-widest" style={{ color: T.textTer }}>Opportunités du jour</p>
              <p className="mt-0.5 text-xs" style={{ color: T.textSec }}>À 1 visite d&apos;une récompense</p>
            </div>
            <span
              className="rounded-full px-2.5 py-1 text-[11px] font-bold"
              style={{ background: "#FF950018", color: "#FF9500", border: "1px solid #FF950030" }}
            >
              {stats.nearThresholdCustomers.length} client{stats.nearThresholdCustomers.length > 1 ? "s" : ""}
            </span>
          </div>
          {stats.nearThresholdCustomers.map((c, idx) => {
            const rule = stats.defaultRule!;
            const rewardLabel = rule.reward_label ??
              (rule.reward_type === "voucher_pct" ? `${rule.reward_pct}% de remise` :
               rule.reward_type === "voucher_fixed" ? `${rule.reward_amount_euros}€ offerts` : "Cadeau");
            return (
              <div
                key={c.id}
                className="flex items-center gap-3 px-5 py-3.5"
                style={idx > 0 ? { borderTop: `1px solid #F2F2F7` } : undefined}
              >
                <div
                  className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full text-xs font-bold"
                  style={{ background: "#FF950018", color: "#FF9500" }}
                >
                  {customerInitial(c)}
                </div>
                <div className="min-w-0 flex-1">
                  <p className="truncate text-sm font-semibold" style={{ color: T.text }}>{formatCustomerName(c)}</p>
                  <p className="text-[11px]" style={{ color: T.textTer }}>Visite {c.visit_count} · prochaine 🎁 {rewardLabel}</p>
                </div>
                <Link
                  href={`/admin/customers/${c.id}`}
                  className="flex items-center gap-1 rounded-xl px-3 py-1.5 text-[11px] font-semibold transition-all hover:opacity-80"
                  style={{ background: T.accentLight, color: T.accent }}
                >
                  Fiche <ArrowRight className="h-3 w-3" aria-hidden="true" />
                </Link>
              </div>
            );
          })}
        </div>
      )}

      {/* Derniers passages */}
      {stats.recentVisits.length > 0 && (
        <div className="bento-card overflow-hidden">
          <div
            className="flex items-center justify-between px-5 py-4"
            style={{ borderBottom: `1px solid #F2F2F7` }}
          >
            <p className="text-[11px] font-bold uppercase tracking-widest" style={{ color: T.textTer }}>
              Passages récents
            </p>
            <Link
              href="/admin/customers"
              className="flex items-center gap-1 text-[11px] font-medium transition-colors"
              style={{ color: T.accent }}
            >
              Voir tout <ArrowRight className="h-3 w-3" aria-hidden="true" />
            </Link>
          </div>
          {stats.recentVisits.map((visit: any, idx: number) => (
            <div
              key={visit.id}
              className="flex items-center gap-3 px-5 py-3.5"
              style={idx > 0 ? { borderTop: `1px solid #F2F2F7` } : undefined}
            >
              <Link
                href={`/admin/customers/${visit.customer?.id ?? ""}`}
                className="flex items-center gap-3 min-w-0 flex-1 transition-all hover:opacity-75 active:scale-[0.99]"
              >
                <div
                  className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full text-xs font-bold"
                  style={{ background: T.accentLight, color: T.accent }}
                >
                  {visit.customer ? customerInitial(visit.customer) : "?"}
                </div>
                <div className="min-w-0 flex-1">
                  <p className="truncate text-sm font-semibold" style={{ color: T.text }}>
                    {visit.customer ? formatCustomerName(visit.customer) : "—"}
                  </p>
                  {visit.tags?.length > 0 && (
                    <p className="mt-0.5 truncate text-[11px]" style={{ color: T.textTer }}>{visit.tags.join(" · ")}</p>
                  )}
                </div>
                <div className="shrink-0 text-right">
                  <p className="text-[12px] font-medium" style={{ color: T.textTer }}>{relativeTime(visit.created_at)}</p>
                  <p className="mt-0.5 text-[10px] tabular-nums" style={{ color: T.textQuaternary }}>
                    visite n°{visit.visit_count}
                  </p>
                </div>
              </Link>
              {visit.customer?.id && (
                <Link
                  href={`/admin/campagnes?customer=${visit.customer.id}`}
                  className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full transition-all hover:opacity-80"
                  style={{ background: T.accentLight }}
                  title="Envoyer un message"
                >
                  <Megaphone className="h-3.5 w-3.5" style={{ color: T.accent }} />
                </Link>
              )}
            </div>
          ))}
        </div>
      )}

      {/* KPI wallet + programme */}
      <div className="grid grid-cols-2 gap-3 md:grid-cols-2">
        <KpiCardAnimated
          label="Carte sur téléphone"
          value={stats.walletTotal}
          sub={stats.walletApple > 0 || stats.walletGoogle > 0
            ? `${stats.walletApple} Apple · ${stats.walletGoogle} Google`
            : "aucun wallet installé"}
          icon={<Smartphone className="h-4 w-4" />}
        />
        <KpiCardAnimated
          label="Bons envoyés"
          value={stats.vouchersThisMonth}
          delta={{ value: stats.voucherDelta }}
          sub="ce mois-ci"
          icon={<Tag className="h-4 w-4" />}
        />
      </div>

      {/* Impact programme */}
      <ProgramImpact {...stats.programImpact} />

      {/* Heatmap + Top catégories */}
      <div className="grid gap-3 lg:grid-cols-5">
        <div className="bento-card p-5 lg:col-span-3">
          <div className="mb-5">
            <p className="text-sm font-semibold" style={{ color: T.text }}>Quand vos client(e)s viennent</p>
            <p className="mt-0.5 text-[11px]" style={{ color: T.textTer }}>Jours et horaires les plus chargés — 90 jours</p>
          </div>
          <VisitHeatmap grid={stats.heatmapGrid} />
        </div>

        <div className="bento-card p-5 lg:col-span-2">
          <div className="mb-5">
            <p className="text-sm font-semibold" style={{ color: T.text }}>Ce qu'achètent vos client(e)s</p>
            <p className="mt-0.5 text-[11px]" style={{ color: T.textTer }}>30 derniers jours</p>
          </div>
          <TagDonutClient tags={stats.topTags} />
        </div>
      </div>

      {/* Rétention */}
      <div className="bento-card p-5">
        <div className="mb-5">
          <p className="text-sm font-semibold" style={{ color: T.text }}>Revenu(e)s ce mois</p>
          <p className="mt-0.5 text-[11px]" style={{ color: T.textTer }}>Parmi ceux(elles) venu(e)s le mois dernier</p>
        </div>
        <CohortBar
          lastMonthTotal={stats.cohort.lastMonthTotal}
          retained={stats.cohort.retained}
          rate={stats.cohort.rate}
          totalCustomers={stats.total}
        />
      </div>

      {/* Meilleures acheteuses */}
      {stats.topSpenders.length > 0 && (
        <div className="bento-card p-5">
          <div className="mb-4 flex items-center justify-between">
            <div>
              <div className="flex items-center gap-2">
                <Crown className="h-4 w-4" aria-hidden="true" style={{ color: "#FF9500" }} />
                <p className="text-sm font-semibold" style={{ color: T.text }}>Vos meilleur(e)s client(e)s</p>
              </div>
              <p className="mt-0.5 text-[11px] pl-6" style={{ color: T.textTer }}>
                Sur 90 jours
              </p>
            </div>
            <Link
              href="/admin/campagnes"
              className="flex items-center gap-1.5 rounded-xl px-3 py-2 text-[11px] font-medium transition-all"
              style={{ background: T.accentLight, color: T.accent, border: `1px solid #C7CCFF` }}
            >
              Leur envoyer un message <ArrowRight className="h-3 w-3" aria-hidden="true" />
            </Link>
          </div>
          <TopSpendersList spenders={stats.topSpenders} />
        </div>
      )}
    </PageWrapper>
  );
}
