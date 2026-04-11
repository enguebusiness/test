"use client";

import { useState, useTransition } from "react";
import { Check, Shield } from "lucide-react";

interface Props {
  initial: { frequencyCap30d: number };
}

const EXEMPT_TYPES = [
  { label: "Anniversaire client", desc: "Envoyé le jour J, toujours prioritaire" },
  { label: "Email de bienvenue", desc: "Premier contact, jamais bloqué" },
  { label: "Confirmation de RDV", desc: "Email transactionnel, hors quota" },
];

export function FrequencyCapSettings({ initial }: Props) {
  const [cap, setCap] = useState(initial.frequencyCap30d);
  const [saved, setSaved] = useState(false);
  const [isPending, startTransition] = useTransition();

  const save = () => {
    startTransition(async () => {
      const res = await fetch("/api/admin/shop-settings", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ frequencyCap30d: cap }),
      });
      if (res.ok) { setSaved(true); setTimeout(() => setSaved(false), 2000); }
    });
  };

  const T = { text: "#1C1C1E", textTer: "#8E8E93", accent: "#5865F2" };

  return (
    <div className="space-y-4">
      {/* Cap setting */}
      <div className="rounded-2xl px-4 py-4" style={{ background: "#FFFFFF", border: "1px solid #E5E5EA" }}>
        <div className="flex items-center justify-between mb-3">
          <div>
            <p className="text-sm font-semibold" style={{ color: T.text }}>Maximum d&apos;emails marketing</p>
            <p className="text-[11px]" style={{ color: T.textTer }}>par client, sur une période de 30 jours glissants</p>
          </div>
          <div className="flex items-center gap-2">
            <button
              onClick={() => { if (cap > 2) { setCap(cap - 1); setSaved(false); } }}
              className="h-8 w-8 rounded-xl flex items-center justify-center text-lg font-bold transition-colors"
              style={{ background: cap > 2 ? "#F2F2F7" : "#F8F8F8", color: cap > 2 ? T.text : "#C7C7CC" }}
            >−</button>
            <span className="text-xl font-bold tabular-nums w-6 text-center" style={{ color: T.accent }}>{cap}</span>
            <button
              onClick={() => { if (cap < 6) { setCap(cap + 1); setSaved(false); } }}
              className="h-8 w-8 rounded-xl flex items-center justify-center text-lg font-bold transition-colors"
              style={{ background: cap < 6 ? "#F2F2F7" : "#F8F8F8", color: cap < 6 ? T.text : "#C7C7CC" }}
            >+</button>
          </div>
        </div>
        <div className="flex gap-1">
          {[2,3,4,5,6].map(v => (
            <button
              key={v}
              onClick={() => { setCap(v); setSaved(false); }}
              className="flex-1 rounded-lg py-1 text-xs font-semibold transition-colors"
              style={cap === v
                ? { background: T.accent, color: "#fff" }
                : { background: "#F2F2F7", color: T.textTer }}
            >{v}/mois</button>
          ))}
        </div>
      </div>

      {/* Exempt types */}
      <div className="rounded-2xl overflow-hidden" style={{ border: "1px solid #E5E5EA" }}>
        <div className="px-4 py-2.5" style={{ background: "#F8F9FA", borderBottom: "1px solid #E5E5EA" }}>
          <div className="flex items-center gap-2">
            <Shield className="h-3.5 w-3.5" style={{ color: "#34C759" }} />
            <p className="text-xs font-semibold" style={{ color: T.textTer }}>Toujours envoyés — hors quota</p>
          </div>
        </div>
        {EXEMPT_TYPES.map((t, i) => (
          <div key={t.label} className="flex items-center justify-between px-4 py-3"
            style={{ background: "#FFFFFF", borderTop: i > 0 ? "1px solid #F2F2F7" : undefined }}>
            <div>
              <p className="text-sm font-medium" style={{ color: T.text }}>{t.label}</p>
              <p className="text-[11px]" style={{ color: T.textTer }}>{t.desc}</p>
            </div>
            <span className="text-xs font-semibold px-2 py-0.5 rounded-full" style={{ background: "#E8F8EE", color: "#15803D" }}>Exempt</span>
          </div>
        ))}
      </div>

      {/* Save */}
      <button
        onClick={save}
        disabled={isPending}
        className="w-full rounded-xl py-2.5 text-sm font-semibold transition-all disabled:opacity-40"
        style={saved
          ? { background: "#F0FDF4", border: "1px solid #BBF7D0", color: "#16A34A" }
          : { background: T.accent, color: "#FFFFFF" }
        }
      >
        {isPending ? "Enregistrement…" : saved ? <><Check className="inline h-4 w-4 mr-1" />Enregistré</> : "Enregistrer"}
      </button>
    </div>
  );
}
