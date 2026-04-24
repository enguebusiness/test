"use client";

import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { Check } from "lucide-react";

interface Props {
  initialMode: "visits" | "points";
}

export function LoyaltyModeToggle({ initialMode }: Props) {
  const [mode, setMode] = useState<"visits" | "points">(initialMode);
  const [isPending, startTransition] = useTransition();
  const [saved, setSaved] = useState(false);
  const router = useRouter();

  const handleChange = (next: "visits" | "points") => {
    if (next === mode) return;
    setMode(next);
    setSaved(false);
    startTransition(async () => {
      await fetch("/api/admin/loyalty/mode", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ loyaltyMode: next }),
      });
      setSaved(true);
      setTimeout(() => setSaved(false), 2000);
      router.refresh();
    });
  };

  const options: { value: "visits" | "points"; label: string; desc: string }[] = [
    {
      value: "visits",
      label: "Nombre de visites",
      desc: "Récompense déclenchée automatiquement tous les N passages.",
    },
    {
      value: "points",
      label: "Points",
      desc: "1 € dépensé = 1 point. La cliente choisit sa récompense dans le catalogue.",
    },
  ];

  return (
    <div className="space-y-3">
      {options.map(opt => {
        const active = mode === opt.value;
        return (
          <button
            key={opt.value}
            onClick={() => handleChange(opt.value)}
            disabled={isPending}
            className="flex w-full items-start gap-4 rounded-2xl p-4 text-left transition-all disabled:opacity-70"
            style={active
              ? { background: "#EEF0FF", border: "2px solid #5865F2" }
              : { background: "#F8F9FA", border: "2px solid transparent" }}
          >
            <div
              className="mt-0.5 flex h-5 w-5 shrink-0 items-center justify-center rounded-full transition-all"
              style={active
                ? { background: "#5865F2", border: "2px solid #5865F2" }
                : { background: "transparent", border: "2px solid #EBEBED" }}
            >
              {active && <Check className="h-3 w-3 text-white" />}
            </div>
            <div className="min-w-0 flex-1">
              <p className="text-sm font-bold" style={{ color: active ? "#3730A3" : "#1C1C1E" }}>
                {opt.label}
              </p>
              <p className="mt-0.5 text-xs" style={{ color: active ? "#5865F2" : "#8E8E93" }}>
                {opt.desc}
              </p>
            </div>
          </button>
        );
      })}
      {saved && (
        <p className="flex items-center gap-1.5 text-xs font-medium" style={{ color: "#34C759" }}>
          <Check className="h-3.5 w-3.5" /> Enregistré
        </p>
      )}
    </div>
  );
}
