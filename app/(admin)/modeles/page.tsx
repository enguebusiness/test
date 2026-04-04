"use client";

import { useState, useEffect } from "react";
import { TemplateEditor, type TemplateConfig, type LoyaltyTier } from "./TemplateEditor";
import { TEMPLATE_DEFINITIONS } from "./template-definitions";

const T = { text: "#1C1C1E", textTer: "#8E8E93" };

export default function ModelesPage() {
  const [templates, setTemplates] = useState<TemplateConfig[]>(TEMPLATE_DEFINITIONS);
  const [editing, setEditing] = useState<TemplateConfig | null>(null);
  const [shopName, setShopName] = useState("");
  const [shopTiers, setShopTiers] = useState<LoyaltyTier[]>([]);

  useEffect(() => {
    // Load saved template configs from localStorage (persisted per device)
    const saved = localStorage.getItem("template-configs");
    if (saved) {
      try {
        const parsed = JSON.parse(saved) as Record<string, Partial<TemplateConfig>>;
        setTemplates(prev => prev.map(t => ({ ...t, ...parsed[t.id] })));
      } catch { /* ignore */ }
    }
    // Load shop name + template configs from Supabase
    fetch("/api/admin/template-configs")
      .then(r => r.ok ? r.json() : null)
      .then(data => { if (data?.shopName) setShopName(data.shopName); })
      .catch(() => null);
    // Load loyalty tiers
    fetch("/api/admin/loyalty/rewards")
      .then(r => r.ok ? r.json() : null)
      .then(data => { if (data?.rewards) setShopTiers(data.rewards); })
      .catch(() => null);
  }, []);

  const handleSave = async (updated: TemplateConfig) => {
    // Save to localStorage
    const saved = JSON.parse(localStorage.getItem("template-configs") ?? "{}");
    saved[updated.id] = {
      subject: updated.subject,
      message: updated.message,
      shortMessage: updated.shortMessage,
      offerValue: updated.offerValue,
      offerValidityDays: updated.offerValidityDays,
      delayHours: updated.delayHours,
      ctaLabel: updated.ctaLabel,
      active: updated.active,
    };
    localStorage.setItem("template-configs", JSON.stringify(saved));

    // Update state
    setTemplates(prev => prev.map(t => t.id === updated.id ? updated : t));

    // Also save to server (automation_configs) for the relevant templates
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
    <div className="max-w-2xl mx-auto py-8 px-6 space-y-8">
      <div>
        <h1 className="text-2xl font-bold" style={{ color: T.text }}>Modèles</h1>
        <p className="mt-1 text-sm" style={{ color: T.textTer }}>
          Templates de messages — cliquez pour personnaliser.
        </p>
      </div>

      {/* Email templates */}
      <div>
        <p className="text-xs font-semibold mb-3" style={{ color: T.textTer }}>Modèles email</p>
        <div className="space-y-2">
          {emailTemplates.map(t => (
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
                style={t.active
                  ? { background: "#E8F8EE", color: "#15803D" }
                  : { background: "#F2F2F7", color: "#8E8E93" }
                }
              >
                {t.active ? "Actif" : "Inactif"}
              </span>
            </button>
          ))}
        </div>
      </div>

      {/* Wallet templates */}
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

      {editing && (
        <TemplateEditor
          template={editing}
          shopName={shopName || "Ma Boutique"}
          shopTiers={shopTiers}
          onClose={() => setEditing(null)}
          onSave={handleSave}
        />
      )}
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
