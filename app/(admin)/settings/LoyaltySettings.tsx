"use client";

import { useState, useTransition } from "react";
import { Tag, Gift, Euro } from "lucide-react";
import { motion } from "framer-motion";

type RewardType = "voucher_pct" | "gift" | "voucher_fixed";

interface Props {
  initialThreshold: number;
  initialDiscountPct: number;
  initialRewardType: RewardType;
  initialRewardLabel: string;
  initialRewardAmountEuros: number;
  initialRewardMinPurchaseEuros: number | null;
  initialEndowedBonus?: number;
}

const T = {
  text: "#1C1C1E", textTer: "#8E8E93", textQ: "#AEAEB2",
  accent: "#5865F2", accentLight: "#EEF0FF",
};

const inputStyle = {
  background: "#FAFAFA",
  border: "1px solid #E5E5EA",
  color: T.text,
};

export function LoyaltySettings({
  initialThreshold,
  initialDiscountPct,
  initialRewardType,
  initialRewardLabel,
  initialRewardAmountEuros,
  initialRewardMinPurchaseEuros,
  initialEndowedBonus = 0,
}: Props) {
  const [threshold, setThreshold] = useState(String(initialThreshold));
  const [discountPct, setDiscountPct] = useState(String(initialDiscountPct));
  const [rewardType, setRewardType] = useState<RewardType>(initialRewardType);
  const [rewardLabel, setRewardLabel] = useState(initialRewardLabel);
  const [amountEuros, setAmountEuros] = useState(String(initialRewardAmountEuros || 10));
  const [minPurchase, setMinPurchase] = useState(String(initialRewardMinPurchaseEuros ?? ""));
  const [endowedBonus, setEndowedBonus] = useState(initialEndowedBonus);
  const [saved, setSaved] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [isPending, startTransition] = useTransition();

  // Auto-generate label for voucher_fixed
  const autoFixedLabel = minPurchase
    ? `-${amountEuros}€ à partir de ${minPurchase}€ d'achat`
    : `${amountEuros}€ offerts`;

  const previewLabel = rewardType === "voucher_pct"
    ? rewardLabel || `-${discountPct}% sur votre prochaine visite`
    : rewardType === "voucher_fixed"
    ? rewardLabel || autoFixedLabel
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
      if (rewardType === "voucher_fixed") {
        const amt = Number(amountEuros);
        if (!amt || amt < 1) { setError("Montant invalide"); return; }
        body.rewardAmountEuros = amt;
        body.rewardMinPurchaseEuros = minPurchase ? Number(minPurchase) : null;
        // Auto-label si non saisi
        if (!body.rewardLabel) body.rewardLabel = autoFixedLabel;
      }
      body.endowedProgressBonus = endowedBonus;
      const res = await fetch("/api/admin/shop-settings", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(body),
      });
      if (!res.ok) { const d = await res.json(); setError(d.error ?? "Erreur"); return; }
      setSaved(true);
      setTimeout(() => setSaved(false), 2000);
    });
  };

  return (
    <motion.div
      initial={{ opacity: 0, y: 12 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.3, ease: [0.16, 1, 0.3, 1] }}
      className="bento-card p-5 space-y-5"
    >
      {/* Type de récompense */}
      <div className="space-y-2">
        <p className="text-[10px] font-semibold uppercase tracking-widest" style={{ color: T.textQ }}>
          Type de récompense
        </p>
        <div className="grid grid-cols-3 gap-2">
          {([
            { value: "voucher_pct",   label: "Remise %",     sub: "Code envoyé par email",    Icon: Tag  },
            { value: "voucher_fixed", label: "Bon fixe €",   sub: "Ex : -10€ dès 100€",       Icon: Euro },
            { value: "gift",          label: "Cadeau libre", sub: "Description libre",         Icon: Gift },
          ] as const).map(({ value, label, sub, Icon }) => (
            <button
              key={value}
              onClick={() => setRewardType(value)}
              className="flex items-start gap-2 rounded-xl p-3 text-left transition-all"
              style={rewardType === value
                ? { background: T.accentLight, border: "1px solid #C7CCFF" }
                : { background: "#FAFAFA", border: "1px solid #E5E5EA" }}
            >
              <Icon className="mt-0.5 h-4 w-4 shrink-0" style={{ color: rewardType === value ? T.accent : T.textQ }} />
              <div>
                <p className="text-sm font-semibold" style={{ color: rewardType === value ? T.accent : T.text }}>{label}</p>
                <p className="text-[10px]" style={{ color: T.textQ }}>{sub}</p>
              </div>
            </button>
          ))}
        </div>
      </div>

      {/* Seuil + remise / montant */}
      <div className="grid grid-cols-2 gap-4">
        <div className="space-y-2">
          <label className="block text-[10px] font-semibold uppercase tracking-widest" style={{ color: T.textQ }}>
            Visites pour récompense
          </label>
          <div className="relative">
            <input
              type="number" min={1} max={100} value={threshold}
              onChange={(e) => { setThreshold(e.target.value); setError(null); }}
              className="w-full rounded-xl px-3 py-2 text-sm outline-none placeholder:text-[#AEAEB2]"
              style={inputStyle}
            />
            <span className="absolute right-3 top-1/2 -translate-y-1/2 text-xs" style={{ color: T.textQ }}>passages</span>
          </div>
        </div>

        {rewardType === "voucher_pct" && (
          <div className="space-y-2">
            <label className="block text-[10px] font-semibold uppercase tracking-widest" style={{ color: T.textQ }}>
              Remise accordée
            </label>
            <div className="relative">
              <input
                type="number" min={5} max={80} value={discountPct}
                onChange={(e) => { setDiscountPct(e.target.value); setError(null); }}
                className="w-full rounded-xl px-3 py-2 text-sm outline-none"
                style={inputStyle}
              />
              <span className="absolute right-3 top-1/2 -translate-y-1/2 text-xs" style={{ color: T.textQ }}>%</span>
            </div>
          </div>
        )}

        {rewardType === "voucher_fixed" && (
          <div className="space-y-2">
            <label className="block text-[10px] font-semibold uppercase tracking-widest" style={{ color: T.textQ }}>
              Montant offert
            </label>
            <div className="relative">
              <input
                type="number" min={1} value={amountEuros}
                onChange={(e) => { setAmountEuros(e.target.value); setError(null); }}
                className="w-full rounded-xl px-3 py-2 text-sm outline-none"
                style={inputStyle}
              />
              <span className="absolute right-3 top-1/2 -translate-y-1/2 text-xs" style={{ color: T.textQ }}>€</span>
            </div>
          </div>
        )}
      </div>

      {/* Achat minimum (seulement pour voucher_fixed) */}
      {rewardType === "voucher_fixed" && (
        <div className="space-y-2">
          <label className="block text-[10px] font-semibold uppercase tracking-widest" style={{ color: T.textQ }}>
            À partir de <span style={{ color: "#D1D1D6" }}>— optionnel</span>
          </label>
          <div className="relative">
            <input
              type="number" min={0} value={minPurchase}
              onChange={(e) => { setMinPurchase(e.target.value); setError(null); }}
              placeholder="ex : 100"
              className="w-full rounded-xl px-3 py-2 text-sm outline-none placeholder:text-[#AEAEB2]"
              style={inputStyle}
            />
            <span className="absolute right-3 top-1/2 -translate-y-1/2 text-xs" style={{ color: T.textQ }}>€ d'achat</span>
          </div>
        </div>
      )}

      {/* Libellé */}
      <div className="space-y-2">
        <label className="block text-[10px] font-semibold uppercase tracking-widest" style={{ color: T.textQ }}>
          Libellé affiché aux client(e)s <span style={{ color: "#D1D1D6" }}>— optionnel</span>
        </label>
        <input
          type="text" value={rewardLabel}
          onChange={(e) => { setRewardLabel(e.target.value); setError(null); }}
          placeholder={
            rewardType === "voucher_pct" ? `-${discountPct}% sur votre prochaine visite`
            : rewardType === "voucher_fixed" ? autoFixedLabel
            : "ex : une bougie offerte, 15€ de crédit…"
          }
          className="w-full rounded-xl px-3 py-2 text-sm outline-none placeholder:text-[#AEAEB2]"
          style={inputStyle}
        />
      </div>

      {/* Progression dotée */}
      <div className="space-y-2">
        <label className="block text-[10px] font-semibold uppercase tracking-widest" style={{ color: T.textQ }}>
          Bonus de bienvenue <span style={{ color: "#D1D1D6" }}>— nouveaux clients</span>
        </label>
        <div className="flex items-center gap-3">
          {[0, 1, 2, 3].map(n => (
            <button key={n} type="button"
              onClick={() => setEndowedBonus(n)}
              className="flex-1 rounded-xl py-2 text-sm font-bold transition-all"
              style={endowedBonus === n
                ? { background: T.accentLight, border: "1.5px solid #5865F2", color: T.accent }
                : { background: "#FAFAFA", border: "1px solid #E5E5EA", color: T.textQ }
              }>
              {n === 0 ? "Aucun" : `+${n}`}
            </button>
          ))}
        </div>
        {endowedBonus > 0 && (
          <p className="text-[11px]" style={{ color: T.textTer }}>
            Chaque nouveau client démarre avec {endowedBonus} passage{endowedBonus > 1 ? "s" : ""} déjà validé{endowedBonus > 1 ? "s" : ""} — il se sent plus proche de la récompense dès le départ.
          </p>
        )}
      </div>

      {/* Aperçu */}
      <div className="rounded-xl px-4 py-3" style={{ background: "#FFF9E6", border: "1px solid #FDE68A" }}>
        <p className="text-xs" style={{ color: "#92610A" }}>
          Règle active :{" "}
          <strong style={{ color: "#7C4A00" }}>
            {threshold} passage{Number(threshold) > 1 ? "s" : ""} → &ldquo;{previewLabel}&rdquo;
          </strong>
        </p>
      </div>

      {error && <p className="text-xs" style={{ color: "#DC2626" }}>{error}</p>}

      <button
        onClick={save}
        disabled={isPending}
        className="w-full rounded-xl py-2.5 text-sm font-semibold transition-all disabled:opacity-40"
        style={saved
          ? { background: "#E8FAF0", border: "1px solid #BBF7D0", color: "#15803D" }
          : { background: T.accentLight, border: "1px solid #C7CCFF", color: T.accent }}
      >
        {isPending ? "Enregistrement…" : saved ? "Enregistré ✓" : "Enregistrer le programme"}
      </button>
    </motion.div>
  );
}
