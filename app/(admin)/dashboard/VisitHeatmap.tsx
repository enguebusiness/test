"use client";

import { useState } from "react";

export function VisitHeatmap({ grid }: { grid: number[][] }) {
  const [selected, setSelected] = useState<{ d: number; s: number } | null>(null);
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
            const count = dayData[s];
            const intensity = count / maxVal;
            const alpha = Math.max(0.04, intensity);
            const isHot = intensity > 0.6;
            const isMed = intensity > 0.3;
            const isSelected = selected?.d === d && selected?.s === s;
            const bg = isHot
              ? `rgba(34,197,94,${(0.15 + intensity * 0.5).toFixed(2)})`
              : isMed
              ? `rgba(134,239,172,${(0.08 + intensity * 0.25).toFixed(2)})`
              : `rgba(229,229,229,${(alpha * 0.3).toFixed(3)})`;
            return (
              <div
                key={d}
                onClick={() => setSelected(isSelected ? null : { d, s })}
                className="relative h-8 rounded-md transition-all cursor-pointer"
                style={{
                  background: bg,
                  outline: isSelected ? "1.5px solid rgba(229,229,229,0.4)" : "none",
                }}
              >
                {isSelected && (
                  <div
                    className="absolute -top-7 left-1/2 -translate-x-1/2 rounded px-2 py-1 text-[10px] font-semibold whitespace-nowrap z-10"
                    style={{ background: "rgba(20,20,20,0.95)", border: "0.5px solid rgba(229,229,229,0.15)", color: "rgba(229,229,229,0.85)" }}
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
        <span className="text-[9px] text-white/20">Faible</span>
        {["rgba(229,229,229,0.06)", "rgba(134,239,172,0.12)", "rgba(34,197,94,0.25)", "rgba(34,197,94,0.45)", "rgba(34,197,94,0.65)"].map((bg, i) => (
          <div key={i} className="h-2.5 w-5 rounded-sm" style={{ background: bg }} />
        ))}
        <span className="text-[9px] text-white/20">Fort</span>
      </div>
    </div>
  );
}
