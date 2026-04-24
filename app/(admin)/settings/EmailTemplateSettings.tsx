"use client";

import { useState, useRef, useTransition } from "react";
import { Upload, X } from "lucide-react";

interface Props {
  shopName: string;
  initial: {
    headerBgColor: string | null;
    headerLogoUrl: string | null;
    headerBannerUrl: string | null;
  };
}

function UploadField({
  label,
  hint,
  value,
  onChange,
}: {
  label: string;
  hint: string;
  value: string;
  onChange: (url: string) => void;
}) {
  const [uploading, setUploading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const fileRef = useRef<HTMLInputElement>(null);

  const upload = async (file: File) => {
    setUploading(true);
    setError(null);
    try {
      const fd = new FormData();
      fd.append("file", file);
      const res = await fetch("/api/admin/upload", { method: "POST", body: fd });
      const d = await res.json();
      if (!res.ok) { setError(d.error ?? "Erreur upload"); return; }
      onChange(d.url);
    } finally {
      setUploading(false);
    }
  };

  return (
    <div>
      <p className="text-xs font-medium mb-2" style={{ color: "#8E8E93" }}>{label}</p>
      {value ? (
        <div className="rounded-xl border overflow-hidden" style={{ borderColor: "#E5E5EA" }}>
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src={value} alt="" className="w-full block object-cover" style={{ maxHeight: "80px", objectPosition: "center" }} />
          <div className="flex items-center justify-between px-3 py-2" style={{ background: "#F8F9FA" }}>
            <span className="text-[11px] truncate max-w-[200px]" style={{ color: "#AEAEB2" }}>{value.split("/").pop()}</span>
            <button
              onClick={() => onChange("")}
              className="flex items-center gap-1 text-[11px] font-medium rounded-lg px-2 py-1 hover:bg-gray-200 transition-colors"
              style={{ color: "#8E8E93" }}
            >
              <X className="h-3 w-3" /> Supprimer
            </button>
          </div>
        </div>
      ) : (
        <button
          onClick={() => fileRef.current?.click()}
          disabled={uploading}
          className="w-full flex items-center justify-center gap-2 rounded-xl py-3 border-2 border-dashed text-sm font-medium transition-colors hover:bg-gray-50 disabled:opacity-50"
          style={{ borderColor: "#E5E5EA", color: "#8E8E93" }}
        >
          <Upload className="h-4 w-4" />
          {uploading ? "Envoi…" : "Choisir un fichier"}
        </button>
      )}
      {error && <p className="mt-1 text-[11px] text-red-500">{error}</p>}
      <p className="mt-1 text-[11px]" style={{ color: "#AEAEB2" }}>{hint}</p>
      <input
        ref={fileRef}
        type="file"
        accept="image/png,image/jpeg,image/webp,image/svg+xml"
        className="hidden"
        onChange={e => { const f = e.target.files?.[0]; if (f) upload(f); e.target.value = ""; }}
      />
    </div>
  );
}

export function EmailTemplateSettings({ shopName, initial }: Props) {
  const [bgColor,    setBgColor]    = useState(initial.headerBgColor  ?? "#5865F2");
  const [logoUrl,    setLogoUrl]    = useState(initial.headerLogoUrl  ?? "");
  const [bannerUrl,  setBannerUrl]  = useState(initial.headerBannerUrl ?? "");
  const [saved,      setSaved]      = useState(false);
  const [error,      setError]      = useState<string | null>(null);
  const [isPending,  startTransition] = useTransition();

  const save = () => {
    setError(null);
    startTransition(async () => {
      const res = await fetch("/api/admin/shop-settings", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          emailHeaderBgColor:   bgColor    || null,
          emailHeaderLogoUrl:   logoUrl    || null,
          emailHeaderBannerUrl: bannerUrl  || null,
        }),
      });
      if (!res.ok) { const d = await res.json(); setError(d.error ?? "Erreur"); return; }
      setSaved(true);
      setTimeout(() => setSaved(false), 2500);
    });
  };

  const T = { textTer: "#8E8E93", textQ: "#AEAEB2", accent: "#5865F2" };

  return (
    <div className="space-y-6">
      <div className="grid gap-6 lg:grid-cols-2">

        {/* Formulaire */}
        <div className="space-y-5">

          {/* Bannière */}
          <UploadField
            label="Bannière (pleine largeur, recommandé 1200×400 px)"
            hint="Si une bannière est uploadée, elle remplace la couleur + logo dans l'en-tête email."
            value={bannerUrl}
            onChange={url => { setBannerUrl(url); setSaved(false); }}
          />

          {/* Séparateur */}
          {!bannerUrl && (
            <>
              <div className="flex items-center gap-3">
                <div className="flex-1 h-px" style={{ background: "#E5E5EA" }} />
                <span className="text-[11px]" style={{ color: T.textQ }}>ou sans bannière</span>
                <div className="flex-1 h-px" style={{ background: "#E5E5EA" }} />
              </div>

              {/* Couleur */}
              <div>
                <p className="text-xs font-medium mb-2" style={{ color: T.textTer }}>Couleur de la bannière</p>
                <div className="flex items-center gap-2">
                  <input
                    type="color"
                    value={bgColor}
                    onChange={e => { setBgColor(e.target.value); setSaved(false); }}
                    className="h-9 w-9 shrink-0 cursor-pointer rounded-lg border p-0.5"
                    style={{ borderColor: "#E5E5EA" }}
                  />
                  <input
                    type="text"
                    value={bgColor}
                    onChange={e => { setBgColor(e.target.value); setSaved(false); }}
                    className="flex-1 rounded-xl px-3 py-2 text-sm font-mono outline-none border"
                    style={{ borderColor: "#E5E5EA", color: "#1C1C1E" }}
                  />
                </div>
              </div>

              {/* Logo */}
              <UploadField
                label="Logo (PNG fond transparent recommandé)"
                hint="Affiché centré dans la bannière colorée. Si vide, le nom de la boutique s'affiche."
                value={logoUrl}
                onChange={url => { setLogoUrl(url); setSaved(false); }}
              />
            </>
          )}

          {error && <p className="text-xs text-red-500">{error}</p>}

          <button
            onClick={save}
            disabled={isPending}
            className="w-full rounded-xl py-2.5 text-sm font-semibold transition-all disabled:opacity-40"
            style={
              saved
                ? { background: "#F0FDF4", border: "1px solid #BBF7D0", color: "#16A34A" }
                : { background: T.accent, color: "#FFFFFF" }
            }
          >
            {isPending ? "Enregistrement…" : saved ? "Enregistré ✓" : "Enregistrer"}
          </button>
        </div>

        {/* Aperçu */}
        <div>
          <p className="text-[10px] font-semibold uppercase tracking-widest mb-3" style={{ color: T.textQ }}>
            Aperçu email
          </p>
          <div className="rounded-2xl overflow-hidden border" style={{ borderColor: "#E5E5EA" }}>

            {bannerUrl ? (
              <>
                {/* Bannière pleine largeur */}
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img src={bannerUrl} alt={shopName} style={{ display: "block", width: "100%" }} />
                {/* Bandeau action */}
                <div style={{ background: bgColor || "#5865F2", padding: "10px 20px" }}>
                  <p style={{ color: "#fff", fontSize: "13px", fontWeight: 800, margin: 0 }}>✅ Rendez-vous confirmé</p>
                </div>
              </>
            ) : (
              /* En-tête couleur + logo */
              <div
                style={{ background: bgColor || "#5865F2", padding: logoUrl ? "16px 20px" : "20px 20px", minHeight: "64px" }}
                className="flex items-center"
              >
                {logoUrl ? (
                  // eslint-disable-next-line @next/next/no-img-element
                  <img src={logoUrl} alt={shopName} style={{ maxHeight: "40px", maxWidth: "150px", objectFit: "contain", display: "block" }} />
                ) : (
                  <div>
                    <p style={{ color: "#fff", fontSize: "15px", fontWeight: 800, margin: "0 0 2px" }}>✅ Rendez-vous confirmé</p>
                    <p style={{ color: "rgba(255,255,255,0.65)", fontSize: "12px", margin: 0 }}>{shopName}</p>
                  </div>
                )}
              </div>
            )}

            {/* Body simulé */}
            <div style={{ background: "#fff", padding: "16px 20px" }}>
              <p style={{ color: "#1C1C1E", fontSize: "13px", fontWeight: 700, margin: "0 0 8px" }}>Bonjour Prénom,</p>
              <div style={{ background: "#F8F9FA", borderRadius: "10px", padding: "12px 14px" }}>
                <p style={{ color: "#AEAEB2", fontSize: "10px", fontWeight: 700, textTransform: "uppercase", letterSpacing: "0.08em", margin: "0 0 4px" }}>Votre rendez-vous</p>
                <p style={{ color: "#1C1C1E", fontSize: "14px", fontWeight: 800, margin: "0 0 2px" }}>Mardi 3 juin à 14h30</p>
                <p style={{ color: "#8E8E93", fontSize: "11px", margin: 0 }}>Durée estimée : 1h30</p>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
