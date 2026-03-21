"use client";

import { useState, useTransition } from "react";

interface Props {
  initialThreshold: number;
  initialDiscountPct: number;
}

export function LoyaltySettings({ initialThreshold, initialDiscountPct }: Props) {
  const [threshold, setThreshold] = useState(String(initialThreshold));
  const [discountPct, setDiscountPct] = useState(String(initialDiscountPct));
  const [saved, setSaved] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [isPending, startTransition] = useTransition();

  const save = () => {
    setError(null);
    startTransition(async () => {
      const res = await fetch("/api/admin/shop-settings", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          rewardThreshold: Number(threshold),
          rewardDiscountPct: Number(discountPct),
        }),
      });
      if (!res.ok) {
        const d = await res.json();
        setError(d.error ?? "Erreur");
        return;
      }
      setSaved(true);
      setTimeout(() => setSaved(false), 2000);
    });
  };

  return (
    <div
      className="rounded-xl p-5 space-y-5"
      style={{ background: "rgba(255,255,255,0.03)", border: "0.5px solid rgba(229,229,229,0.1)" }}
    >
      <div className="grid grid-cols-2 gap-4">
        {/* Seuil de visites */}
        <div className="space-y-2">
          <label className="block text-[10px] font-medium uppercase tracking-widest text-white/30">
            Visites pour récompense
          </label>
          <div className="relative">
            <input
              type="number"
              min={2}
              max={100}
              value={threshold}
              onChange={(e) => { setThreshold(e.target.value); setError(null); }}
              className="w-full rounded px-3 py-2 text-sm outline-none"
              style={{
                background: "rgba(255,255,255,0.04)",
                border: "0.5px solid rgba(229,229,229,0.13)",
                color: "rgba(229,229,229,0.8)",
              }}
            />
            <span
              className="absolute right-3 top-1/2 -translate-y-1/2 text-xs"
              style={{ color: "rgba(229,229,229,0.25)" }}
            >
              passages
            </span>
          </div>
          <p className="text-[10px] text-white/20">
            Actuellement : tous les {initialThreshold} passages
          </p>
        </div>

        {/* Pourcentage de remise */}
        <div className="space-y-2">
          <label className="block text-[10px] font-medium uppercase tracking-widest text-white/30">
            Remise accordée
          </label>
          <div className="relative">
            <input
              type="number"
              min={5}
              max={80}
              value={discountPct}
              onChange={(e) => { setDiscountPct(e.target.value); setError(null); }}
              className="w-full rounded px-3 py-2 text-sm outline-none"
              style={{
                background: "rgba(255,255,255,0.04)",
                border: "0.5px solid rgba(229,229,229,0.13)",
                color: "rgba(229,229,229,0.8)",
              }}
            />
            <span
              className="absolute right-3 top-1/2 -translate-y-1/2 text-xs"
              style={{ color: "rgba(229,229,229,0.25)" }}
            >
              %
            </span>
          </div>
          <p className="text-[10px] text-white/20">
            Actuellement : -{initialDiscountPct}% de réduction
          </p>
        </div>
      </div>

      {/* Aperçu de la règle */}
      <div
        className="rounded px-4 py-3"
        style={{
          background: "rgba(229,179,0,0.04)",
          border: "0.5px solid rgba(229,179,0,0.12)",
        }}
      >
        <p className="text-xs text-yellow-300/50">
          Règle active :{" "}
          <strong className="text-yellow-300/70">
            {threshold} passages = -{discountPct}% de remise
          </strong>
        </p>
      </div>

      {error && <p className="text-xs text-red-400/70">{error}</p>}

      <button
        onClick={save}
        disabled={isPending}
        className="w-full rounded py-2 text-sm font-medium transition-all disabled:opacity-40"
        style={{
          background: saved ? "rgba(34,197,94,0.09)" : "rgba(229,229,229,0.07)",
          border: saved ? "0.5px solid rgba(34,197,94,0.2)" : "0.5px solid rgba(229,229,229,0.15)",
          color: saved ? "rgba(134,239,172,0.8)" : "rgba(229,229,229,0.6)",
        }}
      >
        {isPending ? "Enregistrement…" : saved ? "Enregistré ✓" : "Enregistrer le programme"}
      </button>
    </div>
  );
}
