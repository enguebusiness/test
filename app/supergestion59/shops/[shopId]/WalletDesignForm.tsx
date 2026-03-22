"use client";

import { useState, useTransition } from "react";
import { AppleWalletPreview, GoogleWalletPreview, type WalletDesign } from "@/components/wallet/WalletCardPreview";

interface Props {
  shopId: string;
  shopName: string;
  initial: WalletDesign;
}

export function WalletDesignForm({ shopId, shopName, initial }: Props) {
  const [design, setDesign] = useState<WalletDesign>(initial);
  const [saved, setSaved] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [isPending, startTransition] = useTransition();

  const set = <K extends keyof WalletDesign>(key: K, value: WalletDesign[K]) => {
    setDesign((prev) => ({ ...prev, [key]: value }));
    setSaved(false);
  };

  const save = () => {
    setError(null);
    startTransition(async () => {
      const res = await fetch(`/api/supergestion59/shops/${shopId}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          wallet_bg_color: design.bgColor,
          wallet_fg_color: design.fgColor,
          wallet_label_color: design.labelColor,
          wallet_logo_url: design.logoUrl || null,
          wallet_strip_url: design.stripUrl || null,
          wallet_logo_text: design.logoText || null,
          wallet_tagline: design.tagline || null,
          wallet_program_name: design.programName || null,
        }),
      });
      if (!res.ok) {
        const d = await res.json();
        setError(d.error ?? "Erreur");
        return;
      }
      setSaved(true);
      setTimeout(() => setSaved(false), 2500);
    });
  };

  const inputClass = "w-full rounded px-2.5 py-1.5 text-sm outline-none bg-gray-800 border border-gray-700 text-gray-200 placeholder:text-gray-600";
  const labelClass = "block text-[10px] uppercase tracking-widest text-gray-500 mb-1";

  return (
    <div className="space-y-6">
      <div className="grid gap-6 lg:grid-cols-2">
        {/* Formulaire */}
        <div className="space-y-4">
          {/* Couleurs */}
          <div className="grid grid-cols-3 gap-3">
            {(
              [
                { key: "bgColor", label: "Fond" },
                { key: "fgColor", label: "Texte" },
                { key: "labelColor", label: "Accent" },
              ] as const
            ).map(({ key, label }) => (
              <div key={key}>
                <label className={labelClass}>{label}</label>
                <div className="flex items-center gap-2">
                  <input
                    type="color"
                    value={design[key] as string}
                    onChange={(e) => set(key, e.target.value)}
                    className="h-8 w-8 shrink-0 cursor-pointer rounded border border-gray-700 bg-transparent p-0.5"
                  />
                  <input
                    type="text"
                    value={design[key] as string}
                    onChange={(e) => set(key, e.target.value)}
                    className="flex-1 min-w-0 rounded px-2 py-1.5 text-xs outline-none bg-gray-800 border border-gray-700 text-gray-300 font-mono"
                  />
                </div>
              </div>
            ))}
          </div>

          {/* Textes */}
          <div className="space-y-3">
            <div>
              <label className={labelClass}>Nom affiché (logo text)</label>
              <input
                type="text"
                value={design.logoText}
                onChange={(e) => set("logoText", e.target.value)}
                placeholder={shopName}
                className={inputClass}
              />
            </div>
            <div>
              <label className={labelClass}>Tagline</label>
              <input
                type="text"
                value={design.tagline ?? ""}
                onChange={(e) => set("tagline", e.target.value || null)}
                placeholder="The Place To Be"
                className={inputClass}
              />
            </div>
            <div>
              <label className={labelClass}>Nom du programme fidélité</label>
              <input
                type="text"
                value={design.programName ?? ""}
                onChange={(e) => set("programName", e.target.value || null)}
                placeholder="Le Clan des So'Gourmands"
                className={inputClass}
              />
            </div>
          </div>

          {/* URLs */}
          <div className="space-y-3">
            <div>
              <label className={labelClass}>URL du logo (PNG transparent, 150×150)</label>
              <input
                type="url"
                value={design.logoUrl ?? ""}
                onChange={(e) => set("logoUrl", e.target.value || null)}
                placeholder="https://..."
                className={inputClass}
              />
            </div>
            <div>
              <label className={labelClass}>URL bannière / strip (PNG, 1125×432)</label>
              <input
                type="url"
                value={design.stripUrl ?? ""}
                onChange={(e) => set("stripUrl", e.target.value || null)}
                placeholder="https://..."
                className={inputClass}
              />
            </div>
          </div>

          {error && <p className="text-xs text-red-400">{error}</p>}

          <button
            onClick={save}
            disabled={isPending}
            className="w-full rounded py-2 text-sm font-medium transition-all disabled:opacity-40"
            style={
              saved
                ? { background: "rgba(34,197,94,0.15)", border: "1px solid rgba(34,197,94,0.3)", color: "rgb(134,239,172)" }
                : { background: "rgba(229,229,229,0.08)", border: "1px solid rgba(229,229,229,0.15)", color: "rgba(229,229,229,0.7)" }
            }
          >
            {isPending ? "Enregistrement…" : saved ? "Enregistré ✓" : "Enregistrer le design"}
          </button>
        </div>

        {/* Preview */}
        <div className="space-y-4">
          <div>
            <p className="text-[10px] uppercase tracking-widest text-gray-500 mb-3">Apple Wallet</p>
            <AppleWalletPreview design={design} visitCount={3} threshold={10} />
          </div>
          <div>
            <p className="text-[10px] uppercase tracking-widest text-gray-500 mb-3">Google Wallet</p>
            <GoogleWalletPreview design={design} visitCount={3} threshold={10} />
          </div>
        </div>
      </div>
    </div>
  );
}
