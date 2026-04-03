"use client";

import { useState, useRef, useTransition } from "react";
import { Upload, X } from "lucide-react";

interface Props {
  shopName: string;
  initial: {
    headerBgColor: string | null;
    headerLogoUrl: string | null;
  };
}

export function EmailTemplateSettings({ shopName, initial }: Props) {
  const [bgColor,  setBgColor]  = useState(initial.headerBgColor ?? "#5865F2");
  const [logoUrl,  setLogoUrl]  = useState(initial.headerLogoUrl ?? "");
  const [saved,    setSaved]    = useState(false);
  const [error,    setError]    = useState<string | null>(null);
  const [uploading, setUploading] = useState(false);
  const [isPending, startTransition] = useTransition();
  const fileRef = useRef<HTMLInputElement>(null);

  const uploadLogo = async (file: File) => {
    setUploading(true);
    setError(null);
    try {
      const fd = new FormData();
      fd.append("file", file);
      const res = await fetch("/api/admin/upload", { method: "POST", body: fd });
      const d = await res.json();
      if (!res.ok) { setError(d.error ?? "Erreur upload"); return; }
      setLogoUrl(d.url);
      setSaved(false);
    } finally {
      setUploading(false);
    }
  };

  const save = () => {
    setError(null);
    startTransition(async () => {
      const res = await fetch("/api/admin/shop-settings", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          emailHeaderBgColor: bgColor || null,
          emailHeaderLogoUrl: logoUrl || null,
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

  const T = { textTer: "#8E8E93", textQ: "#AEAEB2", accent: "#5865F2" };

  return (
    <div className="space-y-6">
      <div className="grid gap-6 lg:grid-cols-2">

        {/* Formulaire */}
        <div className="space-y-4">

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
          <div>
            <p className="text-xs font-medium mb-2" style={{ color: T.textTer }}>Logo (PNG ou SVG recommandé, fond transparent)</p>

            {logoUrl ? (
              <div className="flex items-center gap-3 rounded-xl px-3 py-2 border" style={{ borderColor: "#E5E5EA" }}>
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img src={logoUrl} alt="Logo" className="h-8 w-auto object-contain max-w-[120px]" />
                <span className="flex-1 text-xs truncate" style={{ color: T.textQ }}>{logoUrl.split("/").pop()}</span>
                <button
                  onClick={() => { setLogoUrl(""); setSaved(false); }}
                  className="shrink-0 rounded-lg p-1 hover:bg-gray-100 transition-colors"
                >
                  <X className="h-3.5 w-3.5" style={{ color: T.textTer }} />
                </button>
              </div>
            ) : (
              <button
                onClick={() => fileRef.current?.click()}
                disabled={uploading}
                className="w-full flex items-center justify-center gap-2 rounded-xl py-3 border-2 border-dashed text-sm font-medium transition-colors hover:bg-gray-50 disabled:opacity-50"
                style={{ borderColor: "#E5E5EA", color: T.textTer }}
              >
                <Upload className="h-4 w-4" />
                {uploading ? "Envoi…" : "Choisir un fichier"}
              </button>
            )}

            <input
              ref={fileRef}
              type="file"
              accept="image/png,image/svg+xml,image/jpeg,image/webp"
              className="hidden"
              onChange={e => { const f = e.target.files?.[0]; if (f) uploadLogo(f); e.target.value = ""; }}
            />
            <p className="mt-1 text-[11px]" style={{ color: T.textQ }}>
              Si vide, le nom de la boutique s'affiche à la place.
            </p>
          </div>

          {error && <p className="text-xs text-red-500">{error}</p>}

          <button
            onClick={save}
            disabled={isPending || uploading}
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
            Aperçu bannière email
          </p>
          <div className="rounded-2xl overflow-hidden border" style={{ borderColor: "#E5E5EA", maxWidth: "320px" }}>
            {/* Header simulé */}
            <div
              className="flex items-center justify-center"
              style={{ backgroundColor: bgColor || "#5865F2", padding: logoUrl ? "18px 24px" : "22px 24px", minHeight: "72px" }}
            >
              {logoUrl ? (
                // eslint-disable-next-line @next/next/no-img-element
                <img
                  src={logoUrl}
                  alt={shopName}
                  style={{ maxHeight: "48px", maxWidth: "180px", objectFit: "contain", display: "block" }}
                />
              ) : (
                <div style={{ textAlign: "left", width: "100%" }}>
                  <p style={{ color: "#FFFFFF", fontSize: "15px", fontWeight: 800, margin: "0 0 2px", letterSpacing: "-0.01em" }}>
                    ✅ Rendez-vous confirmé
                  </p>
                  <p style={{ color: "rgba(255,255,255,0.65)", fontSize: "12px", margin: 0 }}>
                    {shopName}
                  </p>
                </div>
              )}
            </div>
            {/* Body simulé */}
            <div style={{ background: "#FFFFFF", padding: "16px 20px" }}>
              <p style={{ color: "#1C1C1E", fontSize: "13px", fontWeight: 700, margin: "0 0 6px" }}>
                Bonjour Prénom,
              </p>
              <div style={{ background: "#F8F9FA", borderRadius: "10px", padding: "12px 14px" }}>
                <p style={{ color: "#AEAEB2", fontSize: "10px", fontWeight: 700, textTransform: "uppercase", letterSpacing: "0.08em", margin: "0 0 6px" }}>
                  Votre rendez-vous
                </p>
                <p style={{ color: "#1C1C1E", fontSize: "14px", fontWeight: 800, margin: "0 0 4px" }}>
                  Mardi 3 juin à 14h30
                </p>
                <p style={{ color: "#8E8E93", fontSize: "11px", margin: 0 }}>Durée estimée : 1h30</p>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
