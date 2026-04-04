"use client";

import { useState } from "react";
import {
  X, Check, Send, ChevronDown, ChevronRight,
  Plus, Trash2, Palette, AlignLeft, MousePointer, BarChart2,
  Layout,
} from "lucide-react";

// ─── Types ────────────────────────────────────────────────────────────────────

export interface Tier {
  id: string;
  points: number;
  reward: string;
}

interface TemplateField {
  key: string;
  label: string;
  type: "text" | "number" | "textarea" | "select";
  placeholder?: string;
  options?: { value: string; label: string }[];
  hint?: string;
}

export interface TemplateConfig {
  id: string;
  name: string;
  icon: string;
  category: "email" | "wallet";
  trigger: string;
  description: string;
  // Content
  subject: string;
  message: string;
  shortMessage: string;
  offerValue: string;
  offerValidityDays: string;
  delayHours: string;
  ctaLabel: string;
  active: boolean;
  fields: TemplateField[];
  // Theme (optional, defaults below)
  primaryColor?: string;
  logoUrl?: string;
  // Blocks
  headerEnabled?: boolean;
  headerTitle?: string;
  bodyEnabled?: boolean;
  ctaEnabled?: boolean;
  ctaUrl?: string;
  ctaBorderRadius?: string;
  // Loyalty tiers
  tiersEnabled?: boolean;
  tiers?: Tier[];
}

// ─── Constants ────────────────────────────────────────────────────────────────

const DEFAULTS = {
  primaryColor: "#5865F2",
  logoUrl: "",
  headerEnabled: true,
  headerTitle: "",
  bodyEnabled: true,
  ctaEnabled: true,
  ctaUrl: "",
  ctaBorderRadius: "8",
  tiersEnabled: false,
  tiers: [] as Tier[],
};

const VARIABLES = [
  { tag: "{firstName}", label: "Prénom" },
  { tag: "{petName}", label: "Animal" },
  { tag: "{shopName}", label: "Boutique" },
  { tag: "{points}", label: "Points" },
  { tag: "{reward}", label: "Récompense" },
  { tag: "{daysSince}", label: "Jours d'inactivité" },
];

const DEMO = {
  firstName: "Marie",
  petName: "Luna",
  shopName: "",   // filled from prop
  points: "120",
  reward: "Shampooing offert",
  daysSince: "45",
};

type PreviewTab = "email" | "apple" | "google";

// ─── Helpers ─────────────────────────────────────────────────────────────────

function injectVars(text: string, shopName: string): string {
  return text
    .replace(/\{firstName\}/g, DEMO.firstName)
    .replace(/\{petName\}/g, DEMO.petName)
    .replace(/\{shopName\}/g, shopName)
    .replace(/\{points\}/g, DEMO.points)
    .replace(/\{reward\}/g, DEMO.reward)
    .replace(/\{daysSince\}/g, DEMO.daysSince);
}

function unicodeBar(current: number, next: number, width = 7): string {
  if (next <= 0) return "■".repeat(width);
  const filled = Math.min(Math.round((current / next) * width), width);
  return "■".repeat(filled) + "□".repeat(width - filled);
}

function genId(): string {
  return typeof crypto !== "undefined" && crypto.randomUUID
    ? crypto.randomUUID()
    : `${Date.now()}-${Math.random()}`;
}

// ─── Sub-components ───────────────────────────────────────────────────────────

function SectionToggle({
  id, open, icon: Icon, label, onToggle,
}: {
  id: string; open: boolean; icon: React.ElementType; label: string; onToggle: () => void;
}) {
  return (
    <button
      onClick={onToggle}
      className="w-full flex items-center justify-between py-3 px-1 text-left"
      style={{ borderBottom: open ? "none" : "1px solid #F2F2F7" }}
      aria-expanded={open}
      aria-controls={`section-${id}`}
    >
      <div className="flex items-center gap-2.5">
        <div className="flex h-6 w-6 items-center justify-center rounded-md" style={{ background: "#EEF0FF" }}>
          <Icon className="h-3.5 w-3.5" style={{ color: "#5865F2" }} />
        </div>
        <span className="text-sm font-semibold" style={{ color: "#1C1C1E" }}>{label}</span>
      </div>
      {open
        ? <ChevronDown className="h-4 w-4" style={{ color: "#8E8E93" }} />
        : <ChevronRight className="h-4 w-4" style={{ color: "#8E8E93" }} />
      }
    </button>
  );
}

function Toggle({ value, onChange }: { value: boolean; onChange: (v: boolean) => void }) {
  return (
    <button
      role="switch"
      aria-checked={value}
      onClick={() => onChange(!value)}
      className="relative inline-flex h-5 w-9 items-center rounded-full transition-colors shrink-0"
      style={{ background: value ? "#34C759" : "#D1D1D6" }}
    >
      <span
        className="inline-block h-4 w-4 rounded-full bg-white shadow transition-transform"
        style={{ transform: value ? "translateX(18px)" : "translateX(2px)" }}
      />
    </button>
  );
}

// ─── Email Preview ─────────────────────────────────────────────────────────────

function EmailPreview({ t, shopName }: { t: TemplateConfig; shopName: string }) {
  const primary = t.primaryColor ?? DEFAULTS.primaryColor;
  const radius = `${t.ctaBorderRadius ?? DEFAULTS.ctaBorderRadius}px`;
  const currentPoints = 120;

  const sortedTiers = [...(t.tiers ?? [])].sort((a, b) => a.points - b.points);
  const unlockedTier = [...sortedTiers].reverse().find(tier => tier.points <= currentPoints);
  const nextTier = sortedTiers.find(tier => tier.points > currentPoints);
  const bar = nextTier ? unicodeBar(currentPoints, nextTier.points) : "■■■■■■■";
  const ptsToNext = nextTier ? nextTier.points - currentPoints : 0;

  const bodyText = injectVars(t.message || "Votre message apparaîtra ici...", shopName);
  const subjectText = injectVars(t.subject || t.name, shopName);

  return (
    <div className="rounded-2xl overflow-hidden text-left" style={{ background: "#FFFFFF", border: "1px solid #E5E5EA", fontSize: "13px" }}>

      {/* Fake inbox bar */}
      <div className="px-3 py-2 flex items-center gap-2" style={{ background: "#F8F9FA", borderBottom: "1px solid #E5E5EA" }}>
        <div className="h-2 w-2 rounded-full" style={{ background: "#FF5F57" }} />
        <div className="h-2 w-2 rounded-full" style={{ background: "#FFBD2E" }} />
        <div className="h-2 w-2 rounded-full" style={{ background: "#28C840" }} />
        <span className="ml-2 text-[10px] truncate flex-1" style={{ color: "#8E8E93" }}>
          {subjectText}
        </span>
      </div>

      {/* Header band */}
      {(t.headerEnabled ?? DEFAULTS.headerEnabled) && (
        <div className="px-4 py-5 flex flex-col items-center gap-2" style={{ background: primary }}>
          {t.logoUrl && (
            <img src={t.logoUrl} alt={shopName} className="h-8 object-contain" />
          )}
          <p className="text-sm font-bold text-center text-white">
            {injectVars(t.headerTitle || shopName, shopName)}
          </p>
        </div>
      )}

      {/* Body */}
      {(t.bodyEnabled ?? DEFAULTS.bodyEnabled) && (
        <div className="px-4 pt-4 space-y-2">
          <p className="text-sm font-bold" style={{ color: "#1C1C1E" }}>Bonjour {DEMO.firstName} !</p>
          <p className="text-xs leading-relaxed whitespace-pre-line" style={{ color: "#48484A" }}>{bodyText}</p>
        </div>
      )}

      {/* Offer badge */}
      {t.offerValue && (
        <div className="mx-4 mt-3 rounded-xl px-3 py-2.5" style={{ background: "#F0FDF4", border: "1px solid #BBF7D0" }}>
          <p className="text-xs font-semibold" style={{ color: "#15803D" }}>
            🎁 {t.offerValue}{t.offerValidityDays ? ` · Valable ${t.offerValidityDays} jours` : ""}
          </p>
        </div>
      )}

      {/* Unlocked reward badge */}
      {unlockedTier && (
        <div className="mx-4 mt-2 rounded-xl px-3 py-2.5" style={{ background: "#FFFBEB", border: "1px solid #FDE68A" }}>
          <p className="text-xs font-semibold" style={{ color: "#92400E" }}>
            ✅ {unlockedTier.reward} DISPONIBLE
          </p>
        </div>
      )}

      {/* CTA */}
      {(t.ctaEnabled ?? DEFAULTS.ctaEnabled) && t.ctaLabel && (
        <div className="px-4 pt-4">
          <div
            className="py-3 text-center text-xs font-bold text-white"
            style={{ background: primary, borderRadius: radius }}
          >
            {t.ctaLabel}
          </div>
        </div>
      )}

      {/* Tiers table */}
      {(t.tiersEnabled ?? false) && sortedTiers.length > 0 && (
        <div className="px-4 pt-4">
          <p className="text-[10px] font-bold uppercase tracking-wider mb-2" style={{ color: "#8E8E93" }}>
            Programme fidélité
          </p>
          <div className="space-y-1.5">
            {sortedTiers.map(tier => (
              <div key={tier.id} className="flex items-center justify-between">
                <span className="text-xs" style={{ color: tier.points <= currentPoints ? "#15803D" : "#1C1C1E" }}>
                  {tier.points <= currentPoints ? "✅ " : ""}{tier.reward}
                </span>
                <span className="text-[10px]" style={{ color: "#8E8E93" }}>{tier.points} pts</span>
              </div>
            ))}
          </div>
          {nextTier && (
            <p className="mt-2 text-[11px] font-mono" style={{ color: primary }}>
              {bar} <span className="font-sans text-[10px]" style={{ color: "#8E8E93" }}>
                {ptsToNext} pts avant «{nextTier.reward}»
              </span>
            </p>
          )}
        </div>
      )}

      {/* Footer */}
      <div className="px-4 py-4 mt-3 text-center" style={{ borderTop: "1px solid #F2F2F7" }}>
        <p className="text-[10px]" style={{ color: "#AEAEB2" }}>
          {shopName} · <span style={{ textDecoration: "underline" }}>Se désabonner</span>
        </p>
      </div>
    </div>
  );
}

// ─── Wallet Preview ─────────────────────────────────────────────────────────────

function WalletPreview({ t, shopName, brand }: { t: TemplateConfig; shopName: string; brand: "apple" | "google" }) {
  const primary = t.primaryColor ?? DEFAULTS.primaryColor;
  const currentPoints = 120;

  const sortedTiers = [...(t.tiers ?? [])].sort((a, b) => a.points - b.points);
  const unlockedTier = [...sortedTiers].reverse().find(tier => tier.points <= currentPoints);
  const nextTier = sortedTiers.find(tier => tier.points > currentPoints);
  const bar = nextTier ? unicodeBar(currentPoints, nextTier.points) : "■■■■■■■";
  const ptsToNext = nextTier ? nextTier.points - currentPoints : 0;

  const isApple = brand === "apple";
  const cardBg = isApple ? "#1C1C1E" : "#FFFFFF";
  const cardBorder = isApple ? "none" : `1px solid ${primary}`;
  const textColor = isApple ? "#FFFFFF" : "#1C1C1E";
  const subTextColor = isApple ? "rgba(255,255,255,0.55)" : "#8E8E93";
  const headerBg = isApple ? "rgba(255,255,255,0.08)" : primary;
  const headerText = "#FFFFFF";

  return (
    <div
      className="rounded-2xl overflow-hidden"
      style={{ background: cardBg, border: cardBorder, boxShadow: isApple ? "0 4px 20px rgba(0,0,0,0.3)" : "0 2px 8px rgba(0,0,0,0.1)" }}
    >
      {/* Card header */}
      <div className="flex items-center justify-between px-4 py-3" style={{ background: headerBg }}>
        {t.logoUrl
          ? <img src={t.logoUrl} alt={shopName} className="h-6 object-contain" />
          : <p className="text-xs font-bold" style={{ color: headerText }}>{shopName}</p>
        }
        <p className="text-[10px] font-medium" style={{ color: isApple ? "rgba(255,255,255,0.6)" : "rgba(255,255,255,0.85)" }}>
          {isApple ? "Apple Wallet" : "Google Wallet"}
        </p>
      </div>

      {/* Primary field: solde */}
      <div className="px-4 pt-4 pb-2">
        <p className="text-[10px] font-semibold uppercase tracking-widest" style={{ color: subTextColor }}>Solde de points</p>
        <p className="text-3xl font-bold mt-0.5" style={{ color: isApple ? "#FFFFFF" : primary }}>{currentPoints} pts</p>
      </div>

      {/* Secondary field: next tier + progress bar */}
      <div className="px-4 pb-3" style={{ borderBottom: `1px solid ${isApple ? "rgba(255,255,255,0.1)" : "#F2F2F7"}` }}>
        {nextTier ? (
          <>
            <p className="text-[10px] font-semibold uppercase tracking-widest mb-1" style={{ color: subTextColor }}>Prochain palier</p>
            <p className="text-xs font-medium mb-1" style={{ color: textColor }}>{nextTier.points} pts → {nextTier.reward}</p>
            <p className="text-sm font-mono" style={{ color: isApple ? "#A0A0B0" : primary }}>
              {bar} <span className="font-sans text-[10px]" style={{ color: subTextColor }}>{ptsToNext} pts restants</span>
            </p>
          </>
        ) : (
          <p className="text-[10px]" style={{ color: subTextColor }}>
            {sortedTiers.length === 0 ? "Programme fidélité" : "Palier max atteint 🎉"}
          </p>
        )}
      </div>

      {/* Auxiliary field: reward status */}
      <div className="px-4 py-3">
        {unlockedTier ? (
          <div className="rounded-xl px-3 py-2" style={{ background: isApple ? "rgba(52,199,89,0.15)" : "#F0FDF4" }}>
            <p className="text-xs font-bold" style={{ color: isApple ? "#34C759" : "#15803D" }}>
              ✅ {unlockedTier.reward} DISPONIBLE
            </p>
          </div>
        ) : (
          <p className="text-[10px]" style={{ color: subTextColor }}>
            {t.shortMessage
              ? injectVars(t.shortMessage, shopName)
              : `Présentez votre carte à ${shopName}`
            }
          </p>
        )}
      </div>
    </div>
  );
}

// ─── Main component ───────────────────────────────────────────────────────────

interface Props {
  template: TemplateConfig;
  shopName: string;
  onClose: () => void;
  onSave: (template: TemplateConfig) => Promise<void>;
}

export function TemplateEditor({ template: initial, shopName: shopNameProp, onClose, onSave }: Props) {
  const shopName = shopNameProp || "Ma Boutique";

  // Merge defaults into initial config
  const [t, setT] = useState<TemplateConfig>({ ...DEFAULTS, ...initial });
  const [previewTab, setPreviewTab] = useState<PreviewTab>("email");
  const [openSection, setOpenSection] = useState<string>("body");
  const [saving, setSaving] = useState(false);
  const [saved, setSaved] = useState(false);
  const [testing, setTesting] = useState(false);
  const [tested, setTested] = useState(false);
  const [showTestInput, setShowTestInput] = useState(false);
  const [testEmail, setTestEmail] = useState("");

  const update = (patch: Partial<TemplateConfig>) => {
    setT(prev => ({ ...prev, ...patch }));
    setSaved(false);
  };

  const toggleSection = (id: string) => setOpenSection(prev => (prev === id ? "" : id));

  // ── Tiers management ──
  const addTier = () =>
    update({ tiers: [...(t.tiers ?? []), { id: genId(), points: 0, reward: "" }] });

  const removeTier = (id: string) =>
    update({ tiers: (t.tiers ?? []).filter(tier => tier.id !== id) });

  const updateTier = (id: string, patch: Partial<Tier>) =>
    update({ tiers: (t.tiers ?? []).map(tier => tier.id === id ? { ...tier, ...patch } : tier) });

  // ── Save ──
  const handleSave = async () => {
    setSaving(true);
    await onSave(t);
    setSaving(false);
    setSaved(true);
    setTimeout(() => setSaved(false), 2500);
  };

  // ── Test ──
  const handleTest = async () => {
    if (!showTestInput) { setShowTestInput(true); return; }
    if (!testEmail.trim()) return;
    setTesting(true);
    await fetch("/api/admin/test-campaign-email", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ config: t, sendTo: testEmail.trim() }),
    });
    setTesting(false);
    setTested(true);
    setShowTestInput(false);
    setTimeout(() => setTested(false), 3000);
  };

  // ── Shared input style ──
  const inputCls = "w-full mt-1 rounded-xl px-3 py-2 text-sm outline-none focus:ring-2 focus:ring-[#5865F2]/30";
  const inputStyle = { background: "#F8F9FA", border: "1px solid #E5E5EA", color: "#1C1C1E" };

  return (
    <div className="fixed inset-0 z-50 flex flex-col" style={{ background: "rgba(0,0,0,0.5)" }}>
      <div className="flex flex-col flex-1 overflow-hidden m-3 rounded-3xl" style={{ background: "#FFFFFF" }}>

        {/* ── Top bar ── */}
        <div
          className="shrink-0 flex items-center justify-between px-5 py-3.5"
          style={{ borderBottom: "1px solid #F2F2F7" }}
        >
          <div className="flex items-center gap-3">
            <span className="text-xl">{t.icon}</span>
            <div>
              <p className="text-sm font-bold" style={{ color: "#1C1C1E" }}>{t.name}</p>
              <p className="text-xs" style={{ color: "#8E8E93" }}>{t.trigger}</p>
            </div>
          </div>
          <div className="flex items-center gap-2">
            <span className="text-xs mr-1" style={{ color: "#8E8E93" }}>
              {t.active ? "Actif" : "Inactif"}
            </span>
            <Toggle value={t.active} onChange={v => update({ active: v })} />
            <button
              onClick={onClose}
              className="ml-2 flex h-8 w-8 items-center justify-center rounded-full"
              style={{ background: "#F2F2F7" }}
            >
              <X className="h-4 w-4" style={{ color: "#8E8E93" }} />
            </button>
          </div>
        </div>

        {/* ── Body: 2 columns ── */}
        <div className="flex-1 overflow-hidden flex">

          {/* ── Left: Config panel ── */}
          <div
            className="w-80 xl:w-96 shrink-0 overflow-y-auto flex flex-col"
            style={{ borderRight: "1px solid #F2F2F7" }}
          >
            <div className="p-4 space-y-0.5">

              {/* ── Section: Thème ── */}
              <SectionToggle
                id="theme" open={openSection === "theme"}
                icon={Palette} label="Thème global"
                onToggle={() => toggleSection("theme")}
              />
              {openSection === "theme" && (
                <div id="section-theme" className="pb-4 pt-2 space-y-3" style={{ borderBottom: "1px solid #F2F2F7" }}>
                  <div>
                    <label className="text-xs font-medium" style={{ color: "#8E8E93" }}>Couleur primaire</label>
                    <div className="flex items-center gap-2 mt-1">
                      <input
                        type="color"
                        value={t.primaryColor ?? DEFAULTS.primaryColor}
                        onChange={e => update({ primaryColor: e.target.value })}
                        className="h-9 w-9 rounded-xl cursor-pointer border-0 p-0.5"
                        style={{ background: "none" }}
                      />
                      <input
                        type="text"
                        value={t.primaryColor ?? DEFAULTS.primaryColor}
                        onChange={e => update({ primaryColor: e.target.value })}
                        className={inputCls}
                        style={inputStyle}
                        placeholder="#5865F2"
                        maxLength={7}
                      />
                    </div>
                  </div>
                  <div>
                    <label className="text-xs font-medium" style={{ color: "#8E8E93" }}>URL du logo</label>
                    <input
                      type="url"
                      value={t.logoUrl ?? ""}
                      onChange={e => update({ logoUrl: e.target.value })}
                      className={inputCls}
                      style={inputStyle}
                      placeholder="https://..."
                    />
                    <p className="mt-1 text-[10px]" style={{ color: "#AEAEB2" }}>
                      PNG/SVG recommandé, fond transparent, max 120×40 px
                    </p>
                  </div>
                  {t.delayHours !== "" && (
                    <div>
                      <label className="text-xs font-medium" style={{ color: "#8E8E93" }}>Délai d'envoi</label>
                      <div className="flex items-center gap-2 mt-1">
                        <input
                          type="number" min="0"
                          value={t.delayHours}
                          onChange={e => update({ delayHours: e.target.value })}
                          className="w-20 rounded-xl px-3 py-2 text-sm outline-none"
                          style={inputStyle}
                        />
                        <span className="text-xs" style={{ color: "#8E8E93" }}>heures après le déclencheur</span>
                      </div>
                    </div>
                  )}
                </div>
              )}

              {/* ── Section: En-tête ── */}
              <SectionToggle
                id="header" open={openSection === "header"}
                icon={Layout} label="En-tête"
                onToggle={() => toggleSection("header")}
              />
              {openSection === "header" && (
                <div id="section-header" className="pb-4 pt-2 space-y-3" style={{ borderBottom: "1px solid #F2F2F7" }}>
                  <div className="flex items-center justify-between">
                    <span className="text-xs font-medium" style={{ color: "#8E8E93" }}>Afficher l'en-tête</span>
                    <Toggle
                      value={t.headerEnabled ?? DEFAULTS.headerEnabled}
                      onChange={v => update({ headerEnabled: v })}
                    />
                  </div>
                  {(t.headerEnabled ?? DEFAULTS.headerEnabled) && (
                    <div>
                      <label className="text-xs font-medium" style={{ color: "#8E8E93" }}>Titre (optionnel)</label>
                      <input
                        type="text"
                        value={t.headerTitle ?? ""}
                        onChange={e => update({ headerTitle: e.target.value })}
                        className={inputCls}
                        style={inputStyle}
                        placeholder={`Laisser vide pour afficher "${shopName}"`}
                      />
                    </div>
                  )}
                </div>
              )}

              {/* ── Section: Corps ── */}
              <SectionToggle
                id="body" open={openSection === "body"}
                icon={AlignLeft} label="Corps du message"
                onToggle={() => toggleSection("body")}
              />
              {openSection === "body" && (
                <div id="section-body" className="pb-4 pt-2 space-y-3" style={{ borderBottom: "1px solid #F2F2F7" }}>
                  <div className="flex items-center justify-between">
                    <span className="text-xs font-medium" style={{ color: "#8E8E93" }}>Afficher le corps</span>
                    <Toggle
                      value={t.bodyEnabled ?? DEFAULTS.bodyEnabled}
                      onChange={v => update({ bodyEnabled: v })}
                    />
                  </div>

                  {(t.bodyEnabled ?? DEFAULTS.bodyEnabled) && (
                    <>
                      {t.category === "email" && (
                        <div>
                          <label className="text-xs font-medium" style={{ color: "#8E8E93" }}>Objet de l'email</label>
                          <input
                            type="text"
                            value={t.subject}
                            onChange={e => update({ subject: e.target.value })}
                            className={inputCls}
                            style={inputStyle}
                            placeholder="Ex: Merci pour votre visite !"
                          />
                        </div>
                      )}

                      <div>
                        <label className="text-xs font-medium" style={{ color: "#8E8E93" }}>
                          {t.category === "wallet" ? "Message court (≤ 80 car.)" : "Message"}
                        </label>
                        <textarea
                          value={t.category === "wallet" ? t.shortMessage : t.message}
                          onChange={e => update(t.category === "wallet" ? { shortMessage: e.target.value } : { message: e.target.value })}
                          rows={t.category === "wallet" ? 2 : 5}
                          className={`${inputCls} resize-none`}
                          style={inputStyle}
                          placeholder="Votre message personnalisé..."
                        />
                        {t.category === "wallet" && (
                          <p className="mt-1 text-[10px]" style={{ color: (t.shortMessage?.length ?? 0) > 80 ? "#FF3B30" : "#AEAEB2" }}>
                            {t.shortMessage?.length ?? 0}/80
                          </p>
                        )}
                      </div>

                      {/* Variables */}
                      <div>
                        <p className="text-[10px] font-semibold mb-1.5" style={{ color: "#8E8E93" }}>Variables</p>
                        <div className="flex flex-wrap gap-1.5">
                          {VARIABLES.map(v => (
                            <button
                              key={v.tag}
                              onClick={() => {
                                if (t.category === "wallet") {
                                  update({ shortMessage: (t.shortMessage ?? "") + v.tag });
                                } else {
                                  update({ message: t.message + v.tag });
                                }
                              }}
                              className="rounded-lg px-2 py-1 text-[10px] font-mono"
                              style={{ background: "#EEF0FF", color: "#5865F2" }}
                            >
                              {v.tag}
                            </button>
                          ))}
                        </div>
                      </div>

                      {/* Offre */}
                      <div className="flex gap-2">
                        <div className="flex-1">
                          <label className="text-xs font-medium" style={{ color: "#8E8E93" }}>Offre / avantage</label>
                          <input
                            type="text"
                            value={t.offerValue}
                            onChange={e => update({ offerValue: e.target.value })}
                            className={inputCls}
                            style={inputStyle}
                            placeholder="-10%, cadeau, 5 pts"
                          />
                        </div>
                        <div className="w-24">
                          <label className="text-xs font-medium" style={{ color: "#8E8E93" }}>Validité (j)</label>
                          <input
                            type="number" min="0"
                            value={t.offerValidityDays}
                            onChange={e => update({ offerValidityDays: e.target.value })}
                            className={inputCls}
                            style={inputStyle}
                            placeholder="30"
                          />
                        </div>
                      </div>
                    </>
                  )}
                </div>
              )}

              {/* ── Section: CTA (email only) ── */}
              {t.category === "email" && (
                <>
                  <SectionToggle
                    id="cta" open={openSection === "cta"}
                    icon={MousePointer} label="Bouton d'action (CTA)"
                    onToggle={() => toggleSection("cta")}
                  />
                  {openSection === "cta" && (
                    <div id="section-cta" className="pb-4 pt-2 space-y-3" style={{ borderBottom: "1px solid #F2F2F7" }}>
                      <div className="flex items-center justify-between">
                        <span className="text-xs font-medium" style={{ color: "#8E8E93" }}>Afficher le bouton</span>
                        <Toggle
                          value={t.ctaEnabled ?? DEFAULTS.ctaEnabled}
                          onChange={v => update({ ctaEnabled: v })}
                        />
                      </div>
                      {(t.ctaEnabled ?? DEFAULTS.ctaEnabled) && (
                        <>
                          <div>
                            <label className="text-xs font-medium" style={{ color: "#8E8E93" }}>Texte du bouton</label>
                            <input
                              type="text"
                              value={t.ctaLabel}
                              onChange={e => update({ ctaLabel: e.target.value })}
                              className={inputCls}
                              style={inputStyle}
                              placeholder="Voir mes avantages"
                            />
                          </div>
                          <div>
                            <label className="text-xs font-medium" style={{ color: "#8E8E93" }}>Lien (URL)</label>
                            <input
                              type="url"
                              value={t.ctaUrl ?? ""}
                              onChange={e => update({ ctaUrl: e.target.value })}
                              className={inputCls}
                              style={inputStyle}
                              placeholder="https://..."
                            />
                          </div>
                          <div>
                            <label className="text-xs font-medium" style={{ color: "#8E8E93" }}>
                              Arrondi des coins : {t.ctaBorderRadius ?? DEFAULTS.ctaBorderRadius}px
                            </label>
                            <input
                              type="range" min="0" max="32" step="2"
                              value={t.ctaBorderRadius ?? DEFAULTS.ctaBorderRadius}
                              onChange={e => update({ ctaBorderRadius: e.target.value })}
                              className="w-full mt-1 accent-[#5865F2]"
                            />
                          </div>
                        </>
                      )}
                    </div>
                  )}
                </>
              )}

              {/* ── Section: Paliers ── */}
              <SectionToggle
                id="tiers" open={openSection === "tiers"}
                icon={BarChart2} label="Paliers de fidélité"
                onToggle={() => toggleSection("tiers")}
              />
              {openSection === "tiers" && (
                <div id="section-tiers" className="pb-4 pt-2 space-y-3" style={{ borderBottom: "1px solid #F2F2F7" }}>
                  <div className="flex items-center justify-between">
                    <span className="text-xs font-medium" style={{ color: "#8E8E93" }}>Afficher le tableau des paliers</span>
                    <Toggle
                      value={t.tiersEnabled ?? DEFAULTS.tiersEnabled}
                      onChange={v => update({ tiersEnabled: v })}
                    />
                  </div>
                  {(t.tiersEnabled ?? false) && (
                    <>
                      <div className="space-y-2">
                        {(t.tiers ?? []).map((tier, i) => (
                          <div key={tier.id} className="flex items-center gap-2">
                            <input
                              type="number" min="0"
                              value={tier.points}
                              onChange={e => updateTier(tier.id, { points: Number(e.target.value) })}
                              className="w-20 rounded-xl px-3 py-2 text-sm outline-none text-center"
                              style={inputStyle}
                              placeholder="pts"
                            />
                            <input
                              type="text"
                              value={tier.reward}
                              onChange={e => updateTier(tier.id, { reward: e.target.value })}
                              className="flex-1 rounded-xl px-3 py-2 text-sm outline-none"
                              style={inputStyle}
                              placeholder={`Ex: Café offert${i === 0 ? "" : i === 1 ? ", Rdv gratuit" : ""}`}
                            />
                            <button
                              onClick={() => removeTier(tier.id)}
                              className="flex h-8 w-8 items-center justify-center rounded-xl shrink-0"
                              style={{ background: "#FFF0F0" }}
                            >
                              <Trash2 className="h-3.5 w-3.5" style={{ color: "#FF3B30" }} />
                            </button>
                          </div>
                        ))}
                      </div>
                      <button
                        onClick={addTier}
                        className="flex w-full items-center justify-center gap-1.5 rounded-xl py-2 text-xs font-semibold"
                        style={{ background: "#EEF0FF", color: "#5865F2", border: "1px dashed #C7C7CC" }}
                      >
                        <Plus className="h-3.5 w-3.5" /> Ajouter un palier
                      </button>
                      <p className="text-[10px]" style={{ color: "#AEAEB2" }}>
                        La barre de progression Unicode et les badges seront calculés automatiquement.
                      </p>
                    </>
                  )}
                </div>
              )}

              {/* ── Options avancées (champs spécifiques) ── */}
              {t.fields.length > 0 && (
                <>
                  <SectionToggle
                    id="advanced" open={openSection === "advanced"}
                    icon={ChevronDown} label="Options avancées"
                    onToggle={() => toggleSection("advanced")}
                  />
                  {openSection === "advanced" && (
                    <div id="section-advanced" className="pb-4 pt-2 space-y-3" style={{ borderBottom: "1px solid #F2F2F7" }}>
                      {t.fields.map(f => (
                        <div key={f.key}>
                          <label className="text-xs font-medium" style={{ color: "#8E8E93" }}>{f.label}</label>
                          {f.type === "textarea" ? (
                            <textarea
                              value={(t as unknown as Record<string, unknown>)[f.key] as string ?? ""}
                              onChange={e => update({ [f.key]: e.target.value } as Partial<TemplateConfig>)}
                              placeholder={f.placeholder} rows={2}
                              className={`${inputCls} resize-none`}
                              style={inputStyle}
                            />
                          ) : f.type === "select" ? (
                            <select
                              value={(t as unknown as Record<string, unknown>)[f.key] as string ?? ""}
                              onChange={e => update({ [f.key]: e.target.value } as Partial<TemplateConfig>)}
                              className={inputCls}
                              style={inputStyle}
                            >
                              {f.options?.map(o => <option key={o.value} value={o.value}>{o.label}</option>)}
                            </select>
                          ) : (
                            <input
                              type={f.type}
                              value={(t as unknown as Record<string, unknown>)[f.key] as string ?? ""}
                              onChange={e => update({ [f.key]: e.target.value } as Partial<TemplateConfig>)}
                              placeholder={f.placeholder}
                              className={inputCls}
                              style={inputStyle}
                            />
                          )}
                          {f.hint && <p className="mt-1 text-[10px]" style={{ color: "#AEAEB2" }}>{f.hint}</p>}
                        </div>
                      ))}
                    </div>
                  )}
                </>
              )}
            </div>
          </div>

          {/* ── Right: Preview ── */}
          <div className="flex-1 overflow-y-auto flex flex-col" style={{ background: "#F5F5F7" }}>

            {/* Tab switcher */}
            <div className="sticky top-0 z-10 flex items-center justify-center gap-1 px-4 py-3" style={{ background: "#F5F5F7", borderBottom: "1px solid #E5E5EA" }}>
              {(["email", "apple", "google"] as PreviewTab[]).map(tab => {
                const labels: Record<PreviewTab, string> = { email: "📧 Email", apple: " Apple Wallet", google: " Google Wallet" };
                const active = previewTab === tab;
                return (
                  <button
                    key={tab}
                    onClick={() => setPreviewTab(tab)}
                    className="rounded-xl px-3 py-1.5 text-xs font-semibold transition-all"
                    style={active
                      ? { background: "#FFFFFF", color: "#1C1C1E", boxShadow: "0 1px 4px rgba(0,0,0,0.12)" }
                      : { background: "transparent", color: "#8E8E93" }
                    }
                  >
                    {labels[tab]}
                  </button>
                );
              })}
            </div>

            {/* Phone frame + preview */}
            <div className="flex-1 flex items-start justify-center py-6 px-4">
              <div className="w-full max-w-sm">
                {/* Phone frame top notch */}
                <div
                  className="mx-auto w-64 h-5 rounded-t-3xl"
                  style={{ background: previewTab === "apple" ? "#1C1C1E" : "#FFFFFF", border: "2px solid #D1D1D6", borderBottom: "none" }}
                />

                <div
                  className="rounded-b-3xl overflow-hidden"
                  style={{
                    border: "2px solid #D1D1D6",
                    borderTop: "none",
                    background: previewTab === "apple" ? "#000000" : "#F0F0F0",
                    padding: "0 0 16px",
                    minHeight: 480,
                  }}
                >
                  <div className="px-3 pt-2">
                    {previewTab === "email" && <EmailPreview t={t} shopName={shopName} />}
                    {previewTab === "apple" && <WalletPreview t={t} shopName={shopName} brand="apple" />}
                    {previewTab === "google" && <WalletPreview t={t} shopName={shopName} brand="google" />}
                  </div>

                  {/* Status bar simulation */}
                  <p className="mt-4 text-center text-[9px]" style={{ color: previewTab === "apple" ? "rgba(255,255,255,0.3)" : "#AEAEB2" }}>
                    Aperçu simulé · iPhone 15
                  </p>
                </div>

                {/* Home bar */}
                <div className="mx-auto mt-2 h-1 w-24 rounded-full" style={{ background: "#D1D1D6" }} />
              </div>
            </div>
          </div>
        </div>

        {/* ── Footer ── */}
        <div
          className="shrink-0 flex items-center justify-between gap-3 px-5 py-3.5"
          style={{ borderTop: "1px solid #F2F2F7", background: "#FAFAFA" }}
        >
          <div className="text-[11px] space-x-2" style={{ color: "#8E8E93" }}>
            <span>{t.category === "email" ? "📧 Email" : "💳 Wallet"}</span>
            <span>·</span>
            <span className="truncate max-w-40 inline-block align-bottom">{t.trigger}</span>
          </div>

          <div className="flex items-center gap-2">
            {/* Test panel */}
            {showTestInput && (
              <input
                type="email"
                value={testEmail}
                onChange={e => setTestEmail(e.target.value)}
                onKeyDown={e => e.key === "Enter" && handleTest()}
                autoFocus
                placeholder="email@test.com"
                className="rounded-xl px-3 py-2 text-xs outline-none w-44"
                style={{ background: "#F2F2F7", border: "1px solid #E5E5EA", color: "#1C1C1E" }}
              />
            )}
            <button
              onClick={showTestInput ? handleTest : () => setShowTestInput(true)}
              disabled={testing}
              className="flex items-center gap-1.5 rounded-xl px-3 py-2 text-[12px] font-semibold disabled:opacity-50 transition-all"
              style={{ background: "#F2F2F7", color: tested ? "#15803D" : "#5865F2" }}
            >
              {testing ? "…" : tested ? <><Check className="h-3.5 w-3.5" /> Envoyé</> : <><Send className="h-3.5 w-3.5" /> Tester</>}
            </button>
            {showTestInput && (
              <button
                onClick={() => setShowTestInput(false)}
                className="flex items-center justify-center h-8 w-8 rounded-xl"
                style={{ background: "#F2F2F7" }}
              >
                <X className="h-3.5 w-3.5" style={{ color: "#8E8E93" }} />
              </button>
            )}
            <button
              onClick={handleSave}
              disabled={saving}
              className="flex items-center gap-1.5 rounded-xl px-4 py-2 text-[12px] font-bold text-white disabled:opacity-50 transition-all"
              style={{ background: saved ? "#34C759" : "#5865F2" }}
            >
              {saving ? "…" : saved ? <><Check className="h-3.5 w-3.5" /> Enregistré</> : "Enregistrer"}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
