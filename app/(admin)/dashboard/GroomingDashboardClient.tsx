"use client";

import { motion } from "framer-motion";
import { listContainer, listItem } from "@/lib/motion";
import { CalendarDays, TrendingUp, TrendingDown, Minus, Users, AlertTriangle, Clock, Euro, PawPrint } from "lucide-react";

// ─── Design tokens ────────────────────────────────────────────────────────────
const T = {
  bg:        "#F2F2F7",
  surface:   "#FFFFFF",
  border:    "#E5E5EA",
  text:      "#1C1C1E",
  textSec:   "#48484A",
  textTer:   "#8E8E93",
  textQ:     "#AEAEB2",
  accent:    "#5865F2",
  accentL:   "#EEF0FF",
  radius:    "24px",
  radiusSm:  "12px",
};

function KpiCard({ label, value, sub, trend, icon }: {
  label: string; value: string | number; sub?: string;
  trend?: "up" | "down" | "neutral"; icon: React.ReactNode;
}) {
  const TrendIcon = trend === "up" ? TrendingUp : trend === "down" ? TrendingDown : Minus;
  const trendColor = trend === "up" ? "#34C759" : trend === "down" ? "#FF3B30" : T.textQ;
  return (
    <div className="bento-card p-5">
      <div className="flex items-start justify-between mb-3">
        <p className="text-[10px] font-semibold uppercase tracking-widest" style={{ color: T.textTer }}>{label}</p>
        <div className="flex h-8 w-8 items-center justify-center rounded-xl" style={{ background: T.accentL }}>
          <span style={{ color: T.accent }}>{icon}</span>
        </div>
      </div>
      <p className="text-3xl font-black tabular-nums leading-none" style={{ color: T.text }}>{value}</p>
      {sub && (
        <div className="mt-2 flex items-center gap-1">
          {trend && <TrendIcon className="h-3 w-3 shrink-0" style={{ color: trendColor }} />}
          <p className="text-[11px] leading-tight" style={{ color: trend ? trendColor : T.textQ }}>{sub}</p>
        </div>
      )}
    </div>
  );
}

// ─── Props ────────────────────────────────────────────────────────────────────

interface GroomingDashboardClientProps {
  todayAppts: any[];
  kpis: {
    caFormatted: string;
    caDiff: string;
    caTrend: "up" | "down" | "neutral";
    rdvThisMonth: number;
    rdvDiff: string;
    rdvTrend: "up" | "down" | "neutral";
    rdvThisWeek: number;
    newCustomers: number;
    churnCount: number;
    caThisMonth: number;
  };
  churnCustomers: { id: string; first_name: string | null; last_name: string | null; last_visit_at: string }[];
  dateLabel: string;
  constants: {
    SERVICES: Record<string, string>;
    STATUS_STYLE: Record<string, { bg: string; color: string; label: string }>;
  };
}

// ─── Main client component ────────────────────────────────────────────────────

export function GroomingDashboardClient({
  todayAppts,
  kpis,
  churnCustomers,
  dateLabel,
  constants,
}: GroomingDashboardClientProps) {
  const { SERVICES, STATUS_STYLE } = constants;
  const { caFormatted, caDiff, caTrend, rdvThisMonth, rdvDiff, rdvTrend, rdvThisWeek, newCustomers, caThisMonth } = kpis;

  return (
    <motion.div
      initial={{ opacity: 0, y: 12 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.3, ease: [0.16, 1, 0.3, 1] }}
      className="space-y-6 p-6"
    >
      <div>
        <h1 className="text-2xl font-black" style={{ color: T.text, letterSpacing: "-0.02em" }}>Tableau de bord</h1>
        <p className="text-sm mt-0.5" style={{ color: T.textTer }}>{dateLabel}</p>
      </div>

      {/* Planning du jour — hero */}
      <div className="bento-card p-5">
        <div className="flex items-center justify-between mb-4">
          <p className="text-[10px] font-semibold uppercase tracking-widest" style={{ color: T.textTer }}>
            Planning aujourd'hui
          </p>
          <span className="text-xs font-bold tabular-nums" style={{ color: T.accent }}>
            {todayAppts.length} RDV
          </span>
        </div>
        {todayAppts.length === 0 ? (
          <div className="flex flex-col items-center justify-center py-8 gap-2">
            <CalendarDays className="h-8 w-8" style={{ color: T.border }} />
            <p className="text-sm" style={{ color: T.textQ }}>Aucun rendez-vous aujourd'hui</p>
          </div>
        ) : (
          <motion.div
            variants={listContainer}
            initial="hidden"
            animate="show"
            className="grid gap-2 sm:grid-cols-2 lg:grid-cols-3"
          >
            {todayAppts.map((appt) => {
              const statusStyle = STATUS_STYLE[appt.status] ?? STATUS_STYLE.scheduled;
              const time = new Date(appt.starts_at).toLocaleTimeString("fr-FR", { hour: "2-digit", minute: "2-digit" });
              const name = [appt.customer?.first_name, appt.customer?.last_name].filter(Boolean).join(" ") || "Client";
              return (
                <motion.div
                  key={appt.id}
                  variants={listItem}
                  className="flex items-center gap-3 rounded-2xl px-3 py-2.5"
                  style={{ background: T.bg }}
                >
                  <span className="text-sm font-black tabular-nums w-12 shrink-0" style={{ color: T.accent }}>{time}</span>
                  <div className="min-w-0 flex-1">
                    <p className="text-sm font-semibold truncate" style={{ color: T.text }}>{name}</p>
                    {appt.pet?.name && (
                      <p className="flex items-center gap-1 text-xs truncate" style={{ color: T.textTer }}>
                        <PawPrint className="h-3 w-3 shrink-0" /> {appt.pet.name}{appt.service ? ` · ${SERVICES[appt.service] ?? appt.service}` : ""}
                      </p>
                    )}
                  </div>
                  <span className="shrink-0 rounded-full px-2 py-0.5 text-[10px] font-bold" style={{ background: statusStyle.bg, color: statusStyle.color }}>
                    {statusStyle.label}
                  </span>
                </motion.div>
              );
            })}
          </motion.div>
        )}
      </div>

      {/* KPIs — secondaires */}
      <motion.div
        initial={{ opacity: 0, y: 8 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ delay: 0.1, duration: 0.25, ease: [0.16, 1, 0.3, 1] }}
        className="grid grid-cols-2 gap-3 lg:grid-cols-5"
      >
        <KpiCard
          label="CA ce mois" value={caThisMonth > 0 ? caFormatted : "—"}
          sub={caDiff} trend={caTrend}
          icon={<Euro className="h-4 w-4" />}
        />
        <KpiCard
          label="RDV ce mois" value={rdvThisMonth}
          sub={rdvDiff} trend={rdvTrend}
          icon={<CalendarDays className="h-4 w-4" />}
        />
        <KpiCard
          label="RDV cette semaine" value={rdvThisWeek}
          icon={<Clock className="h-4 w-4" />}
        />
        <KpiCard
          label="Nouveaux clients" value={newCustomers}
          sub="ce mois-ci"
          icon={<Users className="h-4 w-4" />}
        />
        <KpiCard
          label="À relancer" value={churnCustomers.length}
          sub="absents depuis 9+ semaines"
          trend={churnCustomers.length > 0 ? "down" : "neutral"}
          icon={<AlertTriangle className="h-4 w-4" />}
        />
      </motion.div>

      {/* Clients à relancer */}
      <motion.div
        initial={{ opacity: 0, y: 8 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ delay: 0.15, duration: 0.25, ease: [0.16, 1, 0.3, 1] }}
        className="bento-card p-5"
      >
        <p className="text-[10px] font-semibold uppercase tracking-widest mb-4" style={{ color: T.textTer }}>
          Clients à relancer
        </p>
        {churnCustomers.length === 0 ? (
          <div className="flex flex-col items-center justify-center py-8 gap-2">
            <TrendingUp className="h-8 w-8" style={{ color: "#34C759" }} />
            <p className="text-sm" style={{ color: T.textQ }}>Tout le monde est à jour !</p>
          </div>
        ) : (
          <motion.div
            variants={listContainer}
            initial="hidden"
            animate="show"
            className="grid gap-2 sm:grid-cols-2 lg:grid-cols-4"
          >
            {churnCustomers.map((c) => {
              const daysAgo = Math.floor((Date.now() - new Date(c.last_visit_at).getTime()) / 86_400_000);
              return (
                <motion.div
                  key={c.id}
                  variants={listItem}
                  className="flex items-center justify-between rounded-xl px-3 py-2"
                  style={{ background: T.bg }}
                >
                  <div className="min-w-0">
                    <p className="text-sm font-semibold truncate" style={{ color: T.text }}>
                      {[c.first_name, c.last_name].filter(Boolean).join(" ") || "Client"}
                    </p>
                  </div>
                  <span className="shrink-0 ml-2 text-xs font-bold rounded-full px-2 py-0.5" style={{ background: "#FFE5E5", color: "#FF3B30" }}>
                    {daysAgo}j
                  </span>
                </motion.div>
              );
            })}
          </motion.div>
        )}
      </motion.div>
    </motion.div>
  );
}
