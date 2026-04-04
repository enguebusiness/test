"use client";

import { useState } from "react";
import { X, Check, Send, ChevronDown } from "lucide-react";

export interface TemplateConfig {
  id: string;
  name: string;
  icon: string;
  category: "email" | "wallet";
  trigger: string;
  description: string;
  // Editable fields
  subject: string;
  message: string;
  shortMessage: string;     // Wallet only
  offerValue: string;       // Ex: "-10%", "cadeau", "5 points bonus"
  offerValidityDays: string;
  delayHours: string;       // Délai avant envoi
  ctaLabel: string;
  active: boolean;
  // Specific fields per template
  fields: TemplateField[];
}

interface TemplateField {
  key: string;
  label: string;
  type: "text" | "number" | "textarea" | "select";
  placeholder?: string;
  options?: { value: string; label: string }[];
  hint?: string;
}

const VARIABLES = [
  { tag: "{firstName}", label: "Prénom" },
  { tag: "{petName}", label: "Nom de l'animal" },
  { tag: "{shopName}", label: "Nom boutique" },
  { tag: "{points}", label: "Solde points" },
  { tag: "{reward}", label: "Récompense" },
  { tag: "{daysSince}", label: "Jours depuis visite" },
];

const T = { text: "#1C1C1E", textTer: "#8E8E93", accent: "#5865F2" };

interface Props {
  template: TemplateConfig;
  shopName: string;
  onClose: () => void;
  onSave: (template: TemplateConfig) => Promise<void>;
}

export function TemplateEditor({ template: initial, shopName, onClose, onSave }: Props) {
  const [t, setT] = useState<TemplateConfig>(initial);
  const [saving, setSaving] = useState(false);
  const [saved, setSaved] = useState(false);
  const [showAdvanced, setShowAdvanced] = useState(false);
  const [testing, setTesting] = useState(false);
  const [tested, setTested] = useState(false);

  const update = (patch: Partial<TemplateConfig>) => {
    setT(prev => ({ ...prev, ...patch }));
    setSaved(false);
  };

  const handleSave = async () => {
    setSaving(true);
    await onSave(t);
    setSaving(false);
    setSaved(true);
    setTimeout(() => setSaved(false), 2000);
  };

  const handleTest = async () => {
    setTesting(true);
    await fetch("/api/admin/test-email", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ template: t.id }),
    });
    setTesting(false);
    setTested(true);
    setTimeout(() => setTested(false), 3000);
  };

  // Preview text with variables replaced
  const previewText = (text: string) =>
    text
      .replace(/\{firstName\}/g, "Marie")
      .replace(/\{petName\}/g, "Luna")
      .replace(/\{shopName\}/g, shopName)
      .replace(/\{points\}/g, "120")
      .replace(/\{reward\}/g, "Shampooing offert")
      .replace(/\{daysSince\}/g, "45");

  return (
    <div className="fixed inset-0 z-50 flex items-stretch justify-center">
      <div className="absolute inset-0 bg-black/40" onClick={onClose} />
      <div className="relative z-10 w-full max-w-4xl my-4 mx-4 rounded-3xl overflow-hidden flex flex-col" style={{ background: "#FFFFFF" }}>

        {/* Header */}
        <div className="flex items-center justify-between px-6 py-4 shrink-0" style={{ borderBottom: "1px solid #F2F2F7" }}>
          <div className="flex items-center gap-3">
            <span className="text-xl">{t.icon}</span>
            <div>
              <p className="text-sm font-bold" style={{ color: T.text }}>{t.name}</p>
              <p className="text-xs" style={{ color: T.textTer }}>{t.description}</p>
            </div>
          </div>
          <div className="flex items-center gap-2">
            <button
              onClick={() => update({ active: !t.active })}
              className="rounded-full px-3 py-1.5 text-[11px] font-semibold"
              style={t.active
                ? { background: "#E8F8EE", color: "#15803D" }
                : { background: "#F2F2F7", color: "#8E8E93" }
              }
            >
              {t.active ? "Actif" : "Inactif"}
            </button>
            <button onClick={onClose} className="flex h-8 w-8 items-center justify-center rounded-full" style={{ background: "#F2F2F7" }}>
              <X className="h-4 w-4" style={{ color: T.textTer }} />
            </button>
          </div>
        </div>

        {/* Body — 2 columns (settings+content | preview) */}
        <div className="flex-1 overflow-y-auto">
          <div className="grid lg:grid-cols-5 min-h-full">

            {/* Left: Réglages + Contenu (3/5) */}
            <div className="lg:col-span-3 p-6 space-y-5" style={{ borderRight: "1px solid #F2F2F7" }}>

              {/* Déclencheur */}
              <div className="rounded-2xl p-4" style={{ background: "#F8F9FA", border: "1px solid #E5E5EA" }}>
                <p className="text-xs font-semibold mb-1" style={{ color: T.textTer }}>Quand ça part</p>
                <p className="text-sm font-medium" style={{ color: T.text }}>{t.trigger}</p>
                {t.delayHours !== "" && (
                  <div className="mt-2 flex items-center gap-2">
                    <label className="text-xs" style={{ color: T.textTer }}>Délai :</label>
                    <input
                      type="number" value={t.delayHours} onChange={e => update({ delayHours: e.target.value })}
                      className="w-16 rounded-lg px-2 py-1 text-sm outline-none"
                      style={{ background: "#FFFFFF", border: "1px solid #E5E5EA", color: T.text }}
                      min="0"
                    />
                    <span className="text-xs" style={{ color: T.textTer }}>heures après le déclencheur</span>
                  </div>
                )}
              </div>

              {/* Objet email */}
              {t.category === "email" && (
                <div>
                  <label className="text-xs font-medium" style={{ color: T.textTer }}>Objet de l'email</label>
                  <input
                    type="text" value={t.subject} onChange={e => update({ subject: e.target.value })}
                    placeholder="Ex: Merci pour votre visite !"
                    className="w-full mt-1 rounded-xl px-4 py-2.5 text-sm outline-none"
                    style={{ background: "#F8F9FA", border: "1px solid #E5E5EA", color: T.text }}
                  />
                </div>
              )}

              {/* Corps du message */}
              <div>
                <label className="text-xs font-medium" style={{ color: T.textTer }}>
                  {t.category === "wallet" ? "Message court (Wallet)" : "Corps du message"}
                </label>
                <textarea
                  value={t.category === "wallet" ? t.shortMessage : t.message}
                  onChange={e => update(t.category === "wallet" ? { shortMessage: e.target.value } : { message: e.target.value })}
                  placeholder="Votre message personnalisé..."
                  rows={t.category === "wallet" ? 2 : 4}
                  className="w-full mt-1 rounded-xl px-4 py-2.5 text-sm resize-none outline-none"
                  style={{ background: "#F8F9FA", border: "1px solid #E5E5EA", color: T.text }}
                />
                {t.category === "wallet" && (
                  <p className="mt-1 text-[11px]" style={{ color: (t.shortMessage?.length ?? 0) > 80 ? "#FF3B30" : "#AEAEB2" }}>
                    {t.shortMessage?.length ?? 0}/80 caractères — Google Wallet limite l'affichage
                  </p>
                )}
              </div>

              {/* Variables disponibles */}
              <div>
                <p className="text-xs font-medium mb-2" style={{ color: T.textTer }}>Variables disponibles</p>
                <div className="flex flex-wrap gap-1.5">
                  {VARIABLES.map(v => (
                    <button
                      key={v.tag}
                      onClick={() => {
                        if (t.category === "wallet") {
                          update({ shortMessage: (t.shortMessage ?? "") + " " + v.tag });
                        } else {
                          update({ message: t.message + " " + v.tag });
                        }
                      }}
                      className="rounded-lg px-2 py-1 text-[11px] font-mono"
                      style={{ background: "#EEF0FF", color: T.accent }}
                    >
                      {v.tag} <span className="font-sans text-[10px]" style={{ color: T.textTer }}>({v.label})</span>
                    </button>
                  ))}
                </div>
              </div>

              {/* Offre */}
              {(t.offerValue !== undefined) && (
                <div className="flex gap-3">
                  <div className="flex-1">
                    <label className="text-xs font-medium" style={{ color: T.textTer }}>Offre / avantage</label>
                    <input
                      type="text" value={t.offerValue} onChange={e => update({ offerValue: e.target.value })}
                      placeholder="Ex: -10%, cadeau, 5 pts bonus"
                      className="w-full mt-1 rounded-xl px-4 py-2.5 text-sm outline-none"
                      style={{ background: "#F8F9FA", border: "1px solid #E5E5EA", color: T.text }}
                    />
                  </div>
                  <div className="w-32">
                    <label className="text-xs font-medium" style={{ color: T.textTer }}>Validité (jours)</label>
                    <input
                      type="number" value={t.offerValidityDays} onChange={e => update({ offerValidityDays: e.target.value })}
                      placeholder="30" min="0"
                      className="w-full mt-1 rounded-xl px-4 py-2.5 text-sm outline-none"
                      style={{ background: "#F8F9FA", border: "1px solid #E5E5EA", color: T.text }}
                    />
                  </div>
                </div>
              )}

              {/* CTA */}
              {t.category === "email" && (
                <div>
                  <label className="text-xs font-medium" style={{ color: T.textTer }}>Texte du bouton (CTA)</label>
                  <input
                    type="text" value={t.ctaLabel} onChange={e => update({ ctaLabel: e.target.value })}
                    placeholder="Ex: Voir mes avantages"
                    className="w-full mt-1 rounded-xl px-4 py-2.5 text-sm outline-none"
                    style={{ background: "#F8F9FA", border: "1px solid #E5E5EA", color: T.text }}
                  />
                </div>
              )}

              {/* Options avancées */}
              <button
                onClick={() => setShowAdvanced(!showAdvanced)}
                className="flex items-center gap-1.5 text-xs font-medium"
                style={{ color: T.textTer }}
              >
                <ChevronDown className="h-3 w-3 transition-transform" style={{ transform: showAdvanced ? "rotate(180deg)" : "none" }} />
                Options avancées
              </button>
              {showAdvanced && (
                <div className="space-y-3 rounded-2xl p-4" style={{ background: "#FAFAFA", border: "1px solid #E5E5EA" }}>
                  {t.fields.map(f => (
                    <div key={f.key}>
                      <label className="text-xs font-medium" style={{ color: T.textTer }}>{f.label}</label>
                      {f.type === "textarea" ? (
                        <textarea
                          value={(t as any)[f.key] ?? ""}
                          onChange={e => update({ [f.key]: e.target.value } as any)}
                          placeholder={f.placeholder} rows={2}
                          className="w-full mt-1 rounded-xl px-4 py-2.5 text-sm resize-none outline-none"
                          style={{ background: "#FFFFFF", border: "1px solid #E5E5EA", color: T.text }}
                        />
                      ) : f.type === "select" ? (
                        <select
                          value={(t as any)[f.key] ?? ""}
                          onChange={e => update({ [f.key]: e.target.value } as any)}
                          className="w-full mt-1 rounded-xl px-4 py-2.5 text-sm outline-none"
                          style={{ background: "#FFFFFF", border: "1px solid #E5E5EA", color: T.text }}
                        >
                          {f.options?.map(o => <option key={o.value} value={o.value}>{o.label}</option>)}
                        </select>
                      ) : (
                        <input
                          type={f.type} value={(t as any)[f.key] ?? ""}
                          onChange={e => update({ [f.key]: e.target.value } as any)}
                          placeholder={f.placeholder}
                          className="w-full mt-1 rounded-xl px-4 py-2.5 text-sm outline-none"
                          style={{ background: "#FFFFFF", border: "1px solid #E5E5EA", color: T.text }}
                        />
                      )}
                      {f.hint && <p className="mt-1 text-[10px]" style={{ color: "#AEAEB2" }}>{f.hint}</p>}
                    </div>
                  ))}
                </div>
              )}
            </div>

            {/* Right: Aperçu (2/5) */}
            <div className="lg:col-span-2 p-6 space-y-4" style={{ background: "#FAFAFA" }}>
              <p className="text-xs font-semibold" style={{ color: T.textTer }}>Aperçu</p>

              {t.category === "email" ? (
                <div className="rounded-2xl overflow-hidden" style={{ background: "#FFFFFF", border: "1px solid #E5E5EA" }}>
                  {/* Fake email header */}
                  <div className="px-4 py-3" style={{ background: T.accent }}>
                    <p className="text-[11px] font-semibold text-white truncate">
                      {previewText(t.subject || t.name)}
                    </p>
                  </div>
                  <div className="px-4 py-4 space-y-2">
                    <p className="text-sm font-semibold" style={{ color: T.text }}>Bonjour Marie !</p>
                    <p className="text-xs leading-relaxed" style={{ color: "#48484A" }}>
                      {previewText(t.message || "Votre message apparaîtra ici...")}
                    </p>
                    {t.offerValue && (
                      <div className="rounded-xl px-3 py-2 mt-2" style={{ background: "#F0FDF4", border: "1px solid #BBF7D0" }}>
                        <p className="text-xs font-semibold" style={{ color: "#15803D" }}>
                          🎁 {t.offerValue}
                          {t.offerValidityDays && ` · Valable ${t.offerValidityDays} jours`}
                        </p>
                      </div>
                    )}
                    {t.ctaLabel && (
                      <div className="mt-3 rounded-xl py-2.5 text-center text-xs font-semibold text-white" style={{ background: T.accent }}>
                        {t.ctaLabel}
                      </div>
                    )}
                  </div>
                </div>
              ) : (
                /* Wallet preview */
                <div className="space-y-3">
                  <div className="rounded-2xl overflow-hidden" style={{ background: "#FFFFFF", border: "1px solid #E5E5EA" }}>
                    <div className="px-4 py-2" style={{ background: "#1C1C1E" }}>
                      <p className="text-[10px] text-white/60">Apple Wallet</p>
                    </div>
                    <div className="px-4 py-3">
                      <p className="text-xs font-semibold" style={{ color: T.text }}>{shopName}</p>
                      <p className="text-[11px] mt-1" style={{ color: "#48484A" }}>
                        {previewText(t.shortMessage || "Message court...")}
                      </p>
                    </div>
                  </div>
                  <div className="rounded-2xl overflow-hidden" style={{ background: "#FFFFFF", border: "1px solid #E5E5EA" }}>
                    <div className="px-4 py-2" style={{ background: "#4285F4" }}>
                      <p className="text-[10px] text-white/80">Google Wallet</p>
                    </div>
                    <div className="px-4 py-3">
                      <p className="text-xs font-semibold" style={{ color: T.text }}>{shopName}</p>
                      <p className="text-[11px] mt-1" style={{ color: "#48484A" }}>
                        {previewText(t.shortMessage || "Message court...")}
                      </p>
                    </div>
                  </div>
                </div>
              )}
            </div>
          </div>
        </div>

        {/* Footer — Résumé + actions */}
        <div className="shrink-0 flex items-center justify-between px-6 py-4" style={{ borderTop: "1px solid #F2F2F7" }}>
          <div className="text-[11px] space-x-3" style={{ color: T.textTer }}>
            <span>{t.category === "email" ? "📧 Email" : "💳 Wallet"}</span>
            <span>· {t.trigger}</span>
            <span>· {t.active ? "Actif" : "Inactif"}</span>
          </div>
          <div className="flex items-center gap-2">
            <button
              onClick={handleTest}
              disabled={testing}
              className="flex items-center gap-1.5 rounded-xl px-3 py-2 text-[12px] font-semibold disabled:opacity-50"
              style={{ background: "#F2F2F7", color: tested ? "#15803D" : T.accent }}
            >
              {testing ? "…" : tested ? <><Check className="h-3 w-3" /> Envoyé</> : <><Send className="h-3 w-3" /> Tester</>}
            </button>
            <button
              onClick={handleSave}
              disabled={saving}
              className="flex items-center gap-1.5 rounded-xl px-4 py-2 text-[12px] font-bold text-white disabled:opacity-50"
              style={{ background: saved ? "#34C759" : T.accent }}
            >
              {saving ? "…" : saved ? <><Check className="h-3 w-3" /> Enregistré</> : "Enregistrer"}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
