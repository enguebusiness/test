"use client";

import { useState, useTransition } from "react";
import { Check, Shield, Cake, Gift, Trophy, Clock } from "lucide-react";

interface Props {
  initial: { campaignIntervalDays: number };
}

const INTERVAL_OPTIONS = [
  { days: 14, label: "14 jours",  hint: "Rythme soutenu — 2× par mois" },
  { days: 21, label: "21 jours",  hint: "Recommandé — 1× toutes les 3 sem." },
  { days: 28, label: "28 jours",  hint: "Mensuel — 1× par mois" },
  { days: 35, label: "35 jours",  hint: "Espacé — 1 fois toutes les 5 sem." },
];

const EXEMPT_AUTOMATIONS = [
  { icon: Cake,   label: "Anniversaire",           desc: "Envoyé le jour J — ne compte pas" },
  { icon: Trophy, label: "Récompense débloquée",   desc: "Déclenché par l'achat de la cliente" },
  { icon: Clock,  label: "Palier presque atteint", desc: "Déclenché par le comportement fidélité" },
  { icon: Gift,   label: "Email de bienvenue",     desc: "Premier contact — jamais bloqué" },
];

export function FrequencyCapSettings({ initial }: Props) {
  const [intervalDays, setIntervalDays] = useState(initial.campaignIntervalDays ?? 21);
  const [saved, setSaved] = useState(false);
  const [isPending, startTransition] = useTransition();

  const save = () => {
    startTransition(async () => {
      const res = await fetch("/api/admin/shop-settings", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ campaignIntervalDays: intervalDays }),
      });
      if (res.ok) { setSaved(true); setTimeout(() => setSaved(false), 2000); }
    });
  };

  const T = { text: "#1C1C1E", textTer: "#8E8E93", accent: "#5865F2" };

  return (
    <div className="space-y-4">
      {/* Intervalle */}
      <div className="rounded-2xl p-5" style={{ background: "#FFFFFF", border: "1px solid #E5E5EA" }}>
        <p className="text-sm font-semibold mb-1" style={{ color: T.text }}>Intervalle minimum entre deux campagnes</p>
        <p className="text-xs mb-4" style={{ color: T.textTer }}>
          Récurrence vous avertira si vous tentez d&apos;envoyer trop tôt et vous proposera de programmer l&apos;envoi.
        </p>
        <div className="grid grid-cols-2 gap-2">
          {INTERVAL_OPTIONS.map(opt => (
            <button
              key={opt.days}
              onClick={() => { setIntervalDays(opt.days); setSaved(false); }}
              className="rounded-xl px-4 py-3 text-left transition-all"
              style={intervalDays === opt.days
                ? { background: T.accent, color: "#FFFFFF", border: `1px solid ${T.accent}` }
                : { background: "#F8F9FA", color: T.text, border: "1px solid #E5E5EA" }}
            >
              <p className="text-sm font-bold">{opt.label}</p>
              <p className="text-[11px] mt-0.5 leading-snug" style={{ color: intervalDays === opt.days ? "rgba(255,255,255,0.75)" : T.textTer }}>
                {opt.hint}
              </p>
            </button>
          ))}
        </div>
      </div>

      {/* Exemptions */}
      <div className="rounded-2xl overflow-hidden" style={{ border: "1px solid #E5E5EA" }}>
        <div className="px-4 py-2.5" style={{ background: "#F8F9FA", borderBottom: "1px solid #E5E5EA" }}>
          <div className="flex items-center gap-2">
            <Shield className="h-3.5 w-3.5" style={{ color: "#34C759" }} />
            <p className="text-xs font-semibold" style={{ color: T.textTer }}>Toujours envoyés — hors intervalle</p>
          </div>
        </div>
        {EXEMPT_AUTOMATIONS.map((item, i) => {
          const Icon = item.icon;
          return (
            <div
              key={item.label}
              className="flex items-center gap-3 px-4 py-3"
              style={{ background: "#FFFFFF", borderTop: i > 0 ? "1px solid #F2F2F7" : undefined }}
            >
              <div className="flex h-7 w-7 shrink-0 items-center justify-center rounded-lg" style={{ background: "#EEF0FF" }}>
                <Icon className="h-3.5 w-3.5" style={{ color: T.accent }} />
              </div>
              <div className="min-w-0 flex-1">
                <p className="text-sm font-medium" style={{ color: T.text }}>{item.label}</p>
                <p className="text-[11px]" style={{ color: T.textTer }}>{item.desc}</p>
              </div>
              <span className="text-xs font-semibold px-2 py-0.5 rounded-full shrink-0" style={{ background: "#E8F8EE", color: "#15803D" }}>Exempt</span>
            </div>
          );
        })}
      </div>

      {/* Save */}
      <button
        onClick={save}
        disabled={isPending}
        className="w-full rounded-xl py-2.5 text-sm font-semibold transition-all disabled:opacity-40"
        style={saved
          ? { background: "#F0FDF4", border: "1px solid #BBF7D0", color: "#16A34A" }
          : { background: T.accent, color: "#FFFFFF" }}
      >
        {isPending ? "Enregistrement…" : saved ? <><Check className="inline h-4 w-4 mr-1" />Enregistré</> : "Enregistrer"}
      </button>
    </div>
  );
}
