"use client";

import { useState, useTransition } from "react";
import { ImagePlus, Loader2, Check } from "lucide-react";

// ─── Types ────────────────────────────────────────────────────────────────────

interface Props {
  shopName: string;
  initial: {
    primaryColor: string | null;
    logoUrl: string | null;
    stripUrl: string | null;
  };
}

const DEMO = { firstName: "Marie", lastName: "Dupont", points: 120 };

// ─── ImageUploader ─────────────────────────────────────────────────────────────

function ImageUploader({
  value, onChange, type, label, hint, aspectClass,
}: {
  value: string; onChange: (url: string) => void;
  type: "strip" | "logo"; label: string; hint?: string; aspectClass?: string;
}) {
  const [uploading, setUploading] = useState(false);
  const [error, setError] = useState("");

  const handleFile = async (file: File) => {
    setUploading(true); setError("");
    try {
      const form = new FormData();
      form.append("file", file);
      const res = await fetch(`/api/admin/upload-template-asset?type=${type}`, { method: "POST", body: form });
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
        style={{ border: "1.5px dashed #D1D1D6", background: "#FAFAFA", minHeight: 64 }}
        onClick={() => { if (!uploading) { const i = document.createElement("input"); i.type = "file"; i.accept = "image/jpeg,image/png,image/webp"; i.onchange = e => { const f = (e.target as HTMLInputElement).files?.[0]; if (f) handleFile(f); }; i.click(); } }}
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
          <div className="flex flex-col items-center justify-center gap-1.5 py-4 px-3">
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

// ─── Apple Wallet Preview ─────────────────────────────────────────────────────

function AppleWalletPreview({ primary, logoUrl, stripUrl, shopName }: { primary: string; logoUrl: string; stripUrl: string; shopName: string }) {
  return (
    <div className="rounded-2xl overflow-hidden" style={{ background: primary, boxShadow: "0 8px 32px rgba(0,0,0,0.28)", border: "1px solid rgba(255,255,255,0.15)" }}>
      {/* Header */}
      <div className="flex items-center justify-between px-4 pt-4 pb-3">
        <div className="flex items-center gap-2.5">
          {logoUrl
            ? <img src={logoUrl} alt={shopName} className="h-10 w-10 rounded-xl object-cover" style={{ background: "rgba(255,255,255,0.2)" }} />
            : <div className="h-10 w-10 rounded-xl flex items-center justify-center text-lg font-bold text-white" style={{ background: "rgba(255,255,255,0.2)" }}>{shopName.charAt(0)}</div>
          }
          <p className="text-sm font-bold text-white leading-tight max-w-[120px] truncate">{shopName}</p>
        </div>
        <div className="text-right">
          <p className="text-[9px] font-bold uppercase tracking-widest" style={{ color: "rgba(255,255,255,0.65)" }}>CRÉDITS</p>
          <p className="text-2xl font-bold text-white leading-none">{DEMO.points}</p>
        </div>
      </div>
      {/* Strip */}
      {stripUrl ? (
        <div className="w-full overflow-hidden" style={{ height: 120 }}>
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src={stripUrl} alt="" className="w-full h-full object-cover" />
        </div>
      ) : (
        <div className="w-full flex items-center justify-center" style={{ height: 80, background: "rgba(0,0,0,0.15)" }}>
          <p className="text-[10px]" style={{ color: "rgba(255,255,255,0.4)" }}>Bannière (1125 × 432 px)</p>
        </div>
      )}
      {/* Fields */}
      <div className="flex items-start justify-between px-4 pt-3 pb-2">
        <div>
          <p className="text-[9px] font-bold uppercase tracking-widest" style={{ color: "rgba(255,255,255,0.55)" }}>{DEMO.firstName}</p>
          <p className="text-xl font-bold text-white">{DEMO.lastName.toUpperCase()}</p>
        </div>
        <div className="text-right">
          <p className="text-[9px] font-bold uppercase tracking-widest" style={{ color: "rgba(255,255,255,0.55)" }}>FIDÉLITÉ</p>
          <p className="text-sm font-bold text-white">Carte fidélité</p>
        </div>
      </div>
      {/* Barcode */}
      <div className="mx-4 mb-4 mt-2 rounded-xl px-4 py-3 text-center" style={{ background: "#FFFFFF" }}>
        <div className="flex items-end justify-center gap-px h-8 mb-1">
          {Array.from({ length: 44 }).map((_, i) => {
            const h = [80, 100, 60, 100, 40, 100, 80, 60, 100, 80][i % 10];
            return <div key={i} style={{ width: i % 3 === 0 ? 3 : 1.5, height: `${h}%`, background: "#1C1C1E", borderRadius: 1 }} />;
          })}
        </div>
        <p className="text-[9px] font-mono mt-0.5" style={{ color: "#8E8E93" }}>1720129284875</p>
      </div>
    </div>
  );
}

// ─── Google Wallet Preview ────────────────────────────────────────────────────

function GoogleWalletPreview({ primary, logoUrl, stripUrl, shopName }: { primary: string; logoUrl: string; stripUrl: string; shopName: string }) {
  return (
    <div className="rounded-2xl overflow-hidden" style={{ background: "#FFFFFF", border: `1.5px solid ${primary}`, boxShadow: "0 4px 16px rgba(0,0,0,0.12)" }}>
      <div className="flex items-center gap-3 px-4 py-3" style={{ background: primary }}>
        {logoUrl
          ? <img src={logoUrl} alt={shopName} className="h-8 w-8 rounded-lg object-cover" style={{ background: "rgba(255,255,255,0.2)" }} />
          : <div className="h-8 w-8 rounded-lg flex items-center justify-center text-sm font-bold text-white" style={{ background: "rgba(255,255,255,0.2)" }}>{shopName.charAt(0)}</div>
        }
        <p className="text-sm font-bold text-white truncate flex-1">{shopName}</p>
        <p className="text-[9px] font-medium" style={{ color: "rgba(255,255,255,0.75)" }}>Google Wallet</p>
      </div>
      {stripUrl && (
        <div className="w-full overflow-hidden" style={{ height: 90 }}>
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src={stripUrl} alt="" className="w-full h-full object-cover" />
        </div>
      )}
      <div className="px-4 pt-3 pb-2">
        <p className="text-[9px] font-bold uppercase tracking-widest" style={{ color: "#8E8E93" }}>SOLDE DE POINTS</p>
        <p className="text-3xl font-bold mt-0.5" style={{ color: primary }}>{DEMO.points} pts</p>
      </div>
      <div className="mx-4 mb-4 rounded-xl px-4 py-3 text-center" style={{ background: "#F8F9FA" }}>
        <div className="flex items-end justify-center gap-px h-7">
          {Array.from({ length: 40 }).map((_, i) => {
            const h = [80, 100, 60, 100, 40, 100, 80, 60][i % 8];
            return <div key={i} style={{ width: i % 3 === 0 ? 2.5 : 1.5, height: `${h}%`, background: "#1C1C1E", borderRadius: 1 }} />;
          })}
        </div>
        <p className="text-[9px] font-mono mt-0.5" style={{ color: "#8E8E93" }}>1720129284875</p>
      </div>
    </div>
  );
}

// ─── Main component ───────────────────────────────────────────────────────────

export function WalletCardSettings({ shopName, initial }: Props) {
  const [primaryColor, setPrimaryColor] = useState(initial.primaryColor ?? "#5865F2");
  const [logoUrl,      setLogoUrl]      = useState(initial.logoUrl      ?? "");
  const [stripUrl,     setStripUrl]     = useState(initial.stripUrl     ?? "");
  const [previewTab,   setPreviewTab]   = useState<"apple" | "google">("apple");
  const [saved,        setSaved]        = useState(false);
  const [error,        setError]        = useState<string | null>(null);
  const [isPending,    startTransition] = useTransition();

  const save = () => {
    setError(null);
    startTransition(async () => {
      const res = await fetch("/api/admin/shop-settings", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          walletPrimaryColor: primaryColor || null,
          walletLogoUrl:      logoUrl      || null,
          walletStripUrl:     stripUrl     || null,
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

        {/* Couleur primaire */}
        <div>
          <label className="text-xs font-medium" style={{ color: T.textTer }}>Couleur de la carte</label>
          <div className="flex items-center gap-2 mt-1">
            <input type="color" value={primaryColor}
              onChange={e => { setPrimaryColor(e.target.value); setSaved(false); }}
              className="h-9 w-9 shrink-0 rounded-xl cursor-pointer border p-0.5"
              style={{ borderColor: "#E5E5EA" }} />
            <input type="text" value={primaryColor}
              onChange={e => { setPrimaryColor(e.target.value); setSaved(false); }}
              className="flex-1 rounded-xl px-3 py-2 text-sm font-mono outline-none border"
              style={{ borderColor: "#E5E5EA", color: "#1C1C1E" }}
              placeholder="#5865F2" maxLength={7} />
          </div>
        </div>

        {/* Logo */}
        <ImageUploader
          value={logoUrl}
          onChange={url => { setLogoUrl(url); setSaved(false); }}
          type="logo"
          label="Logo boutique"
          hint="PNG fond transparent recommandé · affiché dans le coin supérieur gauche"
          aspectClass="h-16"
        />

        {/* Strip */}
        <ImageUploader
          value={stripUrl}
          onChange={url => { setStripUrl(url); setSaved(false); }}
          type="strip"
          label="Bannière carte (strip)"
          hint="Apple Wallet : 1125 × 432 px · remplace le fond coloré de la carte"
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
      <div className="space-y-3">
        <div className="flex gap-1 p-1 rounded-xl" style={{ background: "#F2F2F7" }}>
          {(["apple", "google"] as const).map(tab => (
            <button key={tab} onClick={() => setPreviewTab(tab)}
              className="flex-1 rounded-lg py-1.5 text-xs font-semibold transition-all"
              style={previewTab === tab
                ? { background: "#FFFFFF", color: "#1C1C1E", boxShadow: "0 1px 3px rgba(0,0,0,0.12)" }
                : { background: "transparent", color: "#8E8E93" }}>
              {tab === "apple" ? "🍎 Apple Wallet" : "🤖 Google Wallet"}
            </button>
          ))}
        </div>
        {previewTab === "apple"
          ? <AppleWalletPreview primary={primaryColor} logoUrl={logoUrl} stripUrl={stripUrl} shopName={shopName} />
          : <GoogleWalletPreview primary={primaryColor} logoUrl={logoUrl} stripUrl={stripUrl} shopName={shopName} />
        }
      </div>

    </div>
  );
}
