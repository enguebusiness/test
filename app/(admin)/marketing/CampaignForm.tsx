"use client";

import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { Send, Users, Tag, AlertCircle } from "lucide-react";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";

interface CampaignFormProps {
  shopId: string;
  availableTags: string[];
  totalAudience: number;
}

type Channel = "email" | "push" | "both";

export function CampaignForm({ shopId, availableTags, totalAudience }: CampaignFormProps) {
  const [title, setTitle] = useState("");
  const [message, setMessage] = useState("");
  const [selectedTags, setSelectedTags] = useState<string[]>([]);
  const [channel, setChannel] = useState<Channel>("email");
  const [audiencePreview, setAudiencePreview] = useState<number | null>(null);
  const [loadingPreview, setLoadingPreview] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState<string | null>(null);
  const [isPending, startTransition] = useTransition();
  const router = useRouter();

  const toggleTag = (tag: string) => {
    setSelectedTags((prev) =>
      prev.includes(tag) ? prev.filter((t) => t !== tag) : [...prev, tag]
    );
    setAudiencePreview(null);
  };

  const handlePreview = async () => {
    setLoadingPreview(true);
    const res = await fetch("/api/marketing/audience-preview", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ shopId, targetTags: selectedTags }),
    });
    const data = await res.json();
    setAudiencePreview(data.count ?? 0);
    setLoadingPreview(false);
  };

  const handleSend = () => {
    if (!title || !message) {
      setError("Titre et message sont requis.");
      return;
    }
    setError(null);

    startTransition(async () => {
      // 1. Créer la campagne en brouillon
      const createRes = await fetch("/api/marketing/campaigns", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          shopId,
          title,
          message,
          targetTags: selectedTags.length > 0 ? selectedTags : null,
          channel,
        }),
      });
      const { campaignId, error: createError } = await createRes.json();
      if (createError) { setError(createError); return; }

      // 2. Envoyer
      const sendRes = await fetch("/api/marketing/send", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ campaignId }),
      });
      const { sentCount, error: sendError } = await sendRes.json();
      if (sendError) { setError(sendError); return; }

      setSuccess(`Campagne envoyée à ${sentCount} client${sentCount > 1 ? "s" : ""}.`);
      setTitle("");
      setMessage("");
      setSelectedTags([]);
      setAudiencePreview(null);
      router.refresh();
    });
  };

  const estimatedAudience = audiencePreview ?? (selectedTags.length === 0 ? totalAudience : null);

  return (
    <div className="rounded border border-gray-100 bg-white p-5 space-y-5">
      {success ? (
        <div className="rounded border border-green-100 bg-green-50 p-4 text-center">
          <p className="text-sm font-medium text-green-900">{success}</p>
          <button
            onClick={() => setSuccess(null)}
            className="mt-2 text-xs text-green-700 underline"
          >
            Nouvelle campagne
          </button>
        </div>
      ) : (
        <>
          <Input
            label="Titre / Objet"
            value={title}
            onChange={(e) => setTitle(e.target.value)}
            placeholder="Soldes privées — -20% ce week-end"
          />

          <div>
            <label className="block text-xs font-medium uppercase tracking-wider text-gray-500 mb-1.5">
              Message
            </label>
            <textarea
              value={message}
              onChange={(e) => setMessage(e.target.value)}
              placeholder="Bonsoir ! À l'occasion de nos soldes privées, profitez de 20% de remise sur toute la collection ce samedi et dimanche."
              rows={4}
              className="w-full rounded border border-gray-200 px-3 py-2.5 text-sm text-gray-900 placeholder:text-gray-400 focus:border-[var(--color-primary)] focus:outline-none focus:ring-1 focus:ring-[var(--color-primary)] resize-none"
            />
            <p className="mt-1 text-right text-xs text-gray-400">{message.length} caractères</p>
          </div>

          {/* Canal */}
          <div>
            <p className="mb-2 text-xs font-medium uppercase tracking-wider text-gray-500">Canal</p>
            <div className="flex gap-2">
              {(["email", "push", "both"] as Channel[]).map((c) => (
                <button
                  key={c}
                  onClick={() => setChannel(c)}
                  className={cn(
                    "rounded border px-3 py-1.5 text-sm transition-all",
                    channel === c
                      ? "border-[var(--color-primary)] bg-[var(--color-primary)] text-white"
                      : "border-gray-200 text-gray-600 hover:border-gray-300"
                  )}
                >
                  {c === "email" ? "Email" : c === "push" ? "Notification" : "Les deux"}
                </button>
              ))}
            </div>
          </div>

          {/* Ciblage par habitudes d'achat */}
          {availableTags.length > 0 && (
            <div>
              <div className="flex items-center gap-2 mb-2">
                <Tag className="h-3.5 w-3.5 text-gray-400" />
                <p className="text-xs font-medium uppercase tracking-wider text-gray-500">
                  Ciblage par habitudes d'achat
                </p>
              </div>
              <p className="mb-2 text-xs text-gray-400">
                Laisser vide = envoyer à toutes les clientes. Sélectionner des catégories = cibler les clientes qui les ont achetées.
              </p>
              <div className="flex flex-wrap gap-2">
                {availableTags.map((tag) => (
                  <button
                    key={tag}
                    onClick={() => toggleTag(tag)}
                    className={cn(
                      "rounded border px-2.5 py-1 text-xs transition-all",
                      selectedTags.includes(tag)
                        ? "border-[var(--color-primary)] bg-[var(--color-primary)] text-white"
                        : "border-gray-200 text-gray-600 hover:border-gray-300"
                    )}
                  >
                    {tag}
                  </button>
                ))}
              </div>

              {/* Aperçu audience */}
              <div className="mt-3 flex items-center gap-3">
                <button
                  onClick={handlePreview}
                  disabled={loadingPreview}
                  className="text-xs text-[var(--color-primary)] underline underline-offset-2 hover:opacity-80 disabled:opacity-50"
                >
                  {loadingPreview ? "Calcul..." : "Estimer l'audience"}
                </button>
                {estimatedAudience !== null && (
                  <span className="flex items-center gap-1 text-xs text-gray-600">
                    <Users className="h-3.5 w-3.5" />
                    {estimatedAudience} client{estimatedAudience > 1 ? "es" : "e"} concernée{estimatedAudience > 1 ? "s" : ""}
                  </span>
                )}
              </div>
            </div>
          )}

          {error && (
            <div className="flex items-center gap-2 rounded border border-red-100 bg-red-50 p-3">
              <AlertCircle className="h-4 w-4 shrink-0 text-red-500" />
              <p className="text-sm text-red-700">{error}</p>
            </div>
          )}

          <Button
            onClick={handleSend}
            loading={isPending}
            size="lg"
            className="w-full flex items-center gap-2"
          >
            <Send className="h-4 w-4" />
            Envoyer la campagne
          </Button>
        </>
      )}
    </div>
  );
}
