"use client";

import { useState, useRef } from "react";
import { Upload, X } from "lucide-react";

interface Props {
  initial: string | null;
}

export function PlatformLogoForm({ initial }: Props) {
  const [logoUrl, setLogoUrl] = useState(initial ?? "");
  const [logoTs, setLogoTs]   = useState(Date.now());
  const [uploading, setUploading] = useState(false);
  const [saving, setSaving] = useState(false);
  const [saved, setSaved] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const fileRef = useRef<HTMLInputElement>(null);

  const uploadLogo = async (file: File) => {
    setUploading(true);
    setError(null);
    try {
      const fd = new FormData();
      fd.append("file", file);
      const res = await fetch("/api/supergestion59/platform/upload-logo", { method: "POST", body: fd });
      const d = await res.json();
      if (!res.ok) { setError(d.error ?? "Erreur upload"); return; }
      setLogoUrl(d.url);
      setLogoTs(Date.now());
      setSaved(false);
    } finally {
      setUploading(false);
    }
  };

  const removeLogo = async () => {
    setError(null);
    setSaving(true);
    try {
      const res = await fetch("/api/supergestion59/platform", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ recurrence_logo_url: null }),
      });
      if (!res.ok) { const d = await res.json(); setError(d.error ?? "Erreur"); return; }
      setLogoUrl("");
      setSaved(true);
      setTimeout(() => setSaved(false), 2500);
    } finally {
      setSaving(false);
    }
  };

  const labelClass = "block text-[10px] uppercase tracking-widest text-gray-500 mb-1";

  return (
    <div className="space-y-4">
      <div>
        <label className={labelClass}>Logo Récurrence (PNG recommandé, fond transparent)</label>
        {logoUrl ? (
          <div className="flex items-center gap-3">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img
              src={`${logoUrl}?v=${logoTs}`}
              alt="Logo Récurrence"
              className="rounded border border-gray-700"
              style={{ maxHeight: 48, maxWidth: 180, objectFit: "contain", background: "#1a1a2e" }}
            />
            <button
              type="button"
              onClick={() => fileRef.current?.click()}
              disabled={uploading}
              className="text-xs text-gray-500 hover:text-gray-300 transition-colors disabled:opacity-50"
            >
              {uploading ? "Envoi…" : "Changer"}
            </button>
            <button
              type="button"
              onClick={removeLogo}
              disabled={saving}
              className="rounded p-1 text-gray-500 hover:text-red-400 hover:bg-gray-800 transition-colors disabled:opacity-50"
              title="Supprimer le logo"
            >
              <X className="h-3.5 w-3.5" />
            </button>
            {saved && <span className="text-xs text-green-400">Supprimé ✓</span>}
          </div>
        ) : (
          <button
            type="button"
            onClick={() => fileRef.current?.click()}
            disabled={uploading}
            className="flex items-center gap-2 rounded border border-dashed border-gray-700 px-4 py-3 text-sm text-gray-500 hover:border-gray-500 hover:text-gray-300 transition-colors w-full justify-center disabled:opacity-50"
          >
            <Upload className="h-4 w-4 shrink-0" />
            {uploading ? "Envoi…" : "Importer le logo Récurrence"}
          </button>
        )}
        <input
          ref={fileRef}
          type="file"
          accept="image/png,image/jpeg,image/webp"
          className="hidden"
          onChange={e => { const f = e.target.files?.[0]; if (f) uploadLogo(f); e.target.value = ""; }}
        />
        <p className="mt-1.5 text-[10px] text-gray-600">
          Affiché en pied de chaque email envoyé par vos boutiques, et en bas du dashboard admin.
        </p>
      </div>

      {error && <p className="text-xs text-red-400">{error}</p>}

      {logoUrl && (
        <div>
          <p className="text-[10px] uppercase tracking-widest text-gray-500 mb-2">Aperçu footer email</p>
          <div className="inline-block rounded border border-gray-700 bg-white px-6 py-4 text-center">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img
              src={`${logoUrl}?v=${logoTs}`}
              alt="Récurrence"
              width={48}
              height={48}
              style={{ display: "block", margin: "0 auto", opacity: 0.45, maxHeight: 48, maxWidth: 180, objectFit: "contain" }}
            />
            <span style={{ display: "block", fontFamily: "Arial, sans-serif", fontSize: 9, color: "#c0bfbb", letterSpacing: "0.08em", marginTop: 4 }}>
              Propulsé par Récurrence · hooklab.eu
            </span>
          </div>
        </div>
      )}
    </div>
  );
}
