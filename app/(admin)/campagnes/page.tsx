"use client";

import { useState, useEffect } from "react";
import { Plus, Settings } from "lucide-react";
import { QuickCampaign } from "./QuickCampaign";
import { TemplateEditor, type TemplateConfig } from "../modeles/TemplateEditor";
import { TEMPLATE_DEFINITIONS } from "../modeles/template-definitions";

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
  stats: { sent?: number } | null;
  created_at: string;
}

export default function CampagnesPage() {
  const [campaigns, setCampaigns] = useState<Campaign[]>([]);
  const [loading, setLoading] = useState(true);
  const [showQuick, setShowQuick] = useState(false);
  const [editingAuto, setEditingAuto] = useState<TemplateConfig | null>(null);
  const [visitTags, setVisitTags] = useState<string[]>([]);
  const [templates, setTemplates] = useState<TemplateConfig[]>(TEMPLATE_DEFINITIONS);

  const fetchCampaigns = () => {
    fetch("/api/admin/campaigns")
      .then(r => r.json())
      .then(data => { setCampaigns(Array.isArray(data) ? data : []); setLoading(false); })
      .catch(() => setLoading(false));
  };

  useEffect(() => {
    fetchCampaigns();
    // Load visit tags for category selector
    fetch("/api/admin/shop-settings")
      .then(r => r.json())
      .catch(() => null);
    // Load saved template configs
    const saved = localStorage.getItem("template-configs");
    if (saved) {
      try {
        const parsed = JSON.parse(saved) as Record<string, Partial<TemplateConfig>>;
        setTemplates(prev => prev.map(t => ({ ...t, ...parsed[t.id] })));
      } catch { /* */ }
    }
  }, []);

  // Get visit tags from shop settings
  useEffect(() => {
    fetch("/api/admin/shop-settings")
      .then(async r => {
        if (!r.ok) return;
        // The endpoint doesn't return tags directly — use a dedicated approach
      })
      .catch(() => null);
    // For now, use hardcoded common tags — will be replaced by shop.visit_tags
    setVisitTags(["Robe", "Haut", "Bas", "Accessoire", "Chaussures", "Veste / Manteau", "Lingerie"]);
  }, []);

  const handleSaveTemplate = async (updated: TemplateConfig) => {
    const saved = JSON.parse(localStorage.getItem("template-configs") ?? "{}");
    saved[updated.id] = {
      subject: updated.subject, message: updated.message,
      shortMessage: updated.shortMessage, offerValue: updated.offerValue,
      offerValidityDays: updated.offerValidityDays, delayHours: updated.delayHours,
      ctaLabel: updated.ctaLabel, active: updated.active,
    };
    localStorage.setItem("template-configs", JSON.stringify(saved));
    setTemplates(prev => prev.map(t => t.id === updated.id ? updated : t));
  };

  const ponctuelle = campaigns.filter(c => c.type !== "automatique");
  const autoTemplates = templates.filter(t => t.category === "email");

  return (
    <div className="max-w-2xl mx-auto py-8 px-6 space-y-8">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold" style={{ color: T.text }}>Campagnes</h1>
          <p className="mt-1 text-sm" style={{ color: T.textTer }}>
            Messages automatiques et ponctuels.
          </p>
        </div>
        <button
          onClick={() => setShowQuick(true)}
          className="flex items-center gap-2 rounded-full px-4 py-2.5 text-sm font-bold transition-all active:scale-95"
          style={{ background: T.accent, color: "#FFFFFF" }}
        >
          <Plus className="h-4 w-4" /> Nouveau message
        </button>
      </div>

      {loading && (
        <div className="flex h-40 items-center justify-center">
          <span className="h-8 w-8 animate-spin rounded-full border-2 border-t-transparent" style={{ borderColor: "#E5E5EA", borderTopColor: T.accent }} />
        </div>
      )}

      {/* Scénarios automatiques (les anciens "modèles") */}
      {!loading && (
        <div>
          <p className="text-xs font-semibold mb-3" style={{ color: T.textTer }}>Scénarios automatiques</p>
          <div className="space-y-2">
            {autoTemplates.map(t => (
              <button
                key={t.id}
                onClick={() => setEditingAuto(t)}
                className="w-full flex items-center justify-between rounded-2xl px-5 py-3.5 text-left transition-all hover:shadow-sm"
                style={{ background: "#FFFFFF", border: "1px solid #E5E5EA" }}
              >
                <div className="flex items-center gap-3 min-w-0">
                  <span className="text-lg">{t.icon}</span>
                  <div className="min-w-0">
                    <p className="text-sm font-semibold" style={{ color: T.text }}>{t.name}</p>
                    <p className="text-xs mt-0.5" style={{ color: T.textTer }}>{t.trigger}</p>
                  </div>
                </div>
                <div className="flex items-center gap-2">
                  <span
                    className="shrink-0 rounded-full px-2.5 py-1 text-[11px] font-semibold"
                    style={t.active
                      ? { background: "#E8F8EE", color: "#15803D" }
                      : { background: "#F2F2F7", color: "#8E8E93" }
                    }
                  >
                    {t.active ? "Actif" : "Inactif"}
                  </span>
                  <Settings className="h-3.5 w-3.5" style={{ color: "#C7C7CC" }} />
                </div>
              </button>
            ))}
          </div>
        </div>
      )}

      {/* Messages ponctuels (envoyés manuellement) */}
      {!loading && (
        <div>
          <p className="text-xs font-semibold mb-3" style={{ color: T.textTer }}>Messages ponctuels</p>
          {ponctuelle.length === 0 ? (
            <div className="rounded-2xl py-8 text-center" style={{ background: "#F8F9FA", border: "1px solid #E5E5EA" }}>
              <p className="text-sm" style={{ color: T.textTer }}>Aucun message envoyé pour le moment.</p>
              <p className="text-xs mt-1" style={{ color: "#AEAEB2" }}>
                Cliquez sur "Nouveau message" pour prévenir vos clientes d'une nouveauté.
              </p>
            </div>
          ) : (
            <div className="space-y-2">
              {ponctuelle.map(c => {
                const s = STATUS_STYLES[c.status] ?? STATUS_STYLES.draft;
                const icon = OBJECTIVE_ICONS[c.objective] ?? "📢";
                const sent = c.stats?.sent ?? 0;
                return (
                  <div
                    key={c.id}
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
              })}
            </div>
          )}
        </div>
      )}

      {/* Quick campaign modal (3 steps) */}
      {showQuick && (
        <QuickCampaign
          visitTags={visitTags}
          onClose={() => setShowQuick(false)}
          onCreated={fetchCampaigns}
        />
      )}

      {/* Auto scenario editor (from TemplateEditor) */}
      {editingAuto && (
        <TemplateEditor
          template={editingAuto}
          shopName="Ma Boutique"
          onClose={() => setEditingAuto(null)}
          onSave={handleSaveTemplate}
        />
      )}
    </div>
  );
}
