"use client";

import { useState } from "react";
import { X, ChevronRight, ChevronLeft, Send, Check, Inbox, Gift, Megaphone, Gem, Cake, Users, UserPlus, Repeat2, Star, MoonStar, DollarSign } from "lucide-react";
import { UI_FEATURES } from "@/lib/ui-flags";

interface Props {
  onClose: () => void;
  onCreated: () => void;
}

const OBJECTIVES = [
  { id: "reactiver",    label: "Faire revenir",  Icon: Inbox,     desc: "Relancer les clients inactifs" },
  { id: "recompenser",  label: "Récompenser",    Icon: Gift,      desc: "Fidéliser les meilleurs clients" },
  { id: "promouvoir",   label: "Promouvoir",     Icon: Megaphone, desc: "Annoncer une nouveauté ou promo" },
  { id: "fideliser",    label: "Fidéliser",      Icon: Gem,       desc: "Encourager la récurrence" },
  { id: "anniversaire", label: "Anniversaire",   Icon: Cake,      desc: "Célébrer une date spéciale" },
];

const SEGMENTS = [
  { id: "tous",        label: "Tous les clients", Icon: Users },
  { id: "nouveau",     label: "Nouveaux clients", Icon: UserPlus },
  { id: "actif",       label: "Actifs réguliers", Icon: Repeat2 },
  { id: "vip",         label: "Grandes fidèles",   Icon: Star },
  { id: "a_relancer",  label: "À relancer",       Icon: Inbox },
  { id: "perdu",       label: "Perdus",           Icon: MoonStar },
  { id: "gros_panier", label: "Gros paniers",     Icon: DollarSign },
];

const CHANNELS = [
  { id: "email",         label: "Email",         desc: "Message détaillé" },
  ...(UI_FEATURES.wallet ? [
    { id: "apple_wallet",  label: "Apple Wallet",  desc: "Notification carte" },
    { id: "google_wallet", label: "Google Wallet", desc: "Mise à jour pass" },
  ] : []),
];

const TIMING_OPTIONS = [
  { id: "immediate",  label: "Envoyer maintenant" },
  { id: "scheduled",  label: "Programmer une date" },
  { id: "automatic",  label: "Automatique (déclencheur)" },
];

const TRIGGERS = [
  { id: "inactivity_days", label: "Jours sans achat",       placeholder: "45" },
  { id: "visit_milestone", label: "Palier de visites",       placeholder: "10" },
  { id: "birthday",        label: "Date d'anniversaire",     placeholder: "" },
];

const T = { text: "#1C1C1E", textTer: "#8E8E93", accent: "#5865F2" };
const STEPS = ["Objectif", "Audience", "Offre", "Canal", "Timing", "Résumé"];

export function CampaignWizard({ onClose, onCreated }: Props) {
  const [step, setStep] = useState(0);
  const [saving, setSaving] = useState(false);

  // Form state
  const [objective, setObjective] = useState("reactiver");
  const [segmentType, setSegmentType] = useState("a_relancer");
  const [offerTitle, setOfferTitle] = useState("");
  const [offerMessage, setOfferMessage] = useState("");
  const [offerCode, setOfferCode] = useState("");
  const [offerValidTo, setOfferValidTo] = useState("");
  const [channels, setChannels] = useState<string[]>(["email"]);
  const [timingType, setTimingType] = useState("immediate");
  const [scheduledAt, setScheduledAt] = useState("");
  const [trigger, setTrigger] = useState("inactivity_days");
  const [triggerValue, setTriggerValue] = useState("45");

  const toggleChannel = (ch: string) =>
    setChannels(prev => prev.includes(ch) ? prev.filter(c => c !== ch) : [...prev, ch]);

  const campaignName = offerTitle || `${OBJECTIVES.find(o => o.id === objective)?.label ?? "Campagne"} — ${SEGMENTS.find(s => s.id === segmentType)?.label ?? ""}`;

  const handleCreate = async () => {
    setSaving(true);
    const type = timingType === "automatic" ? "automatique" : "ponctuelle";
    const timing = timingType === "immediate"
      ? { immediate: true }
      : timingType === "scheduled"
      ? { scheduled_at: scheduledAt }
      : { trigger, trigger_value: parseInt(triggerValue) || 0 };

    const res = await fetch("/api/admin/campaigns", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        name: campaignName,
        type,
        objective,
        status: timingType === "immediate" ? "active" : "draft",
        segment_type: segmentType,
        offer: {
          title: offerTitle,
          message: offerMessage,
          code: offerCode || null,
          valid_to: offerValidTo || null,
        },
        channels,
        timing,
      }),
    });

    setSaving(false);
    if (res.ok) {
      onCreated();
      onClose();
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center">
      <div className="absolute inset-0 bg-black/40" onClick={onClose} />
      <div className="relative z-10 w-full max-w-lg rounded-3xl overflow-hidden" style={{ background: "#FFFFFF", maxHeight: "90vh" }}>

        {/* Header */}
        <div className="flex items-center justify-between px-6 py-4" style={{ borderBottom: "1px solid #F2F2F7" }}>
          <div>
            <p className="text-sm font-bold" style={{ color: T.text }}>Nouvelle campagne</p>
            <p className="text-xs mt-0.5" style={{ color: T.textTer }}>
              Étape {step + 1}/{STEPS.length} — {STEPS[step]}
            </p>
          </div>
          <button onClick={onClose} className="flex h-8 w-8 items-center justify-center rounded-full" style={{ background: "#F2F2F7" }}>
            <X className="h-4 w-4" style={{ color: T.textTer }} />
          </button>
        </div>

        {/* Progress + mini résumé */}
        <div className="px-6 pt-3 space-y-2">
          <div className="flex gap-1">
            {STEPS.map((_, i) => (
              <div key={i} className="flex-1 h-1 rounded-full" style={{ background: i <= step ? T.accent : "#E5E5EA" }} />
            ))}
          </div>
          {step > 0 && (
            <div className="flex flex-wrap gap-2 text-[11px]" style={{ color: T.textTer }}>
              <span>{OBJECTIVES.find(o => o.id === objective)?.label}</span>
              {step > 1 && <span>· {SEGMENTS.find(s => s.id === segmentType)?.label}</span>}
              {step > 2 && offerTitle && <span>· {offerTitle}</span>}
              {step > 3 && <span>· {channels.length} canal{channels.length > 1 ? "x" : ""}</span>}
            </div>
          )}
        </div>

        {/* Content */}
        <div className="overflow-y-auto p-6 space-y-4" style={{ maxHeight: "calc(90vh - 180px)" }}>

          {/* Step 0: Objectif */}
          {step === 0 && (
            <div className="space-y-2">
              <p className="text-sm font-semibold mb-3" style={{ color: T.text }}>Pourquoi envoyez-vous cette campagne ?</p>
              {OBJECTIVES.map(o => (
                <button
                  key={o.id}
                  onClick={() => setObjective(o.id)}
                  className="w-full flex items-center gap-3 rounded-2xl px-4 py-3 text-left transition-all"
                  style={{
                    background: objective === o.id ? "#EEF0FF" : "#FAFAFA",
                    border: objective === o.id ? "1.5px solid #C7CCFF" : "1px solid #E5E5EA",
                  }}
                >
                  <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-xl" style={{ background: objective === o.id ? "#C7D2FE" : "#F2F2F7" }}>
                    <o.Icon className="h-4 w-4" style={{ color: objective === o.id ? "#3730A3" : T.textTer }} />
                  </div>
                  <div>
                    <p className="text-sm font-semibold" style={{ color: T.text }}>{o.label}</p>
                    <p className="text-xs" style={{ color: T.textTer }}>{o.desc}</p>
                  </div>
                </button>
              ))}
            </div>
          )}

          {/* Step 1: Audience */}
          {step === 1 && (
            <div className="space-y-2">
              <p className="text-sm font-semibold mb-3" style={{ color: T.text }}>Qui reçoit cette campagne ?</p>
              {SEGMENTS.map(s => (
                <button
                  key={s.id}
                  onClick={() => setSegmentType(s.id)}
                  className="w-full flex items-center gap-3 rounded-2xl px-4 py-3 text-left transition-all"
                  style={{
                    background: segmentType === s.id ? "#EEF0FF" : "#FAFAFA",
                    border: segmentType === s.id ? "1.5px solid #C7CCFF" : "1px solid #E5E5EA",
                  }}
                >
                  <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-xl" style={{ background: segmentType === s.id ? "#C7D2FE" : "#F2F2F7" }}>
                    <s.Icon className="h-4 w-4" style={{ color: segmentType === s.id ? "#3730A3" : T.textTer }} />
                  </div>
                  <p className="text-sm font-semibold" style={{ color: T.text }}>{s.label}</p>
                </button>
              ))}
            </div>
          )}

          {/* Step 2: Offre */}
          {step === 2 && (
            <div className="space-y-4">
              <p className="text-sm font-semibold mb-1" style={{ color: T.text }}>Quel message envoyez-vous ?</p>
              <div>
                <label className="text-xs font-medium" style={{ color: T.textTer }}>Titre de l'offre</label>
                <input
                  type="text" value={offerTitle} onChange={e => setOfferTitle(e.target.value)}
                  placeholder="Ex: -10% ce week-end"
                  className="w-full mt-1 rounded-xl px-4 py-2.5 text-sm outline-none"
                  style={{ background: "#F8F9FA", border: "1px solid #E5E5EA", color: T.text }}
                />
              </div>
              <div>
                <label className="text-xs font-medium" style={{ color: T.textTer }}>Message</label>
                <textarea
                  value={offerMessage} onChange={e => setOfferMessage(e.target.value)}
                  placeholder="Revenez nous voir, on vous a réservé une surprise..."
                  rows={3}
                  className="w-full mt-1 rounded-xl px-4 py-2.5 text-sm resize-none outline-none"
                  style={{ background: "#F8F9FA", border: "1px solid #E5E5EA", color: T.text }}
                />
              </div>
              <div className="flex gap-3">
                <div className="flex-1">
                  <label className="text-xs font-medium" style={{ color: T.textTer }}>Code promo (optionnel)</label>
                  <input
                    type="text" value={offerCode} onChange={e => setOfferCode(e.target.value.toUpperCase())}
                    placeholder="RETOUR10"
                    className="w-full mt-1 rounded-xl px-4 py-2.5 text-sm font-mono outline-none"
                    style={{ background: "#F8F9FA", border: "1px solid #E5E5EA", color: T.text }}
                  />
                </div>
                <div className="flex-1">
                  <label className="text-xs font-medium" style={{ color: T.textTer }}>Valable jusqu'au</label>
                  <input
                    type="date" value={offerValidTo} onChange={e => setOfferValidTo(e.target.value)}
                    className="w-full mt-1 rounded-xl px-4 py-2.5 text-sm outline-none"
                    style={{ background: "#F8F9FA", border: "1px solid #E5E5EA", color: T.text }}
                  />
                </div>
              </div>
            </div>
          )}

          {/* Step 3: Canal */}
          {step === 3 && (
            <div className="space-y-2">
              <p className="text-sm font-semibold mb-3" style={{ color: T.text }}>Par quel canal ?</p>
              {CHANNELS.map(ch => (
                <button
                  key={ch.id}
                  onClick={() => toggleChannel(ch.id)}
                  className="w-full flex items-center justify-between rounded-2xl px-4 py-3 text-left transition-all"
                  style={{
                    background: channels.includes(ch.id) ? "#EEF0FF" : "#FAFAFA",
                    border: channels.includes(ch.id) ? "1.5px solid #C7CCFF" : "1px solid #E5E5EA",
                  }}
                >
                  <div>
                    <p className="text-sm font-semibold" style={{ color: T.text }}>{ch.label}</p>
                    <p className="text-xs" style={{ color: T.textTer }}>{ch.desc}</p>
                  </div>
                  {channels.includes(ch.id) && <Check className="h-4 w-4" style={{ color: T.accent }} />}
                </button>
              ))}
            </div>
          )}

          {/* Step 4: Timing */}
          {step === 4 && (
            <div className="space-y-3">
              <p className="text-sm font-semibold mb-3" style={{ color: T.text }}>Quand ça part ?</p>
              {TIMING_OPTIONS.map(t => (
                <button
                  key={t.id}
                  onClick={() => setTimingType(t.id)}
                  className="w-full flex items-center gap-3 rounded-2xl px-4 py-3 text-left transition-all"
                  style={{
                    background: timingType === t.id ? "#EEF0FF" : "#FAFAFA",
                    border: timingType === t.id ? "1.5px solid #C7CCFF" : "1px solid #E5E5EA",
                  }}
                >
                  <p className="text-sm font-semibold" style={{ color: T.text }}>{t.label}</p>
                </button>
              ))}
              {timingType === "scheduled" && (
                <input
                  type="datetime-local" value={scheduledAt} onChange={e => setScheduledAt(e.target.value)}
                  className="w-full rounded-xl px-4 py-2.5 text-sm outline-none"
                  style={{ background: "#F8F9FA", border: "1px solid #E5E5EA", color: T.text }}
                />
              )}
              {timingType === "automatic" && (
                <div className="flex gap-3">
                  <select
                    value={trigger} onChange={e => setTrigger(e.target.value)}
                    className="flex-1 rounded-xl px-4 py-2.5 text-sm outline-none"
                    style={{ background: "#F8F9FA", border: "1px solid #E5E5EA", color: T.text }}
                  >
                    {TRIGGERS.map(t => <option key={t.id} value={t.id}>{t.label}</option>)}
                  </select>
                  {trigger !== "birthday" && (
                    <input
                      type="number" value={triggerValue} onChange={e => setTriggerValue(e.target.value)}
                      placeholder="45" min="1"
                      className="w-24 rounded-xl px-4 py-2.5 text-sm outline-none"
                      style={{ background: "#F8F9FA", border: "1px solid #E5E5EA", color: T.text }}
                    />
                  )}
                </div>
              )}
            </div>
          )}

          {/* Step 5: Résumé */}
          {step === 5 && (
            <div className="space-y-3">
              <p className="text-sm font-semibold mb-3" style={{ color: T.text }}>Résumé de votre campagne</p>
              <div className="rounded-2xl p-4 space-y-2" style={{ background: "#F8F9FA", border: "1px solid #E5E5EA" }}>
                {[
                  ["Objectif", OBJECTIVES.find(o => o.id === objective)?.label ?? objective],
                  ["Audience", SEGMENTS.find(s => s.id === segmentType)?.label ?? segmentType],
                  ["Offre", offerTitle || "(aucune)"],
                  ["Canal", channels.map(c => CHANNELS.find(ch => ch.id === c)?.label).join(", ")],
                  ["Timing", timingType === "immediate" ? "Maintenant" : timingType === "scheduled" ? scheduledAt : `Auto: ${trigger} = ${triggerValue}`],
                ].map(([label, value]) => (
                  <div key={label} className="flex justify-between">
                    <span className="text-xs font-medium" style={{ color: T.textTer }}>{label}</span>
                    <span className="text-xs font-semibold" style={{ color: T.text }}>{value}</span>
                  </div>
                ))}
              </div>
              {offerMessage && (
                <div className="rounded-2xl p-4" style={{ background: "#FAFAFA", border: "1px solid #E5E5EA" }}>
                  <p className="text-xs font-medium mb-1" style={{ color: T.textTer }}>Aperçu message</p>
                  <p className="text-sm" style={{ color: T.text }}>{offerMessage}</p>
                </div>
              )}
            </div>
          )}
        </div>

        {/* Footer nav */}
        <div className="flex items-center justify-between px-6 py-4" style={{ borderTop: "1px solid #F2F2F7" }}>
          {step > 0 ? (
            <button onClick={() => setStep(s => s - 1)} className="flex items-center gap-1 text-sm font-medium" style={{ color: T.textTer }}>
              <ChevronLeft className="h-4 w-4" /> Précédent
            </button>
          ) : <div />}
          {step < 5 ? (
            <button
              onClick={() => setStep(s => s + 1)}
              className="flex items-center gap-1 rounded-xl px-5 py-2.5 text-sm font-semibold text-white"
              style={{ background: T.accent }}
            >
              Suivant <ChevronRight className="h-4 w-4" />
            </button>
          ) : (
            <button
              onClick={handleCreate}
              disabled={saving}
              className="flex items-center gap-2 rounded-xl px-5 py-2.5 text-sm font-bold text-white disabled:opacity-60"
              style={{ background: "#34C759" }}
            >
              <Send className="h-4 w-4" />
              {saving ? "Création…" : timingType === "immediate" ? "Lancer la campagne" : "Enregistrer"}
            </button>
          )}
        </div>
      </div>
    </div>
  );
}
