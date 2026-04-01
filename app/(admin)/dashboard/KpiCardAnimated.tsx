"use client";

import { motion } from "framer-motion";

const T = {
  text:           "#1C1C1E",
  textTer:        "#8E8E93",
  textQuaternary: "#6E6E73",
  accent:         "#5865F2",
  accentLight:    "#EEF0FF",
  radiusSm:       "12px",
};

export function KpiCardAnimated({
  label, value, sub, icon, delta,
}: {
  label: string; value: string | number; sub?: string;
  icon: React.ReactNode;
  delta?: { value: number; suffix?: string };
}) {
  const deltaColor = delta && delta.value > 0 ? "#34C759" : delta && delta.value < 0 ? "#FF3B30" : T.textQuaternary;
  const deltaSign  = delta && delta.value > 0 ? "+" : "";

  return (
    <motion.div
      className="bento-card p-5"
      initial={{ opacity: 0, scale: 0.92 }}
      animate={{ opacity: 1, scale: 1 }}
      transition={{ type: "spring", damping: 25, stiffness: 400 }}
    >
      <div className="flex items-start justify-between">
        <div className="min-w-0">
          <p
            className="text-[11px] font-semibold uppercase tracking-widest"
            style={{ color: T.textTer }}
          >
            {label}
          </p>
          <p
            className="mt-2.5 text-3xl font-black tabular-nums leading-none"
            style={{ color: T.text }}
          >
            {value}
          </p>
          {delta !== undefined && (
            <p className="mt-1 text-[11px] font-semibold tabular-nums" style={{ color: deltaColor }}>
              {deltaSign}{delta.value}{delta.suffix ?? ""} vs mois préc.
            </p>
          )}
          {sub && (
            <p className="mt-1 text-[11px] leading-tight" style={{ color: T.textQuaternary }}>
              {sub}
            </p>
          )}
        </div>
        <div
          className="flex h-9 w-9 shrink-0 items-center justify-center"
          style={{ background: T.accentLight, borderRadius: T.radiusSm }}
        >
          <span style={{ color: T.accent }}>{icon}</span>
        </div>
      </div>
    </motion.div>
  );
}
