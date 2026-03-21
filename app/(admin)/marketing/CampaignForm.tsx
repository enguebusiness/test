"use client";

import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { Send, Users, Tag, AlertCircle, Smartphone } from "lucide-react";
import { cn } from "@/lib/utils";

interface Segment {
  id: string;
  label: string;
  description: string;
  count: number;
  type: "sleeping" | "almost_reward";
}

interface CampaignFormProps {
  shopId: string;
  availableTags: string[];
  totalAudience: number;
  segments?: Segment[];
}

type Channel = "email" | "push" | "both";

// ─── iPhone push preview ────────────────────────────────────────────────────

function IphonePreview({ title, message }: { title: string; message: string }) {
  return (
    <div className="flex justify-center">
      <div className="relative w-[180px]">
        {/* Phone body */}
        <div
          className="rounded-[22px] px-3 pt-8 pb-5"
          style={{
            background: "#111",
            border: "5px solid #2a2a2a",
            boxShadow: "0 20px 40px rgba(0,0,0,0.5)",
          }}
        >
          {/* Dynamic island */}
          <div
            className="absolute top-2 left-1/2 -translate-x-1/2 h-4 w-14 rounded-full"
            style={{ background: "#0a0a0a" }}
          />

          {/* Lock screen blur bg */}
          <div
            className="rounded-[14px] p-3 space-y-1"
            style={{
              background: "rgba(255,255,255,0.1)",
              backdropFilter: "blur(8px)",
            }}
          >
            {/* App row */}
            <div className="flex items-center gap-1.5">
              <div
                className="h-5 w-5 rounded-md flex items-center justify-center text-[7px] font-bold text-white"
                style={{ background: "#1a1a2e" }}
              >
                R
              </div>
              <span className="text-[9px] font-medium text-white/60 flex-1">Récurrence</span>
              <span className="text-[8px] text-white/35">maintenant</span>
            </div>

            {/* Title */}
            <p
              className="text-[11px] font-semibold text-white leading-tight"
              style={{ lineClamp: 1 }}
            >
              {title || "Titre de votre campagne"}
            </p>

            {/* Message */}
            <p className="text-[9.5px] text-white/55 leading-tight" style={{ lineClamp: 2 }}>
              {message || "Le message de votre notification apparaît ici, limité à 2 lignes."}
            </p>
          </div>

          {/* Home indicator */}
          <div
            className="mx-auto mt-4 h-0.5 w-12 rounded-full"
            style={{ background: "rgba(255,255,255,0.15)" }}
          />
        </div>
      </div>
    </div>
  );
}

// ─── Form ────────────────────────────────────────────────────────────────────

export function CampaignForm({
  shopId,
  availableTags,
  totalAudience,
  segments = [],
}: CampaignFormProps) {
  const [title, setTitle] = useState("");
  const [message, setMessage] = useState("");
  const [selectedTags, setSelectedTags] = useState<string[]>([]);
  const [selectedSegment, setSelectedSegment] = useState<Segment | null>(null);
  const [channel, setChannel] = useState<Channel>("email");
  const [audiencePreview, setAudiencePreview] = useState<number | null>(null);
  const [loadingPreview, setLoadingPreview] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState<string | null>(null);
  const [isPending, startTransition] = useTransition();
  const router = useRouter();

  const showPhonePreview = channel === "push" || channel === "both";

  const toggleTag = (tag: string) => {
    setSelectedSegment(null);
    setSelectedTags((prev) =>
      prev.includes(tag) ? prev.filter((t) => t !== tag) : [...prev, tag]
    );
    setAudiencePreview(null);
  };

  const selectSegment = (seg: Segment) => {
    if (selectedSegment?.id === seg.id) {
      setSelectedSegment(null);
      setAudiencePreview(null);
    } else {
      setSelectedSegment(seg);
      setSelectedTags([]);
      setAudiencePreview(seg.count);
    }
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
      const createRes = await fetch("/api/marketing/campaigns", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          shopId,
          title,
          message,
          targetTags: selectedTags.length > 0 ? selectedTags : null,
          channel,
          segmentType: selectedSegment?.type ?? null,
        }),
      });
      const { campaignId, error: createError } = await createRes.json();
      if (createError) {
        setError(createError);
        return;
      }

      const sendRes = await fetch("/api/marketing/send", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ campaignId }),
      });
      const { sentCount, error: sendError } = await sendRes.json();
      if (sendError) {
        setError(sendError);
        return;
      }

      setSuccess(`Campagne envoyée à ${sentCount} client${sentCount > 1 ? "s" : ""}.`);
      setTitle("");
      setMessage("");
      setSelectedTags([]);
      setSelectedSegment(null);
      setAudiencePreview(null);
      router.refresh();
    });
  };

  const estimatedAudience =
    audiencePreview ?? (selectedTags.length === 0 && !selectedSegment ? totalAudience : null);

  const inputStyle = {
    background: "rgba(255,255,255,0.04)",
    border: "0.5px solid rgba(229,229,229,0.13)",
    color: "rgba(229,229,229,0.8)",
    outline: "none",
  };

  return (
    <div
      className="glass-card rounded-xl p-5 space-y-5"
    >
      {success ? (
        <div
          className="rounded-xl p-4 text-center"
          style={{
            background: "rgba(34,197,94,0.07)",
            border: "0.5px solid rgba(34,197,94,0.2)",
          }}
        >
          <p className="text-sm font-medium text-emerald-300/80">{success}</p>
          <button
            onClick={() => setSuccess(null)}
            className="mt-2 text-xs text-emerald-400/60 underline underline-offset-2 hover:text-emerald-400/90"
          >
            Nouvelle campagne
          </button>
        </div>
      ) : (
        <div className={cn("space-y-5", showPhonePreview && "grid lg:grid-cols-2 lg:gap-8 lg:space-y-0")}>
          {/* Form fields */}
          <div className="space-y-5">
            {/* Titre */}
            <div>
              <label className="block text-[10px] font-medium uppercase tracking-widest text-white/35 mb-1.5">
                Titre / Objet
              </label>
              <input
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                placeholder="Soldes privées — -20% ce week-end"
                className="w-full rounded-lg px-3 py-2.5 text-sm placeholder:text-white/20 focus:ring-1"
                style={inputStyle}
              />
            </div>

            {/* Message */}
            <div>
              <label className="block text-[10px] font-medium uppercase tracking-widest text-white/35 mb-1.5">
                Message
              </label>
              <textarea
                value={message}
                onChange={(e) => setMessage(e.target.value)}
                placeholder="Bonsoir ! À l'occasion de nos soldes privées, profitez de -20% sur toute la collection ce week-end."
                rows={4}
                className="w-full rounded-lg px-3 py-2.5 text-sm placeholder:text-white/20 resize-none"
                style={inputStyle}
              />
              <p className="mt-1 text-right text-[10px] text-white/20">
                {message.length} car.
              </p>
            </div>

            {/* Canal */}
            <div>
              <p className="mb-2 text-[10px] font-medium uppercase tracking-widest text-white/35">
                Canal
              </p>
              <div className="flex gap-2">
                {(["email", "push", "both"] as Channel[]).map((c) => (
                  <button
                    key={c}
                    onClick={() => setChannel(c)}
                    className="rounded px-3 py-1.5 text-xs transition-all"
                    style={
                      channel === c
                        ? {
                            background: "rgba(229,229,229,0.1)",
                            border: "0.5px solid rgba(229,229,229,0.25)",
                            color: "rgba(229,229,229,0.85)",
                          }
                        : {
                            background: "rgba(255,255,255,0.03)",
                            border: "0.5px solid rgba(229,229,229,0.1)",
                            color: "rgba(229,229,229,0.35)",
                          }
                    }
                  >
                    {c === "email" ? "Email" : c === "push" ? "Notification" : "Les deux"}
                  </button>
                ))}
              </div>
            </div>

            {/* Segments */}
            {segments.length > 0 && (
              <div>
                <p className="mb-2 text-[10px] font-medium uppercase tracking-widest text-white/35">
                  Segments Or
                </p>
                <div className="flex flex-wrap gap-2">
                  {segments.map((seg) => (
                    <button
                      key={seg.id}
                      onClick={() => selectSegment(seg)}
                      className="flex items-center gap-1.5 rounded px-2.5 py-1.5 text-xs transition-all"
                      style={
                        selectedSegment?.id === seg.id
                          ? {
                              background: "rgba(229,179,0,0.1)",
                              border: "0.5px solid rgba(229,179,0,0.3)",
                              color: "rgba(229,179,0,0.8)",
                            }
                          : {
                              background: "rgba(229,179,0,0.04)",
                              border: "0.5px solid rgba(229,179,0,0.12)",
                              color: "rgba(229,179,0,0.5)",
                            }
                      }
                    >
                      <span>{seg.label}</span>
                      <span className="ml-1 opacity-60">({seg.count})</span>
                    </button>
                  ))}
                </div>
              </div>
            )}

            {/* Ciblage par tags */}
            {availableTags.length > 0 && (
              <div>
                <div className="flex items-center gap-2 mb-2">
                  <Tag className="h-3.5 w-3.5 text-white/25" />
                  <p className="text-[10px] font-medium uppercase tracking-widest text-white/35">
                    Ciblage par catégorie
                  </p>
                </div>
                <div className="flex flex-wrap gap-1.5">
                  {availableTags.map((tag) => (
                    <button
                      key={tag}
                      onClick={() => toggleTag(tag)}
                      className="rounded px-2.5 py-1 text-xs transition-all"
                      style={
                        selectedTags.includes(tag)
                          ? {
                              background: "rgba(229,229,229,0.1)",
                              border: "0.5px solid rgba(229,229,229,0.25)",
                              color: "rgba(229,229,229,0.8)",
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

                {selectedTags.length > 0 && (
                  <div className="mt-3 flex items-center gap-3">
                    <button
                      onClick={handlePreview}
                      disabled={loadingPreview}
                      className="text-xs text-white/35 underline underline-offset-2 hover:text-white/60 disabled:opacity-50"
                    >
                      {loadingPreview ? "Calcul…" : "Estimer l'audience"}
                    </button>
                  </div>
                )}
              </div>
            )}

            {/* Audience estimate */}
            {estimatedAudience !== null && (
              <div className="flex items-center gap-2">
                <Users className="h-3.5 w-3.5 text-white/25" />
                <span className="text-xs text-white/40">
                  {estimatedAudience} cliente{estimatedAudience !== 1 ? "s" : ""} concernée
                  {estimatedAudience !== 1 ? "s" : ""}
                </span>
              </div>
            )}

            {/* Error */}
            {error && (
              <div
                className="flex items-center gap-2 rounded-lg p-3"
                style={{
                  background: "rgba(239,68,68,0.07)",
                  border: "0.5px solid rgba(239,68,68,0.2)",
                }}
              >
                <AlertCircle className="h-4 w-4 shrink-0 text-red-400" />
                <p className="text-sm text-red-400/80">{error}</p>
              </div>
            )}

            {/* Send */}
            <button
              onClick={handleSend}
              disabled={isPending}
              className="w-full flex items-center justify-center gap-2 rounded-lg py-3 text-sm font-medium transition-all disabled:opacity-50"
              style={{
                background: "rgba(229,229,229,0.08)",
                border: "0.5px solid rgba(229,229,229,0.18)",
                color: "rgba(229,229,229,0.7)",
              }}
            >
              {isPending ? (
                <span className="h-4 w-4 animate-spin rounded-full border-2 border-current border-t-transparent" />
              ) : (
                <Send className="h-4 w-4" />
              )}
              Envoyer la campagne
            </button>
          </div>

          {/* iPhone preview */}
          {showPhonePreview && (
            <div className="space-y-3">
              <div className="flex items-center gap-2">
                <Smartphone className="h-3.5 w-3.5 text-white/25" />
                <p className="text-[10px] font-medium uppercase tracking-widest text-white/30">
                  Aperçu notification
                </p>
              </div>
              <IphonePreview title={title} message={message} />
            </div>
          )}
        </div>
      )}
    </div>
  );
}
