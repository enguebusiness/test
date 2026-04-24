"use client";

import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { Check, AlertCircle, Sparkles } from "lucide-react";

const T = {
  text: "#1C1C1E", textSec: "#48484A", textTer: "#8E8E93", textQ: "#AEAEB2",
  accent: "#5865F2", accentLight: "#EEF0FF",
};

const SPEND_RANGES = [
  { value: "<50", label: "< 50€" },
  { value: "50-100", label: "50–100€" },
  { value: "100-200", label: "100–200€" },
  { value: "200+", label: "200€ +" },
] as const;

interface VisitFormProps {
  customerId: string;
  shopId: string;
  currentVisitCount: number;
  rewardThreshold?: number;
  hasActiveVoucher?: boolean;
  availableTags?: string[];
  onSuccess?: (newCount: number) => void;
}

export function VisitForm({
  customerId,
  shopId,
  currentVisitCount,
  rewardThreshold = 10,
  hasActiveVoucher = false,
  availableTags,
  onSuccess,
}: VisitFormProps) {
  const [selectedTags, setSelectedTags] = useState<string[]>([]);
  const [spendRange, setSpendRange] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState(false);
  const [newCount, setNewCount] = useState<number | null>(null);
  const [confirmationMinutes, setConfirmationMinutes] = useState<number | null>(null);
  const [isPending, startTransition] = useTransition();
  const router = useRouter();

  const isNextReward =
    currentVisitCount % rewardThreshold === rewardThreshold - 1 &&
    currentVisitCount > 0;

  const toggleTag = (tag: string) => {
    setSelectedTags((prev) =>
      prev.includes(tag) ? prev.filter((t) => t !== tag) : [...prev, tag]
    );
  };

  const handleSubmit = (force = false) => {
    setError(null);
    setConfirmationMinutes(null);
    startTransition(async () => {
      const addedBy = sessionStorage.getItem("seller_name") ?? undefined;
      const res = await fetch("/api/visits", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          customerId,
          shopId,
          tags: selectedTags,
          addedBy,
          spendRange: spendRange ?? undefined,
          force,
        }),
      });

      const data = await res.json();

      if (!res.ok) {
        setError(data.error ?? "Une erreur est survenue");
        return;
      }

      if (data.requiresConfirmation) {
        setConfirmationMinutes(data.minutesAgo ?? 0);
        return;
      }

      setNewCount(data.visitCount);
      setSuccess(true);
      setSelectedTags([]);
      setSpendRange(null);
      onSuccess?.(data.visitCount);

      setTimeout(() => {
        setSuccess(false);
        setNewCount(null);
        router.refresh();
      }, 2500);
    });
  };

  if (success && newCount !== null) {
    const isNewReward = newCount % rewardThreshold === 0;
    return (
      <div
        className="rounded-2xl p-6 text-center"
        style={
          isNewReward
            ? { background: "#FFF9E6", border: "1px solid #FDE68A" }
            : { background: "#E8FAF0", border: "1px solid #BBF7D0" }
        }
      >
        {isNewReward ? (
          <>
            <Sparkles className="mx-auto mb-3 h-8 w-8" style={{ color: "#FF9500" }} />
            <p className="text-lg font-semibold" style={{ color: "#92610A" }}>Remise débloquée !</p>
            <p className="mt-1 text-sm" style={{ color: "#B45309" }}>
              {newCount} visites atteintes — Le bon a été envoyé par email.
            </p>
          </>
        ) : (
          <>
            <Check className="mx-auto mb-3 h-8 w-8" style={{ color: "#34C759" }} />
            <p className="text-base font-semibold" style={{ color: "#15803D" }}>Visite enregistrée</p>
            <p className="mt-1 text-sm" style={{ color: "#34C759" }}>
              {newCount} visite{newCount > 1 ? "s" : ""} au total
            </p>
          </>
        )}
      </div>
    );
  }

  return (
    <div className="space-y-5">
      {/* Alerte remise disponible */}
      {hasActiveVoucher && (
        <div
          className="flex items-start gap-3 rounded-2xl p-4"
          style={{ background: "#FFF9E6", border: "1px solid #FDE68A" }}
        >
          <Sparkles className="mt-0.5 h-4 w-4 shrink-0" style={{ color: "#FF9500" }} />
          <div>
            <p className="text-sm font-semibold" style={{ color: "#92610A" }}>Une remise est disponible</p>
            <p className="text-xs mt-0.5" style={{ color: "#B45309" }}>
              Vérifiez le bon dans la section &quot;Bons actifs&quot; avant d&apos;enregistrer la visite.
            </p>
          </div>
        </div>
      )}

      {/* Alerte prochaine récompense */}
      {isNextReward && !hasActiveVoucher && (
        <div
          className="flex items-start gap-3 rounded-2xl p-3"
          style={{ background: T.accentLight, border: "1px solid #C7CCFF" }}
        >
          <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" style={{ color: T.accent }} />
          <p className="text-xs" style={{ color: T.accent }}>
            Cette visite sera la{" "}
            <strong>{currentVisitCount + 1}ème</strong> — une remise sera automatiquement générée.
          </p>
        </div>
      )}

      {/* Tags */}
      {availableTags && availableTags.length > 0 && (
        <div>
          <p className="mb-2 text-[10px] font-semibold uppercase tracking-widest" style={{ color: T.textQ }}>
            Catégories (optionnel)
          </p>
          <div className="flex flex-wrap gap-2">
            {availableTags.map((tag) => (
              <button
                key={tag}
                onClick={() => toggleTag(tag)}
                className="rounded-xl px-3 py-1.5 text-sm font-medium transition-all"
                style={
                  selectedTags.includes(tag)
                    ? { background: T.accentLight, border: "1px solid #C7CCFF", color: T.accent }
                    : { background: "#FAFAFA", border: "1px solid #E5E5EA", color: T.textTer }
                }
              >
                {tag}
              </button>
            ))}
          </div>
        </div>
      )}

      {/* Fourchette de dépense */}
      <div>
        <p className="mb-2 text-[10px] font-semibold uppercase tracking-widest" style={{ color: T.textQ }}>
          Panier estimé (optionnel)
        </p>
        <div className="flex gap-2 flex-wrap">
          {SPEND_RANGES.map(({ value, label }) => (
            <button
              key={value}
              onClick={() => setSpendRange(spendRange === value ? null : value)}
              className="rounded-xl px-3 py-1.5 text-sm font-medium transition-all"
              style={
                spendRange === value
                  ? { background: "#FFF9E6", border: "1px solid #FDE68A", color: "#92610A" }
                  : { background: "#FAFAFA", border: "1px solid #E5E5EA", color: T.textTer }
              }
            >
              {label}
            </button>
          ))}
        </div>
      </div>

      {/* Confirmation doublon */}
      {confirmationMinutes !== null && (
        <div
          className="rounded-2xl p-4 space-y-3"
          style={{ background: "#FFF9E6", border: "1px solid #FDE68A" }}
        >
          <div className="flex items-start gap-2">
            <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" style={{ color: "#FF9500" }} />
            <div>
              <p className="text-sm font-semibold" style={{ color: "#92610A" }}>
                Passage enregistré il y a {confirmationMinutes} min
              </p>
              <p className="text-xs mt-0.5" style={{ color: "#B45309" }}>
                Vous êtes sûr de vouloir comptabiliser un deuxième passage ?
              </p>
            </div>
          </div>
          <div className="flex gap-2">
            <button
              onClick={() => setConfirmationMinutes(null)}
              className="flex-1 rounded-xl py-2 text-xs font-medium transition-all"
              style={{ background: "#FAFAFA", border: "1px solid #E5E5EA", color: T.textTer }}
            >
              Annuler
            </button>
            <button
              onClick={() => handleSubmit(true)}
              disabled={isPending}
              className="flex-1 rounded-xl py-2 text-xs font-bold transition-all disabled:opacity-50"
              style={{ background: "#FFF9E6", border: "1px solid #FDE68A", color: "#92610A" }}
            >
              {isPending ? "…" : "Confirmer quand même"}
            </button>
          </div>
        </div>
      )}

      {/* Erreur */}
      {error && (
        <div
          className="flex items-center gap-2 rounded-xl p-3"
          style={{ background: "#FFE5E5", border: "1px solid #FECACA" }}
        >
          <AlertCircle className="h-4 w-4 shrink-0" style={{ color: "#DC2626" }} />
          <p className="text-sm" style={{ color: "#DC2626" }}>{error}</p>
        </div>
      )}

      {/* Bouton */}
      <button
        onClick={() => handleSubmit()}
        disabled={isPending}
        className="w-full flex items-center justify-center gap-2 rounded-xl py-3 text-sm font-semibold transition-all disabled:opacity-50"
        style={{ background: T.accentLight, border: "1px solid #C7CCFF", color: T.accent }}
      >
        {isPending ? (
          <span className="h-4 w-4 animate-spin rounded-full border-2 border-current border-t-transparent" />
        ) : null}
        Enregistrer la visite
      </button>
    </div>
  );
}
