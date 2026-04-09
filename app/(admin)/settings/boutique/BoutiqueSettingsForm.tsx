"use client";

import { useState, useTransition } from "react";
import { Check, MapPin, Phone, Clock, Map } from "lucide-react";

interface Props {
  initial: {
    storeAddress: string | null;
    storePhone: string | null;
    storeHours: string | null;
    storeMapUrl: string | null;
    pointsExpiryDays: number | null;
    pointsExpiryMode: string | null;
  };
}

const T = { text: "#1C1C1E", textTer: "#8E8E93", accent: "#5865F2", accentLight: "#EEF0FF" };
const inputStyle = { background: "#F8F9FA", border: "1px solid #E5E5EA", color: T.text };
const inputClass = "w-full rounded-xl px-3 py-2.5 text-sm outline-none focus:ring-2 focus:ring-[#5865F2]/20";

export function BoutiqueSettingsForm({ initial }: Props) {
  const [address, setAddress] = useState(initial.storeAddress ?? "");
  const [phone,   setPhone]   = useState(initial.storePhone   ?? "");
  const [hours,   setHours]   = useState(initial.storeHours   ?? "");
  const [mapUrl,  setMapUrl]  = useState(initial.storeMapUrl  ?? "");

  const [expiryMode, setExpiryMode] = useState<string>(initial.pointsExpiryMode ?? "");
  const [expiryDays, setExpiryDays] = useState<number>(initial.pointsExpiryDays ?? 180);

  const [saved, setSaved]         = useState(false);
  const [isPending, startTransition] = useTransition();

  const save = () => {
    startTransition(async () => {
      const res = await fetch("/api/admin/shop-settings", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          storeAddress: address || null,
          storePhone:   phone   || null,
          storeHours:   hours   || null,
          storeMapUrl:  mapUrl  || null,
          pointsExpiryDays: expiryMode ? expiryDays : null,
          pointsExpiryMode: expiryMode || null,
        }),
      });
      if (res.ok) {
        setSaved(true);
        setTimeout(() => setSaved(false), 2000);
      }
    });
  };

  return (
    <div className="space-y-6">
      {/* Coordonnées */}
      <div className="rounded-2xl p-5 space-y-4" style={{ background: "#FFFFFF", border: "1px solid #E5E5EA" }}>
        <p className="text-sm font-semibold" style={{ color: T.text }}>Coordonnées de la boutique</p>
        <p className="text-xs" style={{ color: T.textTer }}>
          Ces infos remplissent automatiquement les blocs &ldquo;Infos boutique&rdquo; dans vos emails.
          Utilisez <code className="rounded px-1 py-0.5 text-[11px]" style={{ background: "#F2F2F7" }}>{"{storeAddress}"}</code> etc. dans vos templates.
        </p>

        <div className="space-y-3">
          <div className="flex items-center gap-2 rounded-xl px-3 py-2.5" style={inputStyle}>
            <MapPin className="h-4 w-4 shrink-0" style={{ color: T.textTer }} />
            <input
              type="text"
              value={address}
              onChange={e => setAddress(e.target.value)}
              placeholder="12 rue de la Paix, 75001 Paris"
              className="flex-1 bg-transparent outline-none text-sm"
              style={{ color: T.text }}
            />
          </div>
          <div className="flex items-center gap-2 rounded-xl px-3 py-2.5" style={inputStyle}>
            <Phone className="h-4 w-4 shrink-0" style={{ color: T.textTer }} />
            <input
              type="text"
              value={phone}
              onChange={e => setPhone(e.target.value)}
              placeholder="01 23 45 67 89"
              className="flex-1 bg-transparent outline-none text-sm"
              style={{ color: T.text }}
            />
          </div>
          <div className="flex items-center gap-2 rounded-xl px-3 py-2.5" style={inputStyle}>
            <Clock className="h-4 w-4 shrink-0" style={{ color: T.textTer }} />
            <input
              type="text"
              value={hours}
              onChange={e => setHours(e.target.value)}
              placeholder="Lun–Sam 10h–19h, Dim 11h–17h"
              className="flex-1 bg-transparent outline-none text-sm"
              style={{ color: T.text }}
            />
          </div>
          <div className="flex items-center gap-2 rounded-xl px-3 py-2.5" style={inputStyle}>
            <Map className="h-4 w-4 shrink-0" style={{ color: T.textTer }} />
            <input
              type="url"
              value={mapUrl}
              onChange={e => setMapUrl(e.target.value)}
              placeholder="https://maps.google.com/..."
              className="flex-1 bg-transparent outline-none text-sm"
              style={{ color: T.text }}
            />
          </div>
        </div>
      </div>

      {/* Expiration des points */}
      <div className="rounded-2xl p-5 space-y-4" style={{ background: "#FFFFFF", border: "1px solid #E5E5EA" }}>
        <p className="text-sm font-semibold" style={{ color: T.text }}>Expiration des points</p>
        <p className="text-xs" style={{ color: T.textTer }}>
          Définissez si et quand les points de vos clients expirent. Laissez désactivé pour des points sans limite de durée.
        </p>

        <div className="space-y-2">
          {[
            { value: "",               label: "Jamais",                       sub: "Les points n'expirent pas" },
            { value: "inactivity",     label: "Après inactivité",              sub: "Points supprimés après X jours sans visite" },
            { value: "fixed_january",  label: "Chaque année en janvier",       sub: "Remise à zéro le 1er janvier" },
          ].map(opt => (
            <label key={opt.value} className="flex items-center gap-3 rounded-xl px-4 py-3 cursor-pointer transition-colors"
              style={{ background: expiryMode === opt.value ? T.accentLight : "#F8F9FA", border: `1px solid ${expiryMode === opt.value ? T.accent : "#E5E5EA"}` }}>
              <input
                type="radio"
                name="expiryMode"
                value={opt.value}
                checked={expiryMode === opt.value}
                onChange={() => setExpiryMode(opt.value)}
                className="accent-[#5865F2]"
              />
              <div>
                <p className="text-sm font-medium" style={{ color: T.text }}>{opt.label}</p>
                <p className="text-xs" style={{ color: T.textTer }}>{opt.sub}</p>
              </div>
            </label>
          ))}
        </div>

        {expiryMode === "inactivity" && (
          <div className="flex items-center gap-3 pt-1">
            <span className="text-sm" style={{ color: T.textTer }}>Expiration après</span>
            <input
              type="number"
              min={30}
              max={730}
              step={30}
              value={expiryDays}
              onChange={e => setExpiryDays(Number(e.target.value))}
              className={`${inputClass} w-24 text-center`}
              style={inputStyle}
            />
            <span className="text-sm" style={{ color: T.textTer }}>jours sans visite</span>
          </div>
        )}
      </div>

      <button
        onClick={save}
        disabled={isPending}
        className="flex items-center gap-2 rounded-xl px-5 py-2.5 text-sm font-semibold transition-all disabled:opacity-60"
        style={{ background: saved ? "#22C55E" : T.accent, color: "#fff" }}
      >
        {saved ? <><Check className="h-4 w-4" /> Enregistré</> : isPending ? "Enregistrement…" : "Enregistrer"}
      </button>
    </div>
  );
}
