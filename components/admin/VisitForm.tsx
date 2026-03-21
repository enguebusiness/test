"use client";

import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { Check, AlertCircle, Sparkles } from "lucide-react";
import { cn } from "@/lib/utils";
import theme from "@/theme.config";

interface VisitFormProps {
  customerId: string;
  shopId: string;
  currentVisitCount: number;
  rewardThreshold?: number;
  hasActiveVoucher?: boolean;
  onSuccess?: (newCount: number) => void;
}

export function VisitForm({
  customerId,
  shopId,
  currentVisitCount,
  rewardThreshold = 10,
  hasActiveVoucher = false,
  onSuccess,
}: VisitFormProps) {
  const [selectedTags, setSelectedTags] = useState<string[]>([]);
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState(false);
  const [newCount, setNewCount] = useState<number | null>(null);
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

  const handleSubmit = () => {
    setError(null);
    startTransition(async () => {
      const addedBy = sessionStorage.getItem("seller_name") ?? undefined;
      const res = await fetch("/api/visits", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ customerId, shopId, tags: selectedTags, addedBy }),
      });

      const data = await res.json();

      if (!res.ok) {
        setError(data.error ?? "Une erreur est survenue");
        return;
      }

      setNewCount(data.visitCount);
      setSuccess(true);
      setSelectedTags([]);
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
        className="rounded-lg p-6 text-center"
        style={
          isNewReward
            ? {
                background: "rgba(234,179,8,0.07)",
                border: "0.5px solid rgba(234,179,8,0.22)",
              }
            : {
                background: "rgba(34,197,94,0.07)",
                border: "0.5px solid rgba(34,197,94,0.18)",
              }
        }
      >
        {isNewReward ? (
          <>
            <Sparkles className="mx-auto mb-3 h-8 w-8 text-yellow-400/70" />
            <p className="text-lg font-semibold text-yellow-300/80">
              Remise -20% débloquée !
            </p>
            <p className="mt-1 text-sm text-yellow-300/50">
              {newCount} visites atteintes — Le bon a été envoyé par email.
            </p>
          </>
        ) : (
          <>
            <Check className="mx-auto mb-3 h-8 w-8 text-emerald-400/70" />
            <p className="text-base font-medium text-emerald-300/80">
              Visite enregistrée
            </p>
            <p className="mt-1 text-sm text-emerald-300/50">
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
          className="flex items-start gap-3 rounded-lg p-4"
          style={{
            background: "rgba(234,179,8,0.07)",
            border: "0.5px solid rgba(234,179,8,0.2)",
          }}
        >
          <Sparkles className="mt-0.5 h-4 w-4 shrink-0 text-yellow-400/70" />
          <div>
            <p className="text-sm font-semibold text-yellow-300/75">
              Une remise -20% est disponible
            </p>
            <p className="text-xs text-yellow-300/45 mt-0.5">
              Vérifiez le bon dans la section "Bons actifs" avant d'enregistrer la visite.
            </p>
          </div>
        </div>
      )}

      {/* Alerte prochaine récompense */}
      {isNextReward && !hasActiveVoucher && (
        <div
          className="flex items-start gap-3 rounded-lg p-3"
          style={{
            background: "rgba(147,197,253,0.06)",
            border: "0.5px solid rgba(147,197,253,0.15)",
          }}
        >
          <AlertCircle className="mt-0.5 h-4 w-4 shrink-0 text-blue-300/60" />
          <p className="text-xs text-blue-200/50">
            Cette visite sera la <strong className="text-blue-200/70">{currentVisitCount + 1}ème</strong> — une remise -20% sera automatiquement générée.
          </p>
        </div>
      )}

      {/* Tags */}
      <div>
        <p className="mb-2 text-[10px] font-medium uppercase tracking-widest text-white/30">
          Catégories (optionnel)
        </p>
        <div className="flex flex-wrap gap-2">
          {theme.visitTags.map((tag) => (
            <button
              key={tag}
              onClick={() => toggleTag(tag)}
              className="rounded px-3 py-1.5 text-sm transition-all"
              style={
                selectedTags.includes(tag)
                  ? {
                      background: "rgba(229,229,229,0.12)",
                      border: "0.5px solid rgba(229,229,229,0.28)",
                      color: "rgba(229,229,229,0.9)",
                    }
                  : {
                      background: "rgba(255,255,255,0.03)",
                      border: "0.5px solid rgba(229,229,229,0.1)",
                      color: "rgba(229,229,229,0.4)",
                    }
              }
            >
              {tag}
            </button>
          ))}
        </div>
      </div>

      {/* Erreur */}
      {error && (
        <div
          className="flex items-center gap-2 rounded-lg p-3"
          style={{
            background: "rgba(239,68,68,0.07)",
            border: "0.5px solid rgba(239,68,68,0.18)",
          }}
        >
          <AlertCircle className="h-4 w-4 shrink-0 text-red-400" />
          <p className="text-sm text-red-400/80">{error}</p>
        </div>
      )}

      {/* Bouton */}
      <button
        onClick={handleSubmit}
        disabled={isPending}
        className="w-full flex items-center justify-center gap-2 rounded-lg py-3 text-sm font-medium transition-all disabled:opacity-50"
        style={{
          background: "rgba(229,229,229,0.08)",
          border: "0.5px solid rgba(229,229,229,0.18)",
          color: "rgba(229,229,229,0.75)",
        }}
      >
        {isPending ? (
          <span className="h-4 w-4 animate-spin rounded-full border-2 border-current border-t-transparent" />
        ) : null}
        Enregistrer la visite
      </button>
    </div>
  );
}
