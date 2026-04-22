import { getAdminSession } from "@/lib/session";
import { getDb } from "@/lib/db/client";
import { shopKey, decryptRow } from "@/lib/db/crypto";
import { formatCustomerName, customerInitial } from "@/lib/utils";
import { Users, Repeat2, Tag, Smartphone, ArrowRight, TrendingUp, Zap, Megaphone, RefreshCw, Inbox, Gift, Star } from "lucide-react";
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
        <p className="text-xs" style={{ color: T.textQuaternary }}>Cette statistique s'affiche à partir de 50 client(e)s</p>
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
          className="inline-flex items-center gap-1.5 rounded-full px-3 py-1.5 text-xs font-semibold"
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
      <p className="text-xs" style={{ color: T.textQuaternary }}>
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
            <span className="w-5 shrink-0 text-center text-xs font-black tabular-nums" style={{ color: rankColor }}>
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
              <p className="text-xs" style={{ color: T.textTer }}>{s.visits} visite{s.visits > 1 ? "s" : ""} tracées</p>
            </div>
            {topRange && (
              <span
                className="shrink-0 rounded-full px-2.5 py-1 text-xs font-semibold"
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
            className="rounded-full px-2.5 py-1 text-xs font-bold"
            style={{ background: T.accent, color: "#FFFFFF" }}
          >
            {loyalPct}% de retours
          </span>
        )}
      </div>
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        <div>
          <p className="text-2xl font-black tabular-nums leading-none" style={{ color: T.accent }}>
            {visitsThisMonth}
          </p>
          <p className="mt-1 text-xs font-semibold uppercase tracking-widest" style={{ color: "#4338CA" }}>
            passages
          </p>
          {loyalVisitsThisMonth > 0 && (
            <p className="mt-0.5 text-xs" style={{ color: "#4338CA" }}>dont {loyalVisitsThisMonth} revenu(e)s</p>
          )}
        </div>
        <div>
          <p className="text-2xl font-black tabular-nums leading-none" style={{ color: T.accent }}>
            {secondVisitRate > 0 ? `${secondVisitRate}%` : "—"}
          </p>
          <p className="mt-1 text-xs font-semibold uppercase tracking-widest" style={{ color: "#4338CA" }}>
            Reviennent 2 fois
          </p>
          {secondVisitRate > 0 && (
            <p className="mt-0.5 text-xs" style={{ color: "#4338CA" }}>Plus ce chiffre est haut, mieux c'est.</p>
          )}
        </div>
        <div>
          <p className="text-2xl font-black tabular-nums leading-none" style={{ color: T.accent }}>
            {vouchersThisMonth}
          </p>
          <p className="mt-1 text-xs font-semibold uppercase tracking-widest" style={{ color: "#4338CA" }}>
            remises
          </p>
        </div>
      </div>
      {visitsThisMonth > 0 && (
        <div className="mt-5 pt-4" style={{ borderTop: `1px solid #C7CCFF` }}>
          <div className="mb-2.5 flex items-center justify-between">
            <p className="text-xs font-semibold" style={{ color: "#4338CA" }}>Nouveaux(elles) client(e)s / Habitué(e)s</p>
            <p className="text-xs tabular-nums" style={{ color: "#4338CA" }}>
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
          <p className="mt-1.5 text-xs" style={{ color: "#4338CA" }}>
            {loyalPct}% des passages ce mois viennent de client(e)s connu(e)s
          </p>
        </div>
      )}
    </div>
  );
}

// ─── Data fetching ──────────────────────────────────────────────────────────

function getAdminStats(shopId: string) {
  const db  = getDb(shopId);
  const key = shopKey(shopId);
  const now = new Date();
  const startOfMonth      = new Date(now.getFullYear(), now.getMonth(), 1).toISOString();
  const startOfLastMonth  = new Date(now.getFullYear(), now.getMonth() - 1, 1).toISOString();
  const endOfLastMonth    = new Date(now.getFullYear(), now.getMonth(), 0, 23, 59, 59).toISOString();
  const ninetyDaysAgo     = new Date(Date.now() - 90 * 86_400_000).toISOString();
  const thirtyDaysAgo     = new Date(Date.now() - 30 * 86_400_000).toISOString();
  const sixtyDaysAgo      = new Date(Date.now() - 60 * 86_400_000).toISOString();

  const total        = (db.prepare("SELECT COUNT(*) as n FROM customers WHERE shop_id = ?").get(shopId) as any).n as number;
  const returners    = (db.prepare("SELECT COUNT(*) as n FROM customers WHERE shop_id = ? AND visit_count > 3").get(shopId) as any).n as number;
  const vouchersThisMonth = (db.prepare("SELECT COUNT(*) as n FROM vouchers WHERE shop_id = ? AND issued_at >= ?").get(shopId, startOfMonth) as any).n as number;
  const walletApple  = (db.prepare("SELECT COUNT(*) as n FROM customers WHERE shop_id = ? AND apple_push_token IS NOT NULL").get(shopId) as any).n as number;
  const walletGoogle = (db.prepare("SELECT COUNT(*) as n FROM customers WHERE shop_id = ? AND google_wallet_object_id IS NOT NULL").get(shopId) as any).n as number;
  const walletTotal  = (db.prepare("SELECT COUNT(*) as n FROM customers WHERE shop_id = ? AND (apple_push_token IS NOT NULL OR google_wallet_object_id IS NOT NULL)").get(shopId) as any).n as number;
  const webPushCount = (db.prepare("SELECT COUNT(*) as n FROM push_subscriptions WHERE shop_id = ?").get(shopId) as any).n as number;
  const secondVisitCount = (db.prepare("SELECT COUNT(*) as n FROM customers WHERE shop_id = ? AND visit_count >= 2").get(shopId) as any).n as number;
  const inactiveCount = (db.prepare("SELECT COUNT(*) as n FROM customers WHERE shop_id = ? AND opted_in = 1 AND unsubscribed_at IS NULL AND last_visit_at IS NOT NULL AND last_visit_at < ?").get(shopId, thirtyDaysAgo) as any).n as number;
  const vouchersPrevMonth = (db.prepare("SELECT COUNT(*) as n FROM vouchers WHERE shop_id = ? AND issued_at >= ? AND issued_at <= ?").get(shopId, startOfLastMonth, endOfLastMonth) as any).n as number;

  // Événements RSVP à venir
  let upcomingEvents: Array<{ cal_id: string; title: string; planned_date: string; campaign_id: string; sent_count: number; yes_count: number; no_count: number }> = [];
  try {
    upcomingEvents = db.prepare(`
      SELECT cc.id as cal_id, cc.title, cc.planned_date, c.id as campaign_id,
        COUNT(DISTINCT cs.id) as sent_count,
        COUNT(DISTINCT CASE WHEN er.response = 'yes' THEN er.customer_id END) as yes_count,
        COUNT(DISTINCT CASE WHEN er.response = 'no' THEN er.customer_id END) as no_count
      FROM campaign_calendar cc
      JOIN campaigns c ON c.id = cc.campaign_id AND c.shop_id = cc.shop_id
      LEFT JOIN campaign_sends cs ON cs.campaign_id = c.id AND cs.shop_id = cc.shop_id
      LEFT JOIN event_rsvp er ON er.campaign_id = c.id AND er.shop_id = cc.shop_id
      WHERE cc.shop_id = ? AND cc.planned_date >= date('now') AND cc.campaign_id IS NOT NULL
      GROUP BY cc.id ORDER BY cc.planned_date ASC LIMIT 3
    `).all(shopId) as any[];
  } catch { /* migration pas encore appliquée */ }

  // Bons anniversaire
  const bdvIssuedTotal   = (db.prepare("SELECT COUNT(*) as n FROM birthday_vouchers WHERE shop_id = ?").get(shopId) as any).n as number;
  const bdvUsedTotal     = (db.prepare("SELECT COUNT(*) as n FROM birthday_vouchers WHERE shop_id = ? AND used_at IS NOT NULL").get(shopId) as any).n as number;
  const bdvActiveNow     = (db.prepare("SELECT COUNT(*) as n FROM birthday_vouchers WHERE shop_id = ? AND used_at IS NULL AND expires_at > ?").get(shopId, new Date().toISOString()) as any).n as number;

  const recentVisitsRaw = db.prepare(`
    SELECT v.id, v.created_at, v.visit_count, v.tags,
           c.id as cid, c.first_name, c.email
    FROM visits v
    LEFT JOIN customers c ON c.id = v.customer_id
    WHERE v.shop_id = ?
    ORDER BY v.created_at DESC
    LIMIT 8
  `).all(shopId) as any[];

  const recentVisits = recentVisitsRaw.map(r => ({
    id: r.id, created_at: r.created_at, visit_count: r.visit_count,
    tags: r.tags ? JSON.parse(r.tags) : null,
    customer: r.cid ? {
      id: r.cid,
      first_name: decryptRow({ first_name: r.first_name }, key, ["first_name"] as any).first_name,
      email: decryptRow({ email: r.email }, key, ["email"] as any).email,
    } : null,
  }));

  const allVisitsRaw = db.prepare(`
    SELECT created_at, customer_id, tags, spend_range, visit_count
    FROM visits WHERE shop_id = ? AND created_at >= ? LIMIT 2000
  `).all(shopId, ninetyDaysAgo) as any[];

  const allVisits = allVisitsRaw.map(r => ({
    ...r,
    tags: r.tags ? JSON.parse(r.tags) : null,
  }));

  const spendVisitsRaw = db.prepare(`
    SELECT v.customer_id, v.spend_range,
           c.id as cid, c.first_name, c.last_name, c.email
    FROM visits v
    LEFT JOIN customers c ON c.id = v.customer_id
    WHERE v.shop_id = ? AND v.spend_range IS NOT NULL AND v.created_at >= ?
    LIMIT 1000
  `).all(shopId, ninetyDaysAgo) as any[];

  const spendVisits = spendVisitsRaw.map(r => ({
    customer_id: r.customer_id,
    spend_range: r.spend_range,
    customer: r.cid ? decryptRow({
      id: r.cid, first_name: r.first_name, last_name: r.last_name, email: r.email,
    }, key, ["first_name", "last_name", "email"] as any) : null,
  }));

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
  for (const v of allVisits.filter((v) => new Date(v.created_at) >= new Date(thirtyDaysAgo))) {
    for (const tag of (v.tags as string[] | null) ?? []) {
      const parent = tag.split(/\s*>\s*/)[0].trim();
      tagCount[parent] = (tagCount[parent] ?? 0) + 1;
    }
  }
  const topTags = Object.entries(tagCount).filter(([t]) => t !== "Autre").sort((a, b) => b[1] - a[1]).slice(0, 10) as [string, number][];

  // Cohorte rétention
  const lastMonthVisitors = new Set(
    allVisits.filter((v) => { const d = new Date(v.created_at); return d >= new Date(startOfLastMonth) && d <= new Date(endOfLastMonth); }).map((v) => v.customer_id)
  );
  const thisMonthVisitors = new Set(
    allVisits.filter((v) => new Date(v.created_at) >= new Date(startOfMonth)).map((v) => v.customer_id)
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
  const visitsThisMonth = allVisits.filter((v) => new Date(v.created_at) >= new Date(startOfMonth));
  const loyalVisitsThisMonth = visitsThisMonth.filter((v) => (v.visit_count ?? 0) > 1).length;
  const newVisitsThisMonth = visitsThisMonth.length - loyalVisitsThisMonth;

  // Signal santé : 30 derniers jours vs 30 jours précédents
  const last30Visits = allVisits.filter((v) => new Date(v.created_at) >= new Date(thirtyDaysAgo)).length;
  const prev30Visits = allVisits.filter((v) => { const d = new Date(v.created_at); return d >= new Date(sixtyDaysAgo) && d < new Date(thirtyDaysAgo); }).length;
  const visitDelta = last30Visits - prev30Visits;
  const visitDeltaPct = prev30Visits > 0 ? Math.round((visitDelta / prev30Visits) * 100) : 0;

  // Panier moyen pondéré (90j)
  const avgBasket = allWithSpend.length > 0
    ? Math.round(allWithSpend.reduce((sum: number, v: any) => sum + (SPEND_MID[v.spend_range as string] ?? 0), 0) / allWithSpend.length)
    : 0;

  // Indice 2ème visite
  const secondVisitRate = total > 0 ? Math.round((secondVisitCount / total) * 100) : 0;

  // Delta bons
  const voucherDelta = vouchersThisMonth - vouchersPrevMonth;

  // Membres récupérés : clients qui reviennent après 30j+ d'inactivité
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
  const defaultRule = db.prepare(`
    SELECT visit_threshold, reward_label, reward_type, reward_pct, reward_amount_euros
    FROM reward_rules WHERE shop_id = ? AND active = 1
    ORDER BY is_default DESC LIMIT 1
  `).get(shopId) as { visit_threshold: number; reward_label: string | null; reward_type: string; reward_pct: number | null; reward_amount_euros: number | null } | null;
  const threshold = defaultRule?.visit_threshold ?? 0;

  let nearThresholdCustomers: { id: string; first_name: string | null; last_name: string | null; email: string; visit_count: number }[] = [];
  if (threshold >= 2) {
    const nearVals: number[] = [];
    for (let i = 1; i <= 30; i++) nearVals.push(i * threshold - 1);
    const placeholders = nearVals.map(() => "?").join(",");
    const nearRaw = db.prepare(`
      SELECT id, first_name, last_name, email, visit_count
      FROM customers
      WHERE shop_id = ? AND opted_in = 1 AND unsubscribed_at IS NULL
        AND visit_count IN (${placeholders})
        AND last_visit_at >= ?
      ORDER BY last_visit_at DESC
      LIMIT 5
    `).all(shopId, ...nearVals, thirtyDaysAgo) as any[];
    nearThresholdCustomers = nearRaw.map(r =>
      decryptRow(r, key, ["first_name", "last_name", "email"] as any)
    );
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
    recentVisits: recentVisits,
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
    upcomingEvents,
    bdvIssuedTotal,
    bdvUsedTotal,
    bdvActiveNow,
  };
}

// ─── Main component ─────────────────────────────────────────────────────────

export async function AdminCockpit() {
  const session = await getAdminSession();
  if (!session) return null;
  const { shopId } = session;

  const stats = getAdminStats(shopId);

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
              className="flex shrink-0 items-center gap-1.5 rounded-xl px-3 py-2 text-xs font-semibold transition-all hover:opacity-80"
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
              <p className="text-xs" style={{ color: T.textTer }}>
                Revenu{stats.recoveredCount > 1 ? "s" : ""} ces 30 jours après 30j+ d&apos;absence
              </p>
            </div>
            <Link
              href="/admin/segments"
              className="flex shrink-0 items-center gap-1.5 rounded-xl px-3 py-2 text-xs font-semibold transition-all hover:opacity-80"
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
            <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl" style={{ background: "#EEF0FF" }}>
              <Inbox className="h-4 w-4" style={{ color: "#5865F2" }} />
            </div>
            <div className="min-w-0 flex-1">
              <p className="text-sm font-semibold" style={{ color: T.text }}>{stats.inactiveCount} clients à relancer</p>
              <p className="text-xs" style={{ color: T.textTer }}>Inactifs depuis 30+ jours</p>
            </div>
            <ArrowRight className="h-3.5 w-3.5 shrink-0" style={{ color: T.textTer }} />
          </Link>
        )}
        {stats.vouchersThisMonth > 0 && (
          <Link href="/admin/campagnes" className="bento-card p-4 flex items-center gap-3 transition-all hover:shadow-sm">
            <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl" style={{ background: "#FFF7ED" }}>
              <Gift className="h-4 w-4" style={{ color: "#C2410C" }} />
            </div>
            <div className="min-w-0 flex-1">
              <p className="text-sm font-semibold" style={{ color: T.text }}>{stats.vouchersThisMonth} récompenses ce mois</p>
              <p className="text-xs" style={{ color: T.textTer }}>Bons envoyés automatiquement</p>
            </div>
            <ArrowRight className="h-3.5 w-3.5 shrink-0" style={{ color: T.textTer }} />
          </Link>
        )}
        <Link href="/admin/segments" className="bento-card p-4 flex items-center gap-3 transition-all hover:shadow-sm">
          <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl" style={{ background: "#FFFBEB" }}>
            <Star className="h-4 w-4" style={{ color: "#D97706" }} />
          </div>
          <div className="min-w-0 flex-1">
            <p className="text-sm font-semibold" style={{ color: T.text }}>Voir les segments</p>
            <p className="text-xs" style={{ color: T.textTer }}>VIP, actifs, inactifs, perdus</p>
          </div>
          <ArrowRight className="h-3.5 w-3.5 shrink-0" style={{ color: T.textTer }} />
        </Link>
      </div>

      {/* Bons anniversaire */}
      {stats.bdvIssuedTotal > 0 && (
        <div className="bento-card p-5">
          <div className="flex items-center gap-3 mb-4">
            <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl" style={{ background: "#FFF0F6" }}>
              <Gift className="h-4 w-4" style={{ color: "#BE185D" }} />
            </div>
            <p className="text-sm font-semibold" style={{ color: T.text }}>Bons anniversaire</p>
          </div>
          <div className="grid grid-cols-3 gap-3">
            <div className="rounded-xl px-3 py-2.5 text-center" style={{ background: "#FFF0F6", border: "1px solid #FFBDD8" }}>
              <p className="text-2xl font-black tabular-nums" style={{ color: "#BE185D" }}>{stats.bdvIssuedTotal}</p>
              <p className="text-[10px] font-semibold uppercase tracking-wide mt-0.5" style={{ color: "#DB2777" }}>émis</p>
            </div>
            <div className="rounded-xl px-3 py-2.5 text-center" style={{ background: "#F0FDF4", border: "1px solid #BBF7D0" }}>
              <p className="text-2xl font-black tabular-nums" style={{ color: "#15803D" }}>{stats.bdvUsedTotal}</p>
              <p className="text-[10px] font-semibold uppercase tracking-wide mt-0.5" style={{ color: "#16A34A" }}>utilisés</p>
            </div>
            <div className="rounded-xl px-3 py-2.5 text-center" style={{ background: T.bg, border: `1px solid ${T.border}` }}>
              <p className="text-2xl font-black tabular-nums" style={{ color: T.text }}>
                {stats.bdvIssuedTotal > 0 ? Math.round((stats.bdvUsedTotal / stats.bdvIssuedTotal) * 100) : 0}%
              </p>
              <p className="text-[10px] font-semibold uppercase tracking-wide mt-0.5" style={{ color: T.textTer }}>conversion</p>
            </div>
          </div>
          {stats.bdvActiveNow > 0 && (
            <p className="mt-3 text-xs" style={{ color: T.textTer }}>
              {stats.bdvActiveNow} bon{stats.bdvActiveNow > 1 ? "s" : ""} actif{stats.bdvActiveNow > 1 ? "s" : ""} en ce moment
            </p>
          )}
        </div>
      )}

      {/* Événements à venir — RSVP */}
      {stats.upcomingEvents.length > 0 && (
        <div className="bento-card p-5">
          <div className="flex items-center gap-3 mb-4">
            <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl" style={{ background: "#FFF0F6" }}>
              <Megaphone className="h-4 w-4" style={{ color: "#BE185D" }} />
            </div>
            <p className="text-sm font-semibold" style={{ color: T.text }}>Événements à venir</p>
          </div>
          <div className="space-y-3">
            {stats.upcomingEvents.map(ev => {
              const dateLabel = new Intl.DateTimeFormat("fr-FR", { weekday: "long", day: "numeric", month: "long" })
                .format(new Date(ev.planned_date + "T12:00:00"));
              const noAnswer = Math.max(0, ev.sent_count - ev.yes_count - ev.no_count);
              return (
                <div key={ev.cal_id} className="rounded-2xl p-4" style={{ background: "#FFF5F9", border: "1px solid #FFBDD8" }}>
                  <div className="flex items-start justify-between gap-2 mb-3">
                    <div>
                      <p className="text-sm font-semibold" style={{ color: "#1C1C1E" }}>{ev.title}</p>
                      <p className="text-xs capitalize mt-0.5" style={{ color: "#DB2777" }}>{dateLabel}</p>
                    </div>
                    <span className="shrink-0 rounded-full px-2.5 py-1 text-[11px] font-semibold" style={{ background: "#FCE7F3", color: "#BE185D", border: "1px solid #FFBDD8" }}>
                      {ev.sent_count} invité{ev.sent_count > 1 ? "s" : ""}
                    </span>
                  </div>
                  <div className="grid grid-cols-3 gap-2">
                    <div className="rounded-xl px-2 py-2 text-center" style={{ background: "#D1FAE5", border: "1px solid #BBF7D0" }}>
                      <p className="text-lg font-black" style={{ color: "#15803D" }}>👍 {ev.yes_count}</p>
                      <p className="text-[10px] font-semibold mt-0.5" style={{ color: "#16A34A" }}>présents</p>
                    </div>
                    <div className="rounded-xl px-2 py-2 text-center" style={{ background: "#FEE2E2", border: "1px solid #FECACA" }}>
                      <p className="text-lg font-black" style={{ color: "#DC2626" }}>👎 {ev.no_count}</p>
                      <p className="text-[10px] font-semibold mt-0.5" style={{ color: "#EF4444" }}>absents</p>
                    </div>
                    <div className="rounded-xl px-2 py-2 text-center" style={{ background: T.bg, border: `1px solid ${T.border}` }}>
                      <p className="text-lg font-black" style={{ color: T.textTer }}>? {noAnswer}</p>
                      <p className="text-[10px] font-semibold mt-0.5" style={{ color: T.textTer }}>sans réponse</p>
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      )}

      {/* Opportunités du jour */}
      {stats.nearThresholdCustomers.length > 0 && stats.defaultRule && (
        <div className="bento-card overflow-hidden">
          <div className="flex items-center justify-between px-5 py-4" style={{ borderBottom: `1px solid #F2F2F7` }}>
            <div>
              <p className="text-xs font-bold uppercase tracking-widest" style={{ color: T.textTer }}>Opportunités du jour</p>
              <p className="mt-0.5 text-xs" style={{ color: T.textSec }}>À 1 visite d&apos;une récompense</p>
            </div>
            <span
              className="rounded-full px-2.5 py-1 text-xs font-bold"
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
                  <p className="flex items-center gap-1 text-xs" style={{ color: T.textTer }}>Visite {c.visit_count} · prochaine <Gift className="h-3 w-3 inline" /> {rewardLabel}</p>
                </div>
                <Link
                  href={`/admin/customers/${c.id}`}
                  className="flex items-center gap-1 rounded-xl px-3 py-1.5 text-xs font-semibold transition-all hover:opacity-80"
                  style={{ background: T.accentLight, color: T.accent }}
                >
                  Fiche <ArrowRight className="h-3 w-3" aria-hidden="true" />
                </Link>
              </div>
            );
          })}
        </div>
      )}

      {/* Heatmap + Top catégories */}
      <div className="grid gap-3 lg:grid-cols-5">
        <div className="bento-card p-5 lg:col-span-3">
          <div className="mb-5">
            <p className="text-sm font-semibold" style={{ color: T.text }}>Quand vos client(e)s viennent</p>
            <p className="mt-0.5 text-xs" style={{ color: T.textTer }}>Jours et horaires les plus chargés — 90 jours</p>
          </div>
          <VisitHeatmap grid={stats.heatmapGrid} />
        </div>

        <div className="bento-card p-5 lg:col-span-2">
          <div className="mb-5">
            <p className="text-sm font-semibold" style={{ color: T.text }}>Ce qu'achètent vos client(e)s</p>
            <p className="mt-0.5 text-xs" style={{ color: T.textTer }}>30 derniers jours</p>
          </div>
          <TagDonutClient tags={stats.topTags} />
        </div>
      </div>

      {/* Rétention */}
      <div className="bento-card p-5">
        <div className="mb-5">
          <p className="text-sm font-semibold" style={{ color: T.text }}>Revenu(e)s ce mois</p>
          <p className="mt-0.5 text-xs" style={{ color: T.textTer }}>Parmi ceux(elles) venu(e)s le mois dernier</p>
        </div>
        <CohortBar
          lastMonthTotal={stats.cohort.lastMonthTotal}
          retained={stats.cohort.retained}
          rate={stats.cohort.rate}
          totalCustomers={stats.total}
        />
      </div>

      {/* Derniers passages */}
      {stats.recentVisits.length > 0 && (
        <div className="bento-card overflow-hidden">
          <div
            className="flex items-center justify-between px-5 py-4"
            style={{ borderBottom: `1px solid #F2F2F7` }}
          >
            <p className="text-xs font-bold uppercase tracking-widest" style={{ color: T.textTer }}>
              Passages récents
            </p>
            <Link
              href="/admin/customers"
              className="flex items-center gap-1 text-xs font-medium transition-colors"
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
                    <p className="mt-0.5 truncate text-xs" style={{ color: T.textTer }}>{visit.tags.join(" · ")}</p>
                  )}
                </div>
                <div className="shrink-0 text-right">
                  <p className="text-[12px] font-medium" style={{ color: T.textTer }}>{relativeTime(visit.created_at)}</p>
                  <p className="mt-0.5 text-xs tabular-nums" style={{ color: T.textQuaternary }}>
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
    </PageWrapper>
  );
}
