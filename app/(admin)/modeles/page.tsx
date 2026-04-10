"use client";

import { useState, useEffect } from "react";
import { TemplateEditor, type TemplateConfig, type LoyaltyTier } from "./TemplateEditor";
import { TEMPLATE_DEFINITIONS } from "./template-definitions";
import { TemplateLibrary } from "./TemplateLibrary";
import { UI_FEATURES } from "@/lib/ui-flags";

const T = { text: "#1C1C1E", textTer: "#8E8E93" };

type Tab = "automations" | "library";

// Mapping template id → mots-clés correspondant au nom ou objectif en DB
const TEMPLATE_SEND_KEYS: Record<string, string[]> = {
  "welcome":        ["bienvenue", "welcome"],
  "birthday":       ["anniversaire", "birthday"],
  "reengagement":   ["réactivation", "reengagement", "relance"],
  "reward-unlocked":["récompense", "reward", "palier"],
};

function currentMonthSends(campaigns: { name: string; objective: string; type: string; stats: { sent?: number } | null; sent_at: string | null }[], templateId: string): number {
  const keys = TEMPLATE_SEND_KEYS[templateId];
  if (!keys) return 0;
  const now = new Date();
  return campaigns
    .filter(c => {
      if (c.type !== "automatique") return false;
      const d = c.sent_at ? new Date(c.sent_at) : null;
      if (!d || d.getFullYear() !== now.getFullYear() || d.getMonth() !== now.getMonth()) return false;
      const nameLC = (c.name + c.objective).toLowerCase();
      return keys.some(k => nameLC.includes(k));
    })
    .reduce((s, c) => s + (c.stats?.sent ?? 1), 0);
}

export default function ModelesPage() {
  const [tab, setTab] = useState<Tab>("library");
  const [templates, setTemplates] = useState<TemplateConfig[]>(TEMPLATE_DEFINITIONS);
  const [editing, setEditing] = useState<TemplateConfig | null>(null);
  const [shopName, setShopName] = useState("");
  const [shopTiers, setShopTiers] = useState<LoyaltyTier[]>([]);
  const [autoCampaigns, setAutoCampaigns] = useState<{ name: string; objective: string; type: string; stats: { sent?: number } | null; sent_at: string | null }[]>([]);

  useEffect(() => {
    // Load shop name + template configs from Supabase (source de vérité serveur)
    fetch("/api/admin/template-configs")
      .then(r => r.ok ? r.json() : null)
      .then(data => {
        if (data?.shopName) setShopName(data.shopName);
        if (data?.templateConfigs && typeof data.templateConfigs === "object") {
          const serverConfigs = data.templateConfigs as Record<string, Partial<TemplateConfig>>;
          setTemplates(prev => prev.map(t => {
            const cfg = serverConfigs[t.id];
            if (!cfg) return t;
            const merged = { ...t, ...cfg };
            // Backward compat: infer emailMode from blocks presence if not explicitly saved
            if (!merged.emailMode && Array.isArray((cfg as any).blocks) && (cfg as any).blocks.length > 0) {
              merged.emailMode = "blocks";
            }
            return merged;
          }));
        }
      })
      .catch(() => null);
    // Load loyalty tiers
    fetch("/api/admin/loyalty/rewards")
      .then(r => r.ok ? r.json() : null)
      .then(data => { if (data?.rewards) setShopTiers(data.rewards); })
      .catch(() => null);
    // Load automatic campaign send counts
    fetch("/api/admin/campaigns")
      .then(r => r.ok ? r.json() : null)
      .then(data => { if (Array.isArray(data)) setAutoCampaigns(data); })
      .catch(() => null);
  }, []);

  const handleSave = async (updated: TemplateConfig) => {
    // Update state immediately
    setTemplates(prev => prev.map(t => t.id === updated.id ? updated : t));

    // Build full config object (includes emailMode + blocks)
    const configToSave = {
      subject: updated.subject,
      message: updated.message,
      shortMessage: updated.shortMessage,
      offerValue: updated.offerValue,
      offerValidityDays: updated.offerValidityDays,
      delayHours: updated.delayHours,
      ctaLabel: updated.ctaLabel,
      ctaUrl: updated.ctaUrl,
      active: updated.active,
      primaryColor: updated.primaryColor,
      logoUrl: updated.logoUrl,
      bannerUrl: updated.bannerUrl,
      headerEnabled: updated.headerEnabled,
      headerTitle: updated.headerTitle,
      bodyEnabled: updated.bodyEnabled,
      ctaEnabled: updated.ctaEnabled,
      tiersEnabled: updated.tiersEnabled,
      emailMode: updated.emailMode,
      blocks: updated.blocks,
    };

    // Save to server (template_configs JSONB on shops)
    await fetch("/api/admin/template-configs", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ templateId: updated.id, config: configToSave }),
    });

    // Also persist automation-specific fields
    if (["welcome", "birthday", "reengagement", "reward-unlocked"].includes(updated.id)) {
      await fetch("/api/admin/shop-settings", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(mapToAutomationConfig(updated)),
      });
    }
  };

  const emailTemplates = templates.filter(t => t.category === "email");
  const walletTemplates = templates.filter(t => t.category === "wallet");

  return (
    <div className="max-w-2xl mx-auto py-8 px-6 space-y-6">
      {/* Onglets */}
      <div className="flex gap-1 p-1 rounded-2xl" style={{ background: "#F2F2F7" }}>
        {([["library", "Bibliothèque"], ["automations", "Automations"]] as [Tab, string][]).map(([key, label]) => (
          <button
            key={key}
            onClick={() => setTab(key)}
            className="flex-1 rounded-xl py-2 text-sm font-semibold transition-all"
            style={tab === key
              ? { background: "#fff", color: "#1C1C1E", boxShadow: "0 1px 4px rgba(0,0,0,0.08)" }
              : { background: "transparent", color: "#8E8E93" }
            }
          >
            {label}
          </button>
        ))}
      </div>

      {tab === "library" && <TemplateLibrary />}

      {tab === "automations" && <div className="space-y-8">
      <div>
        <h1 className="text-2xl font-bold" style={{ color: T.text }}>Automations</h1>
        <p className="mt-1 text-sm" style={{ color: T.textTer }}>
          Templates de messages automatiques — cliquez pour personnaliser.
        </p>
      </div>

      {/* Email templates */}
      <div>
        <p className="text-xs font-semibold mb-3" style={{ color: T.textTer }}>Modèles email</p>
        <div className="space-y-2">
          {emailTemplates.map(t => {
            const sends = currentMonthSends(autoCampaigns, t.id);
            return (
              <button
                key={t.id}
                onClick={() => setEditing(t)}
                className="w-full flex items-center gap-4 rounded-2xl px-5 py-3.5 text-left transition-all hover:shadow-sm"
                style={{ background: "#FFFFFF", border: t.emailMode === "blocks" ? "1.5px solid #5865F2" : "1px solid #E5E5EA" }}
              >
                <span className="text-lg">{t.icon}</span>
                <div className="min-w-0 flex-1">
                  <p className="text-sm font-semibold" style={{ color: T.text }}>{t.name}</p>
                  <p className="text-xs mt-0.5" style={{ color: T.textTer }}>
                    {t.trigger}
                    {t.active && sends > 0 && (
                      <span style={{ color: "#5865F2" }}> · {sends} envoi{sends > 1 ? "s" : ""} ce mois</span>
                    )}
                  </p>
                </div>
                <div className="flex items-center gap-1.5 shrink-0">
                  {t.emailMode === "blocks" && (
                    <span className="rounded-full px-2.5 py-1 text-[11px] font-semibold" style={{ background: "#EEF0FF", color: "#5865F2" }}>
                      ✦ Blocs
                    </span>
                  )}
                  <span
                    className="rounded-full px-2.5 py-1 text-[11px] font-semibold"
                    style={t.active
                      ? { background: "#E8F8EE", color: "#15803D" }
                      : { background: "#F2F2F7", color: "#8E8E93" }
                    }
                  >
                    {t.active ? "Actif" : "Inactif"}
                  </span>
                </div>
              </button>
            );
          })}
        </div>
      </div>

      {/* Wallet templates — masqués si UI_FEATURES.wallet = false */}
      {UI_FEATURES.wallet && (
        <div>
          <p className="text-xs font-semibold mb-3" style={{ color: T.textTer }}>Notifications Wallet</p>
          <div className="space-y-2">
            {walletTemplates.map(t => (
              <button
                key={t.id}
                onClick={() => setEditing(t)}
                className="w-full flex items-center gap-4 rounded-2xl px-5 py-3.5 text-left transition-all hover:shadow-sm"
                style={{ background: "#FFFFFF", border: "1px solid #E5E5EA" }}
              >
                <span className="text-lg">{t.icon}</span>
                <div className="min-w-0 flex-1">
                  <p className="text-sm font-semibold" style={{ color: T.text }}>{t.name}</p>
                  <p className="text-xs mt-0.5" style={{ color: T.textTer }}>{t.trigger}</p>
                </div>
                <span
                  className="shrink-0 rounded-full px-2.5 py-1 text-[11px] font-semibold"
                  style={{ background: "#E8F8EE", color: "#15803D" }}
                >
                  Auto
                </span>
              </button>
            ))}
          </div>
        </div>
      )}

      {editing && (
        <TemplateEditor
          template={editing}
          shopName={shopName || "Ma Boutique"}
          shopTiers={shopTiers}
          onClose={() => setEditing(null)}
          onSave={handleSave}
        />
      )}
      </div>}
    </div>
  );
}

/** Map template config to automation_configs fields for server persistence */
function mapToAutomationConfig(t: TemplateConfig): Record<string, unknown> {
  const map: Record<string, Record<string, unknown>> = {
    "birthday": {
      petBirthdaySubject: t.subject || null,
      petBirthdayMessage: t.message || null,
    },
  };
  return map[t.id] ?? {};
}
