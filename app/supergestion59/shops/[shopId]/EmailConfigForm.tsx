"use client";

import { useState, useTransition, useRef } from "react";
import { Upload, X } from "lucide-react";

interface Props {
  shopId: string;
  shopName: string;
  initial: {
    headerBgColor: string;
    headerLogoUrl: string | null;
  };
}

export function EmailConfigForm({ shopId, shopName, initial }: Props) {
  const [headerBgColor, setHeaderBgColor] = useState(initial.headerBgColor);
  const [headerLogoUrl, setHeaderLogoUrl] = useState(initial.headerLogoUrl ?? "");
  const [saved, setSaved] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [isPending, startTransition] = useTransition();
  const [uploading, setUploading] = useState(false);
  const fileRef = useRef<HTMLInputElement>(null);

  const uploadLogo = async (file: File) => {
    setUploading(true);
    setError(null);
    try {
      const fd = new FormData();
      fd.append("file", file);
      const res = await fetch(`/api/supergestion59/shops/${shopId}/upload-logo`, { method: "POST", body: fd });
      const d = await res.json();
      if (!res.ok) { setError(d.error ?? "Erreur upload"); return; }
      setHeaderLogoUrl(d.url);
      setSaved(false);
    } finally {
      setUploading(false);
    }
  };

  const save = () => {
    setError(null);
    startTransition(async () => {
      const res = await fetch(`/api/supergestion59/shops/${shopId}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          email_header_bg_color: headerBgColor || null,
          email_header_logo_url: headerLogoUrl || null,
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
          <div>
            <label className={labelClass}>Couleur de fond de l'en-tête</label>
            <div className="flex items-center gap-2">
              <input
                type="color"
                value={headerBgColor}
                onChange={(e) => { setHeaderBgColor(e.target.value); setSaved(false); }}
                className="h-8 w-8 shrink-0 cursor-pointer rounded border border-gray-700 bg-transparent p-0.5"
              />
              <input
                type="text"
                value={headerBgColor}
                onChange={(e) => { setHeaderBgColor(e.target.value); setSaved(false); }}
                className="flex-1 min-w-0 rounded px-2 py-1.5 text-xs outline-none bg-gray-800 border border-gray-700 text-gray-300 font-mono"
              />
            </div>
          </div>
          <div>
            <label className={labelClass}>Logo (PNG recommandé, 400×130 max)</label>
            {headerLogoUrl ? (
              <div className="flex items-center gap-2">
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img
                  src={headerLogoUrl}
                  alt="Logo"
                  className="rounded border border-gray-700"
                  style={{ maxHeight: 40, maxWidth: 160, objectFit: "contain", background: headerBgColor }}
                />
                <button
                  type="button"
                  onClick={() => { setHeaderLogoUrl(""); setSaved(false); }}
                  className="rounded p-1 text-gray-500 hover:text-red-400 hover:bg-gray-800 transition-colors"
                  title="Supprimer le logo"
                >
                  <X className="h-3.5 w-3.5" />
                </button>
                <button
                  type="button"
                  onClick={() => fileRef.current?.click()}
                  className="text-xs text-gray-500 hover:text-gray-300 transition-colors"
                >
                  Changer
                </button>
              </div>
            ) : (
              <button
                type="button"
                onClick={() => fileRef.current?.click()}
                disabled={uploading}
                className="flex items-center gap-2 rounded border border-dashed border-gray-700 px-4 py-3 text-sm text-gray-500 hover:border-gray-500 hover:text-gray-300 transition-colors w-full justify-center disabled:opacity-50"
              >
                <Upload className="h-4 w-4 shrink-0" />
                {uploading ? "Envoi…" : "Importer un logo"}
              </button>
            )}
            <input
              ref={fileRef}
              type="file"
              accept="image/png,image/jpeg,image/webp"
              className="hidden"
              onChange={e => { const f = e.target.files?.[0]; if (f) uploadLogo(f); e.target.value = ""; }}
            />
            <p className="mt-1 text-[10px] text-gray-600">
              Si vide, le nom de la boutique s'affiche à la place.
            </p>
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
            {isPending ? "Enregistrement…" : saved ? "Enregistré ✓" : "Enregistrer"}
          </button>
        </div>

        {/* Preview */}
        <div>
          <p className="text-[10px] uppercase tracking-widest text-gray-500 mb-3">Aperçu en-tête</p>
          <div
            className="rounded overflow-hidden"
            style={{ border: "1px solid #374151", maxWidth: "360px" }}
          >
            <div
              className="flex items-center justify-center"
              style={{ backgroundColor: headerBgColor, padding: "20px 28px", minHeight: "72px" }}
            >
              {headerLogoUrl ? (
                // eslint-disable-next-line @next/next/no-img-element
                <img
                  src={headerLogoUrl}
                  alt={shopName}
                  style={{ maxHeight: "48px", maxWidth: "200px", objectFit: "contain", display: "block" }}
                />
              ) : (
                <span
                  style={{
                    color: "#e8c547",
                    fontSize: "16px",
                    fontWeight: 600,
                    letterSpacing: "0.05em",
                    textTransform: "uppercase",
                  }}
                >
                  {shopName}
                </span>
              )}
            </div>
            <div style={{ background: "#fff", padding: "16px 20px" }}>
              <p style={{ color: "#1a1a2e", fontSize: "13px", fontWeight: 600, margin: "0 0 4px" }}>
                Félicitations, Prénom !
              </p>
              <p style={{ color: "#444", fontSize: "12px", margin: 0, lineHeight: 1.5 }}>
                Pour vous remercier de votre fidélité, nous vous offrons seulement pour vous :
              </p>
            </div>
          </div>
          <p className="mt-2 text-[10px] text-gray-600">
            L'expéditeur apparaîtra comme &quot;{shopName}&quot; dans la boîte mail.
          </p>
        </div>
      </div>
    </div>
  );
}
