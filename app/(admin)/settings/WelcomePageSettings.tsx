"use client";

import { useState, useTransition } from "react";
import { ImagePlus, Loader2, Check } from "lucide-react";

interface Props {
  initial: {
    bgColor: string | null;
    bannerUrl: string | null;
    accentColor: string | null;
    logoUrl: string | null;
  };
}

function ImageUploader({
  value, onChange, label, hint, aspectClass,
}: {
  value: string; onChange: (url: string) => void;
  label: string; hint?: string; aspectClass?: string;
}) {
  const [uploading, setUploading] = useState(false);
  const [error, setError] = useState("");

  const handleFile = async (file: File) => {
    setUploading(true); setError("");
    try {
      const form = new FormData();
      form.append("file", file);
      const res = await fetch("/api/admin/upload-template-asset?type=banner", { method: "POST", body: form });
      const data = await res.json() as { url?: string; error?: string };
      if (!res.ok || !data.url) throw new Error(data.error ?? "Upload échoué");
      onChange(data.url);
    } catch (e) {
      setError(e instanceof Error ? e.message : "Erreur upload");
    } finally { setUploading(false); }
  };

  return (
    <div>
      <label className="text-xs font-medium" style={{ color: "#8E8E93" }}>{label}</label>
      <div
        className={`relative mt-1 overflow-hidden rounded-xl cursor-pointer group ${aspectClass ?? ""}`}
        style={{ border: "1.5px dashed #D1D1D6", background: "#FAFAFA", minHeight: 72 }}
        onClick={() => {
          if (uploading) return;
          const i = document.createElement("input");
          i.type = "file";
          i.accept = "image/jpeg,image/png,image/webp";
          i.onchange = (e) => {
            const f = (e.target as HTMLInputElement).files?.[0];
            if (f) handleFile(f);
          };
          i.click();
        }}
      >
        {value ? (
          <>
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src={value} alt="" className="w-full h-full object-cover" />
            <div className="absolute inset-0 flex items-center justify-center opacity-0 group-hover:opacity-100 transition-opacity" style={{ background: "rgba(0,0,0,0.4)" }}>
              <ImagePlus className="h-5 w-5 text-white" />
            </div>
          </>
        ) : (
          <div className="flex flex-col items-center justify-center gap-1.5 py-5 px-3">
            {uploading
              ? <Loader2 className="h-5 w-5 animate-spin" style={{ color: "#8E8E93" }} />
              : <ImagePlus className="h-5 w-5" style={{ color: "#C7C7CC" }} />}
            <p className="text-[10px] text-center" style={{ color: "#AEAEB2" }}>
              {uploading ? "Envoi en cours…" : "Cliquer pour importer"}
            </p>
          </div>
        )}
      </div>
      {value && (
        <button onClick={() => onChange("")} className="mt-1 text-[10px]" style={{ color: "#FF3B30" }}>
          Supprimer
        </button>
      )}
      {error && <p className="mt-1 text-[10px]" style={{ color: "#FF3B30" }}>{error}</p>}
      {hint && <p className="mt-1 text-[10px]" style={{ color: "#AEAEB2" }}>{hint}</p>}
    </div>
  );
}

export function WelcomePageSettings({ initial }: Props) {
  const [bgColor,     setBgColor]     = useState(initial.bgColor     ?? "#F7F8F7");
  const [accentColor, setAccentColor] = useState(initial.accentColor ?? "#1a1a2e");
  const [bannerUrl,   setBannerUrl]   = useState(initial.bannerUrl   ?? "");
  const [logoUrl,     setLogoUrl]     = useState(initial.logoUrl     ?? "");
  const [saved,       setSaved]       = useState(false);
  const [error,       setError]       = useState<string | null>(null);
  const [isPending,   startTransition] = useTransition();

  const save = () => {
    setError(null);
    startTransition(async () => {
      const res = await fetch("/api/admin/shop-settings", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          welcomePageBgColor:     bgColor     || null,
          welcomePageBannerUrl:   bannerUrl   || null,
          welcomePageAccentColor: accentColor || null,
          welcomePageLogoUrl:     logoUrl     || null,
        }),
      });
      if (!res.ok) { const d = await res.json(); setError(d.error ?? "Erreur"); return; }
      setSaved(true);
      setTimeout(() => setSaved(false), 2500);
    });
  };

  const T = { textTer: "#8E8E93", accent: "#5865F2" };

  return (
    <div className="grid gap-8 lg:grid-cols-2">

      {/* ── Formulaire ── */}
      <div className="space-y-5">

        {/* Couleur de fond */}
        <div>
          <label className="text-xs font-medium" style={{ color: T.textTer }}>Couleur de fond</label>
          <div className="flex items-center gap-2 mt-1">
            <input
              type="color"
              value={bgColor}
              onChange={e => { setBgColor(e.target.value); setSaved(false); }}
              className="h-9 w-9 shrink-0 rounded-xl cursor-pointer border p-0.5"
              style={{ borderColor: "#E5E5EA" }}
            />
            <input
              type="text"
              value={bgColor}
              onChange={e => { setBgColor(e.target.value); setSaved(false); }}
              className="flex-1 rounded-xl px-3 py-2 text-sm font-mono outline-none border"
              style={{ borderColor: "#E5E5EA", color: "#1C1C1E" }}
              placeholder="#F7F8F7"
              maxLength={7}
            />
          </div>
        </div>

        {/* Couleur d'accent */}
        <div>
          <label className="text-xs font-medium" style={{ color: T.textTer }}>Couleur des boutons et paliers</label>
          <div className="flex items-center gap-2 mt-1">
            <input
              type="color"
              value={accentColor}
              onChange={e => { setAccentColor(e.target.value); setSaved(false); }}
              className="h-9 w-9 shrink-0 rounded-xl cursor-pointer border p-0.5"
              style={{ borderColor: "#E5E5EA" }}
            />
            <input
              type="text"
              value={accentColor}
              onChange={e => { setAccentColor(e.target.value); setSaved(false); }}
              className="flex-1 rounded-xl px-3 py-2 text-sm font-mono outline-none border"
              style={{ borderColor: "#E5E5EA", color: "#1C1C1E" }}
              placeholder="#1a1a2e"
              maxLength={7}
            />
          </div>
        </div>

        {/* Logo */}
        <ImageUploader
          value={logoUrl}
          onChange={url => { setLogoUrl(url); setSaved(false); }}
          label="Logo de la page"
          hint="Remplace le logo de l'en-tête email sur la page client · PNG fond transparent"
          aspectClass="h-16"
        />

        {/* Bannière */}
        <ImageUploader
          value={bannerUrl}
          onChange={url => { setBannerUrl(url); setSaved(false); }}
          label="Bannière de la page"
          hint="Affichée en haut de la page client · recommandé 1200 × 400 px"
          aspectClass="h-24"
        />

        {error && <p className="text-xs" style={{ color: "#FF3B30" }}>{error}</p>}

        <button
          onClick={save}
          disabled={isPending}
          className="w-full rounded-xl py-2.5 text-sm font-semibold transition-all disabled:opacity-40 flex items-center justify-center gap-1.5"
          style={saved
            ? { background: "#F0FDF4", border: "1px solid #BBF7D0", color: "#16A34A" }
            : { background: T.accent, color: "#FFFFFF" }}
        >
          {isPending ? "Enregistrement…" : saved ? <><Check className="h-4 w-4" /> Enregistré</> : "Enregistrer"}
        </button>
      </div>

      {/* ── Aperçu ── */}
      <div className="space-y-2">
        <p className="text-xs font-medium" style={{ color: T.textTer }}>Aperçu</p>
        <div
          className="rounded-2xl overflow-hidden border"
          style={{ borderColor: "#E5E5EA", backgroundColor: bgColor, minHeight: 200 }}
        >
          {bannerUrl && (
            <div className="w-full overflow-hidden rounded-t-2xl" style={{ maxHeight: 90 }}>
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src={bannerUrl} alt="" className="w-full object-cover" style={{ maxHeight: 90 }} />
            </div>
          )}
          <div className="p-5 space-y-3">
            {/* Logo */}
            <div className="flex justify-center">
              {logoUrl ? (
                <div
                  className="flex h-12 w-12 items-center justify-center rounded-xl overflow-hidden"
                  style={{ backgroundColor: accentColor }}
                >
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img src={logoUrl} alt="" style={{ maxWidth: 36, maxHeight: 36, objectFit: "contain" }} />
                </div>
              ) : (
                <div className="h-12 w-12 rounded-full" style={{ backgroundColor: accentColor }} />
              )}
            </div>
            {/* Points mock */}
            <div className="rounded-xl p-3" style={{ background: `linear-gradient(135deg, ${accentColor}, ${accentColor}CC)` }}>
              <div className="flex items-center justify-between">
                <p className="text-xs font-semibold" style={{ color: "rgba(255,255,255,0.7)" }}>Programme de points</p>
                <p className="text-lg font-black text-white">120</p>
              </div>
            </div>
            {/* Tier mock */}
            <div className="rounded-xl p-3 flex items-center gap-2" style={{ background: "#FFFFFF", border: `1.5px solid ${accentColor}33` }}>
              <div className="h-8 w-8 rounded-lg flex items-center justify-center text-base" style={{ background: `${accentColor}18` }}>🎁</div>
              <div className="flex-1">
                <p className="text-xs font-bold" style={{ color: "#1C1C1E" }}>Remise 10%</p>
                <div className="mt-1 h-1.5 w-full rounded-full" style={{ background: "#F2F2F7" }}>
                  <div className="h-1.5 w-3/5 rounded-full" style={{ background: accentColor }} />
                </div>
              </div>
            </div>
            {/* Footer politique */}
            <p className="text-center text-[10px]" style={{ color: "#C7C7CC" }}>Politique de confidentialité</p>
          </div>
        </div>
      </div>

    </div>
  );
}
