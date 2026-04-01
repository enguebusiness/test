"use client";

import { useState } from "react";
import { motion } from "framer-motion";

export function VisitHeatmap({ grid }: { grid: number[][] }) {
  const [selected, setSelected] = useState<{ d: number; s: number } | null>(null);
  const days = ["Lun", "Mar", "Mer", "Jeu", "Ven", "Sam", "Dim"];
  const slots = ["Matin", "Aprèm", "Soir"];
  const maxVal = Math.max(...grid.flat(), 1);

  return (
    <motion.div
      className="space-y-2"
      role="grid"
      aria-label="Fréquentation par jour et horaire"
      initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.3, ease: [0.16, 1, 0.3, 1], delay: 0.1 }}
    >
      <div className="grid grid-cols-8 gap-1" role="row">
        <div role="rowheader" />
        {days.map((d) => (
          <div key={d} className="text-center text-[10px] font-semibold" style={{ color: "#AEAEB2" }} role="columnheader">{d}</div>
        ))}
      </div>
      {slots.map((slot, s) => (
        <div key={slot} className="grid grid-cols-8 gap-1" role="row">
          <div className="flex items-center text-[10px] pr-1" style={{ color: "#AEAEB2" }} role="rowheader">{slot}</div>
          {grid.map((dayData, d) => {
            const count = dayData[s];
            const intensity = count / maxVal;
            const isHot = intensity > 0.6;
            const isMed = intensity > 0.3;
            const isSelected = selected?.d === d && selected?.s === s;

            const bg = isHot
              ? `rgba(88,101,242,${(0.2 + intensity * 0.5).toFixed(2)})`
              : isMed
              ? `rgba(88,101,242,${(0.08 + intensity * 0.2).toFixed(2)})`
              : count > 0
              ? `rgba(88,101,242,${(0.04 + intensity * 0.06).toFixed(3)})`
              : "#F2F2F7";

            return (
              <div
                key={d}
                role="gridcell"
                tabIndex={0}
                aria-label={`${count} passage${count !== 1 ? "s" : ""}, ${days[d]}, ${slot}`}
                onClick={() => setSelected(isSelected ? null : { d, s })}
                onKeyDown={(e) => {
                  if (e.key === "Enter" || e.key === " ") {
                    e.preventDefault();
                    setSelected(isSelected ? null : { d, s });
                  }
                }}
                className="relative h-10 rounded-lg transition-all cursor-pointer focus:outline-none focus-visible:ring-2 focus-visible:ring-[#5865F2] focus-visible:ring-offset-1"
                style={{
                  background: bg,
                  outline: isSelected ? `2px solid #5865F2` : "none",
                  outlineOffset: "1px",
                  border: count === 0 ? "1px solid rgba(88,101,242,0.1)" : "1px solid transparent",
                }}
              >
                {isSelected && (
                  <div
                    className="absolute -top-8 left-1/2 -translate-x-1/2 rounded-lg px-2 py-1 text-[10px] font-semibold whitespace-nowrap z-10"
                    style={{
                      background: "#FFFFFF",
                      color: "#1C1C1E",
                      border: "1px solid #E5E5EA",
                      boxShadow: "0 2px 8px rgba(0,0,0,0.08)",
                    }}
                  >
                    {count} passage{count !== 1 ? "s" : ""}
                  </div>
                )}
              </div>
            );
          })}
        </div>
      ))}
      <div className="flex items-center gap-1.5 pt-2">
        <span className="text-[11px]" style={{ color: "#AEAEB2" }}>Faible</span>
        {[
          "#F2F2F7",
          "rgba(88,101,242,0.08)",
          "rgba(88,101,242,0.2)",
          "rgba(88,101,242,0.4)",
          "rgba(88,101,242,0.65)",
        ].map((bg, i) => (
          <div
            key={i}
            className="h-2.5 w-5 rounded-sm"
            style={{ background: bg, border: "1px solid rgba(88,101,242,0.1)" }}
          />
        ))}
        <span className="text-[11px]" style={{ color: "#AEAEB2" }}>Fort</span>
      </div>
    </motion.div>
  );
}
