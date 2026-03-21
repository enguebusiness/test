"use client";

import { useState, useTransition } from "react";
import { Tag, Gift } from "lucide-react";

type RewardType = "voucher_pct" | "gift";

interface Props {
  initialThreshold: number;
  initialDiscountPct: number;
  initialRewardType: RewardType;
  initialRewardLabel: string;
}

export function LoyaltySettings({
  initialThreshold,
  initialDiscountPct,
  initialRewardType,
  initialRewardLabel,
}: Props) {
  const [threshold, setThreshold] = useState(String(initialThreshold));
  const [discountPct, setDiscountPct] = useState(String(initialDiscountPct));
  const [rewardType, setRewardType] = useState<RewardType>(initialRewardType);
  const [rewardLabel, setRewardLabel] = useState(initialRewardLabel);
  const [saved, setSaved] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [isPending, startTransition] = useTransition();

  const previewLabel =
    rewardType === "voucher_pct"
      ? rewardLabel || `-${discountPct}% sur votre prochaine visite`
      : rewardLabel || "une récompense";

  const save = () => {
    setError(null);
    startTransition(async () => {
      const body: Record<string, unknown> = {
        rewardThreshold: Number(threshold),
        rewardType,
        rewardLabel: rewardLabel.trim() || null,
      };
      if (rewardType === "voucher_pct") {
        body.rewardDiscountPct = Number(discountPct);
      }
      const res = await fetch("/api/admin/shop-settings", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(body),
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
      {/* Type de récompense */}
      <div className="space-y-2">
        <p className="text-[10px] font-medium uppercase tracking-widest text-white/30">
          Type de récompense
        </p>
        <div className="grid grid-cols-2 gap-2">
          {(
            [
              { value: "voucher_pct", label: "Bon de réduction", sub: "Code envoyé par email", Icon: Tag },
              { value: "gift", label: "Cadeau ou autre", sub: "Description libre", Icon: Gift },
            ] as const
          ).map(({ value, label, sub, Icon }) => (
            <button
              key={value}
              onClick={() => setRewardType(value)}
              className="flex items-start gap-3 rounded-lg p-3 text-left transition-all"
              style={
                rewardType === value
                  ? {
                      background: "rgba(229,179,0,0.07)",
                      border: "0.5px solid rgba(229,179,0,0.25)",
                    }
                  : {
                      background: "rgba(255,255,255,0.02)",
                      border: "0.5px solid rgba(229,229,229,0.09)",
                    }
              }
            >
              <Icon
                className="mt-0.5 h-4 w-4 shrink-0"
                style={{ color: rewardType === value ? "rgba(229,179,0,0.7)" : "rgba(229,229,229,0.25)" }}
              />
              <div>
                <p
                  className="text-sm font-medium"
                  style={{ color: rewardType === value ? "rgba(229,179,0,0.8)" : "rgba(229,229,229,0.5)" }}
                >
                  {label}
                </p>
                <p className="text-[10px]" style={{ color: "rgba(229,229,229,0.25)" }}>
                  {sub}
                </p>
              </div>
            </button>
          ))}
        </div>
      </div>

      {/* Seuil + remise */}
      <div className="grid grid-cols-2 gap-4">
        <div className="space-y-2">
          <label className="block text-[10px] font-medium uppercase tracking-widest text-white/30">
            Visites pour récompense
          </label>
          <div className="relative">
            <input
              type="number"
              min={1}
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
        </div>

        {rewardType === "voucher_pct" && (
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
          </div>
        )}
      </div>

      {/* Libellé personnalisé */}
      <div className="space-y-2">
        <label className="block text-[10px] font-medium uppercase tracking-widest text-white/30">
          Libellé affiché aux clientes{" "}
          <span style={{ color: "rgba(229,229,229,0.18)" }}>— optionnel</span>
        </label>
        <input
          type="text"
          value={rewardLabel}
          onChange={(e) => { setRewardLabel(e.target.value); setError(null); }}
          placeholder={
            rewardType === "voucher_pct"
              ? `ex : -${discountPct}% sur votre prochaine visite`
              : "ex : une bougie offerte, 15€ de crédit…"
          }
          className="w-full rounded px-3 py-2 text-sm outline-none"
          style={{
            background: "rgba(255,255,255,0.04)",
            border: "0.5px solid rgba(229,229,229,0.13)",
            color: "rgba(229,229,229,0.8)",
          }}
        />
      </div>

      {/* Aperçu */}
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
            {threshold} passage{Number(threshold) > 1 ? "s" : ""} →{" "}
            {rewardType === "voucher_pct" ? `code -${discountPct}%` : "cadeau"} —{" "}
            &ldquo;{previewLabel}&rdquo;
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
