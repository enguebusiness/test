"use client";

import { useState, useEffect, useTransition } from "react";
import { Plus, Dices, Send, FileText, Trash2, ChevronRight, Target } from "lucide-react";
import { WheelForm } from "./WheelForm";

interface Campaign {
  id: string;
  title: string;
  prizes: Array<{ label: string; color: string }>;
  status: "draft" | "sent" | "closed";
  sent_count: number;
  winsCount: number;
  created_at: string;
}

const STATUS_LABELS: Record<string, { label: string; bg: string; color: string }> = {
  draft:  { label: "Brouillon", bg: "#F2F2F7",  color: "#8E8E93"  },
  sent:   { label: "Envoyée",   bg: "#E8FAF0",  color: "#15803D"  },
  closed: { label: "Terminée",  bg: "#F2F2F7",  color: "#AEAEB2"  },
};

export default function WheelPage() {
  const [campaigns, setCampaigns] = useState<Campaign[]>([]);
  const [loading, setLoading] = useState(true);
  const [view, setView] = useState<"list" | "form">("list");
  const [editingId, setEditingId] = useState<string | null>(null);
  const [, startTransition] = useTransition();

  const fetchCampaigns = () => {
    setLoading(true);
    fetch("/api/wheel/campaigns")
      .then((r) => r.json())
      .then((data) => { setCampaigns(data); setLoading(false); })
      .catch(() => setLoading(false));
  };

  useEffect(() => { fetchCampaigns(); }, []);

  const handleDelete = (id: string) => {
    if (!confirm("Supprimer ce brouillon ?")) return;
    startTransition(async () => {
      await fetch(`/api/wheel/campaigns/${id}`, { method: "DELETE" });
      fetchCampaigns();
    });
  };

  if (view === "form") {
    return (
      <div className="space-y-6">
        <WheelForm
          campaignId={editingId ?? undefined}
          onSaved={() => { fetchCampaigns(); }}
          onCancel={() => { setView("list"); setEditingId(null); }}
        />
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex items-start justify-between">
        <div>
          <h1 className="text-2xl font-black" style={{ color: "#1C1C1E", letterSpacing: "-0.03em" }}>
            Roue de la Fortune
          </h1>
          <p className="mt-0.5 text-sm" style={{ color: "#8E8E93" }}>
            Créez des campagnes ludiques pour fidéliser vos client(e)s
          </p>
        </div>
        <button
          onClick={() => { setEditingId(null); setView("form"); }}
          className="flex items-center gap-2 rounded-2xl px-4 py-2.5 text-sm font-bold text-white"
          style={{ background: "linear-gradient(135deg, #5865F2, #7C84F5)" }}
        >
          <Plus className="h-4 w-4" />
          Nouvelle roue
        </button>
      </div>

      {/* Empty state */}
      {!loading && campaigns.length === 0 && (
        <div className="flex flex-col items-center justify-center rounded-3xl py-16 text-center"
          style={{ background: "#F8F9FA", border: "1px solid #E5E5EA" }}>
          <div className="mb-4 flex h-16 w-16 items-center justify-center rounded-2xl"
            style={{ background: "#EEF0FF" }}>
            <Dices className="h-8 w-8" style={{ color: "#5865F2" }} />
          </div>
          <p className="text-base font-bold" style={{ color: "#1C1C1E" }}>Aucune campagne</p>
          <p className="mt-1 text-sm" style={{ color: "#8E8E93" }}>
            Créez votre première roue de la fortune
          </p>
          <button
            onClick={() => { setEditingId(null); setView("form"); }}
            className="mt-6 rounded-2xl px-6 py-2.5 text-sm font-bold text-white"
            style={{ background: "linear-gradient(135deg, #5865F2, #7C84F5)" }}
          >
            Créer une roue
          </button>
        </div>
      )}

      {/* Loading skeleton */}
      {loading && (
        <div className="space-y-3 animate-pulse">
          {[0, 1, 2].map((i) => (
            <div key={i} className="h-20 rounded-2xl" style={{ background: "#F2F2F7" }} />
          ))}
        </div>
      )}

      {/* Campaign list */}
      {!loading && campaigns.length > 0 && (
        <div className="space-y-3">
          {campaigns.map((c) => {
            const status = STATUS_LABELS[c.status] ?? STATUS_LABELS.draft;
            const date = new Date(c.created_at).toLocaleDateString("fr-FR", {
              day: "numeric", month: "short", year: "numeric",
            });
            return (
              <div
                key={c.id}
                className="rounded-2xl p-4"
                style={{ background: "#FFFFFF", border: "1px solid #E5E5EA" }}
              >
                <div className="flex items-start gap-3">
                  {/* Icon */}
                  <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl"
                    style={{ background: "#EEF0FF" }}>
                    <Dices className="h-5 w-5" style={{ color: "#5865F2" }} />
                  </div>

                  {/* Info */}
                  <div className="flex-1 min-w-0">
                    <div className="flex items-center gap-2 flex-wrap">
                      <span className="font-bold text-sm truncate" style={{ color: "#1C1C1E" }}>{c.title}</span>
                      <span className="shrink-0 rounded-full px-2 py-0.5 text-[10px] font-bold"
                        style={{ background: status.bg, color: status.color }}>
                        {status.label}
                      </span>
                    </div>
                    <div className="mt-1 flex items-center gap-3 text-xs" style={{ color: "#8E8E93" }}>
                      <span className="flex items-center gap-1">
                        <FileText className="h-3 w-3" />
                        {c.prizes.length} lot{c.prizes.length > 1 ? "s" : ""}
                      </span>
                      {c.status === "sent" && (
                        <>
                          <span className="flex items-center gap-1">
                            <Send className="h-3 w-3" />
                            {c.sent_count} envois
                          </span>
                          <span className="flex items-center gap-1"><Target className="h-3 w-3" /> {c.winsCount} tours joués</span>
                        </>
                      )}
                      <span>{date}</span>
                    </div>
                    {/* Color chips */}
                    <div className="mt-2 flex gap-1.5">
                      {c.prizes.slice(0, 6).map((p, i) => (
                        <div key={i} className="h-2 w-2 rounded-full"
                          style={{ background: p.color || "#E5E5EA" }} />
                      ))}
                      {c.prizes.length > 6 && (
                        <span className="text-[10px]" style={{ color: "#AEAEB2" }}>+{c.prizes.length - 6}</span>
                      )}
                    </div>
                  </div>

                  {/* Actions */}
                  <div className="flex items-center gap-1 shrink-0">
                    {c.status === "draft" && (
                      <>
                        <button
                          onClick={() => { setEditingId(c.id); setView("form"); }}
                          className="flex h-8 w-8 items-center justify-center rounded-lg transition-colors hover:bg-[#F2F2F7]"
                          title="Modifier"
                        >
                          <ChevronRight className="h-4 w-4" style={{ color: "#8E8E93" }} />
                        </button>
                        <button
                          onClick={() => handleDelete(c.id)}
                          className="flex h-8 w-8 items-center justify-center rounded-lg transition-colors hover:bg-[#FFE5E5]"
                          title="Supprimer"
                        >
                          <Trash2 className="h-3.5 w-3.5" style={{ color: "#FF3B30" }} />
                        </button>
                      </>
                    )}
                    {c.status === "sent" && (
                      <div className="text-right">
                        <span className="text-xs font-semibold tabular-nums"
                          style={{ color: "#15803D" }}>
                          {c.sent_count > 0
                            ? `${Math.round((c.winsCount / c.sent_count) * 100)}% ont joué`
                            : "—"}
                        </span>
                      </div>
                    )}
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
