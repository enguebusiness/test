"use client";

import { useState, useRef } from "react";

interface Props {
  initial: {
    photo_url: string | null;
    name: string | null;
    pitch: string | null;
    whatsapp: string | null;
    phone: string | null;
  };
}

export function ReferralProfileForm({ initial }: Props) {
  const [photoUrl, setPhotoUrl]     = useState(initial.photo_url ?? "");
  const [photoTs, setPhotoTs]       = useState(Date.now());
  const [name, setName]             = useState(initial.name ?? "");
  const [pitch, setPitch]           = useState(initial.pitch ?? "");
  const [whatsapp, setWhatsapp]     = useState(initial.whatsapp ?? "");
  const [phone, setPhone]           = useState(initial.phone ?? "");
  const [uploading, setUploading]   = useState(false);
  const [saving, setSaving]         = useState(false);
  const [saved, setSaved]           = useState(false);
  const [error, setError]           = useState<string | null>(null);
  const fileRef = useRef<HTMLInputElement>(null);

  const handlePhotoUpload = async (file: File) => {
    setUploading(true);
    setError(null);
    const fd = new FormData();
    fd.append("file", file);
    try {
      const res = await fetch("/api/supergestion59/platform/upload-referral-photo", { method: "POST", body: fd });
      const data = await res.json() as { url?: string; error?: string };
      if (!res.ok) { setError(data.error ?? "Erreur upload"); return; }
      if (data.url) { setPhotoUrl(data.url); setPhotoTs(Date.now()); }
    } catch {
      setError("Erreur réseau lors de l'upload");
    } finally {
      setUploading(false);
    }
  };

  const handleSave = async () => {
    setSaving(true);
    setError(null);
    try {
      const res = await fetch("/api/supergestion59/platform", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          referral_photo_url: photoUrl || null,
          referral_name:      name || null,
          referral_pitch:     pitch || null,
          referral_whatsapp:  whatsapp || null,
          referral_phone:     phone || null,
        }),
      });
      if (!res.ok) { const d = await res.json(); setError(d.error ?? "Erreur enregistrement"); return; }
      setSaved(true);
      setTimeout(() => setSaved(false), 2000);
    } catch {
      setError("Erreur réseau");
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="space-y-5">
      {/* Photo */}
      <div className="flex items-center gap-4">
        <div
          className="relative flex h-20 w-20 shrink-0 cursor-pointer items-center justify-center overflow-hidden rounded-full"
          style={{ background: "#1C1C1E", border: "2px solid #374151" }}
          onClick={() => fileRef.current?.click()}
        >
          {uploading ? (
            <div className="h-5 w-5 animate-spin rounded-full border-2 border-t-transparent border-white" />
          ) : photoUrl ? (
            <img src={`${photoUrl}?v=${photoTs}`} alt="Photo" className="h-full w-full object-cover" />
          ) : (
            <span className="text-2xl text-gray-400">📷</span>
          )}
        </div>
        <div>
          <button
            onClick={() => fileRef.current?.click()}
            className="rounded-lg px-3 py-1.5 text-xs font-medium"
            style={{ background: "#374151", color: "#D1D5DB" }}
          >
            {uploading ? "Chargement…" : "Changer la photo"}
          </button>
          <p className="mt-1 text-xs text-gray-600">Format carré recommandé · 400×400px</p>
        </div>
        <input ref={fileRef} type="file" accept="image/*" className="hidden"
          onChange={e => { const f = e.target.files?.[0]; if (f) handlePhotoUpload(f); e.target.value = ""; }} />
      </div>

      {/* Champs */}
      {[
        { label: "Ton prénom", value: name, set: setName, placeholder: "Enguerrand" },
        { label: "Pitch (1 phrase)", value: pitch, set: setPitch, placeholder: "J'aide les boutiques indépendantes à fidéliser leurs clientes sans s'occuper des emails." },
        { label: "Numéro WhatsApp (format intl.)", value: whatsapp, set: setWhatsapp, placeholder: "+33612345678" },
        { label: "Téléphone (affiché)", value: phone, set: setPhone, placeholder: "06 12 34 56 78" },
      ].map(({ label, value, set, placeholder }) => (
        <div key={label}>
          <label className="mb-1.5 block text-xs font-medium text-gray-400">{label}</label>
          <input
            value={value}
            onChange={e => set(e.target.value)}
            placeholder={placeholder}
            className="w-full rounded-lg px-3 py-2 text-sm outline-none focus:ring-1 focus:ring-indigo-500"
            style={{ background: "#111827", border: "1px solid #374151", color: "#F9FAFB" }}
          />
        </div>
      ))}

      {/* Preview link */}
      <div className="rounded-lg px-3 py-2.5" style={{ background: "#0F172A", border: "1px solid #1E293B" }}>
        <p className="text-xs text-gray-500 mb-1">Lien de partage d'une boutique</p>
        <p className="text-xs font-mono text-indigo-400">/rejoindre?ref=slug-boutique</p>
      </div>

      {error && <p className="text-xs text-red-400">{error}</p>}

      <button
        onClick={handleSave}
        disabled={saving}
        className="w-full rounded-xl py-2.5 text-sm font-semibold transition-all disabled:opacity-50"
        style={{ background: saved ? "#059669" : "#4F46E5", color: "#FFFFFF" }}
      >
        {saving ? "Enregistrement…" : saved ? "✓ Enregistré" : "Enregistrer"}
      </button>
    </div>
  );
}
