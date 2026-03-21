"use client";

import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { Check, AlertCircle, Sparkles } from "lucide-react";
import { Button } from "@/components/ui/button";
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
        className={cn(
          "rounded border p-6 text-center transition-all",
          isNewReward
            ? "border-amber-200 bg-amber-50"
            : "border-green-100 bg-green-50"
        )}
      >
        {isNewReward ? (
          <>
            <Sparkles className="mx-auto mb-3 h-8 w-8 text-amber-500" />
            <p className="text-lg font-semibold text-amber-900">
              Remise -20% débloquée !
            </p>
            <p className="mt-1 text-sm text-amber-700">
              {newCount} visites atteintes — Le bon a été envoyé par email.
            </p>
          </>
        ) : (
          <>
            <Check className="mx-auto mb-3 h-8 w-8 text-green-500" />
            <p className="text-base font-medium text-green-900">
              Visite enregistrée
            </p>
            <p className="mt-1 text-sm text-green-700">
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
        <div className="flex items-start gap-3 rounded border border-amber-200 bg-amber-50 p-4">
          <Sparkles className="mt-0.5 h-4 w-4 shrink-0 text-amber-500" />
          <div>
            <p className="text-sm font-semibold text-amber-900">
              Une remise -20% est disponible
            </p>
            <p className="text-xs text-amber-700 mt-0.5">
              Vérifiez le bon dans la section "Bons actifs" avant d'enregistrer la visite.
            </p>
          </div>
        </div>
      )}

      {/* Alerte prochaine récompense */}
      {isNextReward && !hasActiveVoucher && (
        <div className="flex items-start gap-3 rounded border border-blue-100 bg-blue-50 p-3">
          <AlertCircle className="mt-0.5 h-4 w-4 shrink-0 text-blue-500" />
          <p className="text-xs text-blue-700">
            Cette visite sera la <strong>{currentVisitCount + 1}ème</strong> — une remise -20% sera automatiquement générée.
          </p>
        </div>
      )}

      {/* Sélection des tags */}
      <div>
        <p className="mb-2 text-xs font-medium uppercase tracking-wider text-gray-500">
          Catégories (optionnel)
        </p>
        <div className="flex flex-wrap gap-2">
          {theme.visitTags.map((tag) => (
            <button
              key={tag}
              onClick={() => toggleTag(tag)}
              className={cn(
                "rounded border px-3 py-1.5 text-sm transition-all",
                selectedTags.includes(tag)
                  ? "border-[var(--color-primary)] bg-[var(--color-primary)] text-white"
                  : "border-gray-200 bg-white text-gray-600 hover:border-gray-300"
              )}
            >
              {tag}
            </button>
          ))}
        </div>
      </div>

      {/* Erreur */}
      {error && (
        <div className="flex items-center gap-2 rounded border border-red-100 bg-red-50 p-3">
          <AlertCircle className="h-4 w-4 shrink-0 text-red-500" />
          <p className="text-sm text-red-700">{error}</p>
        </div>
      )}

      {/* Bouton */}
      <Button
        onClick={handleSubmit}
        loading={isPending}
        size="lg"
        className="w-full"
      >
        Enregistrer la visite
      </Button>
    </div>
  );
}
