"use client";

import { useState, useEffect } from "react";
import { Plus } from "lucide-react";
import { CampaignWizard } from "./CampaignWizard";

const T = { text: "#1C1C1E", textTer: "#8E8E93", accent: "#5865F2" };

const STATUS_STYLES: Record<string, { label: string; bg: string; color: string }> = {
  active:    { label: "Active",     bg: "#E8F8EE", color: "#15803D" },
  draft:     { label: "Brouillon",  bg: "#F2F2F7", color: "#8E8E93" },
  scheduled: { label: "Programmée", bg: "#EEF0FF", color: "#5865F2" },
  paused:    { label: "En pause",   bg: "#FFF3E0", color: "#FF9500" },
  completed: { label: "Terminée",   bg: "#F2F2F7", color: "#8E8E93" },
};

const OBJECTIVE_ICONS: Record<string, string> = {
  reactiver: "📩", recompenser: "🎁", promouvoir: "📢", fideliser: "💎", anniversaire: "🎂",
};

interface Campaign {
  id: string;
  name: string;
  type: string;
  objective: string;
  status: string;
  segment_type: string | null;
  channels: string[];
  stats: { sent?: number; opened?: number; redeemed?: number } | null;
  created_at: string;
}

export default function CampagnesPage() {
  const [campaigns, setCampaigns] = useState<Campaign[]>([]);
  const [loading, setLoading] = useState(true);
  const [showWizard, setShowWizard] = useState(false);

  const fetchCampaigns = () => {
    fetch("/api/admin/campaigns")
      .then(r => r.json())
      .then(data => { setCampaigns(Array.isArray(data) ? data : []); setLoading(false); })
      .catch(() => setLoading(false));
  };

  useEffect(fetchCampaigns, []);

  const auto = campaigns.filter(c => c.type === "automatique");
  const ponctuelle = campaigns.filter(c => c.type !== "automatique");

  return (
    <div className="max-w-2xl mx-auto py-8 px-6 space-y-8">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold" style={{ color: T.text }}>Campagnes</h1>
          <p className="mt-1 text-sm" style={{ color: T.textTer }}>
            Ponctuelles et automatiques — tout au même endroit.
          </p>
        </div>
        <button
          onClick={() => setShowWizard(true)}
          className="flex items-center gap-2 rounded-full px-4 py-2.5 text-sm font-bold transition-all active:scale-95"
          style={{ background: T.accent, color: "#FFFFFF" }}
        >
          <Plus className="h-4 w-4" /> Nouvelle campagne
        </button>
      </div>

      {loading && (
        <div className="flex h-40 items-center justify-center">
          <span className="h-8 w-8 animate-spin rounded-full border-2 border-t-transparent" style={{ borderColor: "#E5E5EA", borderTopColor: T.accent }} />
        </div>
      )}

      {/* Automatiques */}
      {!loading && auto.length > 0 && (
        <div>
          <p className="text-xs font-semibold mb-3" style={{ color: T.textTer }}>Scénarios automatiques</p>
          <div className="space-y-2">
            {auto.map(c => (
              <CampaignCard key={c.id} campaign={c} />
            ))}
          </div>
        </div>
      )}

      {/* Ponctuelles */}
      {!loading && (
        <div>
          <p className="text-xs font-semibold mb-3" style={{ color: T.textTer }}>Campagnes ponctuelles</p>
          {ponctuelle.length === 0 ? (
            <div className="rounded-2xl py-10 text-center" style={{ background: "#F8F9FA", border: "1px solid #E5E5EA" }}>
              <p className="text-sm" style={{ color: T.textTer }}>Aucune campagne pour le moment.</p>
              <p className="text-xs mt-1" style={{ color: "#AEAEB2" }}>Cliquez sur "Nouvelle campagne" pour commencer.</p>
            </div>
          ) : (
            <div className="space-y-2">
              {ponctuelle.map(c => (
                <CampaignCard key={c.id} campaign={c} />
              ))}
            </div>
          )}
        </div>
      )}

      {showWizard && (
        <CampaignWizard onClose={() => setShowWizard(false)} onCreated={fetchCampaigns} />
      )}
    </div>
  );
}

function CampaignCard({ campaign: c }: { campaign: Campaign }) {
  const s = STATUS_STYLES[c.status] ?? STATUS_STYLES.draft;
  const icon = OBJECTIVE_ICONS[c.objective] ?? "📋";
  const sent = c.stats?.sent ?? 0;

  return (
    <div
      className="flex items-center justify-between rounded-2xl px-5 py-3.5"
      style={{ background: "#FFFFFF", border: "1px solid #E5E5EA" }}
    >
      <div className="flex items-center gap-3 min-w-0">
        <span className="text-lg">{icon}</span>
        <div className="min-w-0">
          <p className="text-sm font-semibold truncate" style={{ color: T.text }}>{c.name}</p>
          <p className="text-xs mt-0.5" style={{ color: T.textTer }}>
            {new Date(c.created_at).toLocaleDateString("fr-FR", { day: "numeric", month: "short" })}
            {sent > 0 && ` · ${sent} envoyé${sent > 1 ? "s" : ""}`}
          </p>
        </div>
      </div>
      <span
        className="shrink-0 rounded-full px-2.5 py-1 text-[11px] font-semibold"
        style={{ background: s.bg, color: s.color }}
      >
        {s.label}
      </span>
    </div>
  );
}
