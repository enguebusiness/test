"use client";

import { useState, useTransition } from "react";
import { Check, Zap } from "lucide-react";

interface Props {
  initial: {
    channelAutoEnabled: boolean;
    channelFallbackHours: number;
    frequencyCap7d: number;
    frequencyCap30d: number;
    stopOnPurchaseDays: number;
  };
}

export function SmartSendSettings({ initial }: Props) {
  const [auto, setAuto] = useState(initial.channelAutoEnabled);
  const [fallbackHours, setFallbackHours] = useState(initial.channelFallbackHours);
  const [cap7d, setCap7d] = useState(initial.frequencyCap7d);
  const [cap30d, setCap30d] = useState(initial.frequencyCap30d);
  const [stopDays, setStopDays] = useState(initial.stopOnPurchaseDays);
  const [saved, setSaved] = useState(false);
  const [isPending, startTransition] = useTransition();

  const save = () => {
    startTransition(async () => {
      const res = await fetch("/api/admin/shop-settings", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          channelAutoEnabled: auto,
          channelFallbackHours: fallbackHours,
          frequencyCap7d: cap7d,
          frequencyCap30d: cap30d,
          stopOnPurchaseDays: stopDays,
        }),
      });
      if (res.ok) {
        setSaved(true);
        setTimeout(() => setSaved(false), 2000);
      }
    });
  };

  const T = { text: "#1C1C1E", textTer: "#8E8E93", accent: "#5865F2" };

  return (
    <div className="space-y-4">
      {/* Toggle auto */}
      <div className="flex items-center justify-between rounded-2xl px-4 py-3" style={{ background: "#FFFFFF", border: "1px solid #E5E5EA" }}>
        <div className="flex items-center gap-3">
          <Zap className="h-4 w-4" style={{ color: auto ? T.accent : T.textTer }} />
          <div>
            <p className="text-sm font-semibold" style={{ color: T.text }}>Choisir le meilleur canal</p>
            <p className="text-[11px]" style={{ color: T.textTer }}>
              {auto ? "L'app envoie par email ou notification selon chaque cliente" : "Envoie sur tous les canaux disponibles simultanément"}
            </p>
          </div>
        </div>
        <button
          onClick={() => { setAuto(!auto); setSaved(false); }}
          className="relative h-7 w-12 rounded-full transition-colors"
          style={{ background: auto ? "#34C759" : "#E5E5EA" }}
        >
          <span
            className="absolute top-0.5 h-6 w-6 rounded-full bg-white shadow transition-transform"
            style={{ transform: auto ? "translateX(22px)" : "translateX(2px)" }}
          />
        </button>
      </div>

      {auto && (
        <>
          {/* Fallback delay */}
          <div className="rounded-2xl px-4 py-3" style={{ background: "#FFFFFF", border: "1px solid #E5E5EA" }}>
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm font-medium" style={{ color: T.text }}>Attendre avant de réessayer</p>
                <p className="text-[11px]" style={{ color: T.textTer }}>Si pas de réaction, tente l'autre canal après ce délai</p>
              </div>
              <div className="flex items-center gap-1.5">
                <input
                  type="number" value={fallbackHours} onChange={e => { setFallbackHours(Number(e.target.value)); setSaved(false); }}
                  min={0} max={168}
                  className="w-14 rounded-lg px-2 py-1 text-sm text-right font-semibold outline-none"
                  style={{ background: "#F8F9FA", border: "1px solid #E5E5EA", color: T.text }}
                />
                <span className="text-xs" style={{ color: T.textTer }}>heures</span>
              </div>
            </div>
          </div>
        </>
      )}

      {/* Frequency cap */}
      <div className="rounded-2xl px-4 py-3 space-y-3" style={{ background: "#FFFFFF", border: "1px solid #E5E5EA" }}>
        <p className="text-sm font-medium" style={{ color: T.text }}>Maximum de messages par cliente</p>
        <div className="flex items-center justify-between">
          <p className="text-xs" style={{ color: T.textTer }}>Par semaine</p>
          <div className="flex items-center gap-1.5">
            <input
              type="number" value={cap7d} onChange={e => { setCap7d(Number(e.target.value)); setSaved(false); }}
              min={1} max={10}
              className="w-14 rounded-lg px-2 py-1 text-sm text-right font-semibold outline-none"
              style={{ background: "#F8F9FA", border: "1px solid #E5E5EA", color: T.text }}
            />
            <span className="text-xs" style={{ color: T.textTer }}>messages</span>
          </div>
        </div>
        <div className="flex items-center justify-between">
          <p className="text-xs" style={{ color: T.textTer }}>Par mois</p>
          <div className="flex items-center gap-1.5">
            <input
              type="number" value={cap30d} onChange={e => { setCap30d(Number(e.target.value)); setSaved(false); }}
              min={1} max={20}
              className="w-14 rounded-lg px-2 py-1 text-sm text-right font-semibold outline-none"
              style={{ background: "#F8F9FA", border: "1px solid #E5E5EA", color: T.text }}
            />
            <span className="text-xs" style={{ color: T.textTer }}>messages</span>
          </div>
        </div>
      </div>

      {/* Stop on purchase */}
      <div className="rounded-2xl px-4 py-3" style={{ background: "#FFFFFF", border: "1px solid #E5E5EA" }}>
        <div className="flex items-center justify-between">
          <div>
            <p className="text-sm font-medium" style={{ color: T.text }}>Pause après un achat</p>
            <p className="text-[11px]" style={{ color: T.textTer }}>Ne pas relancer une cliente qui vient d'acheter</p>
          </div>
          <div className="flex items-center gap-1.5">
            <input
              type="number" value={stopDays} onChange={e => { setStopDays(Number(e.target.value)); setSaved(false); }}
              min={0} max={30}
              className="w-14 rounded-lg px-2 py-1 text-sm text-right font-semibold outline-none"
              style={{ background: "#F8F9FA", border: "1px solid #E5E5EA", color: T.text }}
            />
            <span className="text-xs" style={{ color: T.textTer }}>jours</span>
          </div>
        </div>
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
        {isPending ? "Enregistrement…" : saved ? "Enregistré ✓" : "Enregistrer"}
      </button>
    </div>
  );
}
