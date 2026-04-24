"use client";

import { useState, useEffect, useCallback } from "react";
import { Users, Repeat2, Tag } from "lucide-react";

// ─── Types ────────────────────────────────────────────────────────────────────

interface DayPoint { date: string; count: number; }
interface ChartData {
  visits: DayPoint[];
  signups: DayPoint[];
  totals: { visits: number; signups: number };
}

interface Props {
  totalMembers: number;
  vouchersThisMonth: number;
}

// ─── Tokens ───────────────────────────────────────────────────────────────────

const T = {
  text: "#1C1C1E",
  textSec: "#48484A",
  textTer: "#8E8E93",
  textQ: "#6E6E73",
  accent: "#5865F2",
  accentLight: "#EEF0FF",
  green: "#34C759",
  greenLight: "#E8FAF0",
  border: "#E5E5EA",
  surface: "#FFFFFF",
};

const PERIODS = [
  { label: "7 jours", value: 7 },
  { label: "30 jours", value: 30 },
  { label: "90 jours", value: 90 },
];

// ─── SVG Chart ────────────────────────────────────────────────────────────────

function AreaChart({ visits, signups }: { visits: DayPoint[]; signups: DayPoint[] }) {
  const W = 600;
  const H = 140;
  const PAD = { top: 10, right: 8, bottom: 28, left: 28 };
  const chartW = W - PAD.left - PAD.right;
  const chartH = H - PAD.top - PAD.bottom;

  if (!visits.length) return null;

  const maxVal = Math.max(1, ...visits.map(d => d.count), ...signups.map(d => d.count));
  const n = visits.length;

  const xScale = (i: number) => PAD.left + (i / Math.max(n - 1, 1)) * chartW;
  const yScale = (v: number) => PAD.top + chartH - (v / maxVal) * chartH;

  function linePath(points: DayPoint[]) {
    return points.map((d, i) => `${i === 0 ? "M" : "L"}${xScale(i).toFixed(1)},${yScale(d.count).toFixed(1)}`).join(" ");
  }
  function areaPath(points: DayPoint[]) {
    const line = linePath(points);
    const last = xScale(points.length - 1).toFixed(1);
    const base = (PAD.top + chartH).toFixed(1);
    return `${line} L${last},${base} L${PAD.left.toFixed(1)},${base} Z`;
  }

  // Y grid lines
  const gridVals = [0, Math.round(maxVal * 0.5), maxVal];
  // X axis labels every N days
  const step = visits.length <= 7 ? 1 : visits.length <= 30 ? 7 : 14;
  const xLabels: { i: number; label: string }[] = [];
  for (let i = 0; i < visits.length; i += step) {
    const d = new Date(visits[i].date);
    xLabels.push({
      i,
      label: d.toLocaleDateString("fr-FR", { day: "numeric", month: "short" }),
    });
  }

  return (
    <svg viewBox={`0 0 ${W} ${H}`} className="w-full" style={{ overflow: "visible" }}>
      <defs>
        <linearGradient id="gradVisits" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor={T.accent} stopOpacity="0.18" />
          <stop offset="100%" stopColor={T.accent} stopOpacity="0" />
        </linearGradient>
        <linearGradient id="gradSignups" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor={T.green} stopOpacity="0.18" />
          <stop offset="100%" stopColor={T.green} stopOpacity="0" />
        </linearGradient>
      </defs>

      {/* Grid lines */}
      {gridVals.map(v => (
        <g key={v}>
          <line
            x1={PAD.left} x2={W - PAD.right}
            y1={yScale(v)} y2={yScale(v)}
            stroke={T.border} strokeWidth="1" strokeDasharray="3 3"
          />
          <text
            x={PAD.left - 5} y={yScale(v) + 4}
            textAnchor="end" fontSize="9" fill={T.textTer}
          >{v}</text>
        </g>
      ))}

      {/* Area fills */}
      <path d={areaPath(visits)} fill="url(#gradVisits)" />
      <path d={areaPath(signups)} fill="url(#gradSignups)" />

      {/* Lines */}
      <path d={linePath(visits)} fill="none" stroke={T.accent} strokeWidth="2" strokeLinejoin="round" strokeLinecap="round" />
      <path d={linePath(signups)} fill="none" stroke={T.green} strokeWidth="2" strokeLinejoin="round" strokeLinecap="round" />

      {/* X labels */}
      {xLabels.map(({ i, label }) => (
        <text key={i} x={xScale(i)} y={H - 4} textAnchor="middle" fontSize="9" fill={T.textTer}>{label}</text>
      ))}
    </svg>
  );
}

// ─── Mini KPI card ────────────────────────────────────────────────────────────

function MiniKpi({ label, value, sub, icon, color = T.accent, bg = T.accentLight }: {
  label: string;
  value: number | string;
  sub?: string;
  icon: React.ReactNode;
  color?: string;
  bg?: string;
}) {
  return (
    <div className="rounded-2xl p-4" style={{ background: T.surface, border: `1px solid ${T.border}` }}>
      <div className="flex items-start justify-between mb-2">
        <p className="text-[11px] font-medium leading-tight" style={{ color: T.textTer }}>{label}</p>
        <div className="flex h-7 w-7 items-center justify-center rounded-xl shrink-0" style={{ background: bg, color }}>
          {icon}
        </div>
      </div>
      <p className="text-2xl font-black tabular-nums leading-none" style={{ color: T.text }}>{value}</p>
      {sub && <p className="mt-1 text-[10px]" style={{ color: T.textTer }}>{sub}</p>}
    </div>
  );
}

// ─── Main ─────────────────────────────────────────────────────────────────────

export function VisitsChartClient({ totalMembers, vouchersThisMonth }: Props) {
  const [period, setPeriod] = useState(30);
  const [data, setData] = useState<ChartData | null>(null);
  const [loading, setLoading] = useState(true);

  const load = useCallback((p: number) => {
    setLoading(true);
    fetch(`/api/admin/visits-chart?period=${p}`)
      .then(r => r.json())
      .then((d: ChartData) => { setData(d); setLoading(false); })
      .catch(() => setLoading(false));
  }, []);

  useEffect(() => { load(period); }, [period, load]);

  const fromDate = new Date(Date.now() - period * 86_400_000).toLocaleDateString("fr-FR", { day: "numeric", month: "short" });
  const toDate = new Date().toLocaleDateString("fr-FR", { day: "numeric", month: "short" });

  return (
    <div className="grid gap-3 lg:grid-cols-5">
      {/* Chart card */}
      <div className="bento-card p-5 lg:col-span-3 space-y-4">
        {/* Header */}
        <div className="flex items-start justify-between gap-3">
          <div>
            <p className="text-sm font-semibold" style={{ color: T.text }}>Visites & inscriptions</p>
            <p className="text-[11px]" style={{ color: T.textTer }}>{fromDate} – {toDate}</p>
          </div>
          {/* Period tabs */}
          <div className="flex items-center gap-1 rounded-xl p-1" style={{ background: "#F2F2F7" }}>
            {PERIODS.map(p => (
              <button
                key={p.value}
                onClick={() => setPeriod(p.value)}
                className="rounded-lg px-3 py-1 text-[11px] font-semibold transition-all"
                style={period === p.value
                  ? { background: T.surface, color: T.text, boxShadow: "0 1px 3px rgba(0,0,0,0.10)" }
                  : { color: T.textTer }
                }
              >
                {p.label}
              </button>
            ))}
          </div>
        </div>

        {/* Metric pills */}
        <div className="flex gap-4">
          <div>
            <p className="text-[10px] font-bold uppercase tracking-widest" style={{ color: T.textTer }}>Passages</p>
            <p className="text-2xl font-black tabular-nums" style={{ color: loading ? T.textTer : T.accent }}>
              {loading ? "—" : (data?.totals.visits ?? 0)}
            </p>
          </div>
          <div className="w-px self-stretch" style={{ background: T.border }} />
          <div>
            <p className="text-[10px] font-bold uppercase tracking-widest" style={{ color: T.textTer }}>Inscriptions</p>
            <p className="text-2xl font-black tabular-nums" style={{ color: loading ? T.textTer : T.green }}>
              {loading ? "—" : (data?.totals.signups ?? 0)}
            </p>
          </div>
          {/* Legend */}
          <div className="ml-auto flex items-center gap-3 self-end">
            <span className="flex items-center gap-1.5 text-[10px]" style={{ color: T.textTer }}>
              <span className="h-2 w-5 rounded-full inline-block" style={{ background: T.accent }} /> Passages
            </span>
            <span className="flex items-center gap-1.5 text-[10px]" style={{ color: T.textTer }}>
              <span className="h-2 w-5 rounded-full inline-block" style={{ background: T.green }} /> Inscrits
            </span>
          </div>
        </div>

        {/* Chart */}
        <div className="relative" style={{ minHeight: 140 }}>
          {loading ? (
            <div className="absolute inset-0 flex items-center justify-center">
              <p className="text-xs" style={{ color: T.textTer }}>Chargement…</p>
            </div>
          ) : data && (data.totals.visits > 0 || data.totals.signups > 0) ? (
            <AreaChart visits={data.visits} signups={data.signups} />
          ) : (
            <div className="flex items-center justify-center" style={{ height: 140 }}>
              <p className="text-xs" style={{ color: T.textTer }}>Aucune donnée pour cette période</p>
            </div>
          )}
        </div>
      </div>

      {/* Right KPI column */}
      <div className="flex flex-col gap-3 lg:col-span-2">
        <MiniKpi
          label="Total membres"
          value={totalMembers}
          sub="client(e)s enregistré(e)s"
          icon={<Users className="h-3.5 w-3.5" />}
          color={T.accent}
          bg={T.accentLight}
        />
        <MiniKpi
          label="Passages (période)"
          value={loading ? "—" : (data?.totals.visits ?? 0)}
          sub={`${fromDate} – ${toDate}`}
          icon={<Repeat2 className="h-3.5 w-3.5" />}
          color={T.accent}
          bg={T.accentLight}
        />
        <MiniKpi
          label="Bons envoyés ce mois"
          value={vouchersThisMonth}
          sub="récompenses distribuées"
          icon={<Tag className="h-3.5 w-3.5" />}
          color="#FF9500"
          bg="#FFF3E0"
        />
      </div>
    </div>
  );
}
