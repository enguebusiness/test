"use client";

import { useState, useRef } from "react";
import {
  X, Check, Send, ChevronDown, ChevronRight,
  Palette, AlignLeft, MousePointer, BarChart2,
  Layout, ImagePlus, Loader2,
} from "lucide-react";
import { BlockEmailEditor, BlockEmailPreview, BLOCK_DEFAULTS, genBlockId, type Block } from "./BlockEmailEditor";

// ─── Types ────────────────────────────────────────────────────────────────────

interface TemplateField {
  key: string;
  label: string;
  type: "text" | "number" | "textarea" | "select";
  placeholder?: string;
  options?: { value: string; label: string }[];
  hint?: string;
}

export interface LoyaltyTier {
  id: string;
  name: string;
  points_cost: number;
}

export interface TemplateConfig {
  id: string;
  name: string;
  icon: string;
  category: "email" | "wallet";
  trigger: string;
  description: string;
  // Content
  subject: string;
  message: string;
  shortMessage: string;
  offerValue: string;
  offerValidityDays: string;
  delayHours: string;
  ctaLabel: string;
  active: boolean;
  fields: TemplateField[];
  // Theme
  primaryColor?: string;
  logoUrl?: string;
  // Blocks
  headerEnabled?: boolean;
  headerTitle?: string;
  bodyEnabled?: boolean;
  ctaEnabled?: boolean;
  ctaUrl?: string;
  ctaBorderRadius?: string;
  // Images
  stripUrl?: string;   // Apple Wallet strip (bannière)
  bannerUrl?: string;  // Email bannière
  // Tiers
  tiersEnabled?: boolean;
  // Block-based email builder
  emailMode?: "classic" | "blocks";
  blocks?: import("./BlockEmailEditor").Block[];
  // Filtre mode fidélité : masquer ce template si le mode ne correspond pas
  loyaltyOnly?: "points" | "visits";
}

// ─── Constants ────────────────────────────────────────────────────────────────

const DEFAULTS = {
  primaryColor: "#5865F2",
  logoUrl: "",
  headerEnabled: true,
  headerTitle: "",
  bodyEnabled: true,
  ctaEnabled: true,
  ctaUrl: "",
  ctaBorderRadius: "8",
  stripUrl: "",
  bannerUrl: "",
  tiersEnabled: false,
};

const VARIABLES = [
  { tag: "{firstName}", label: "Prénom" },
  { tag: "{petName}", label: "Animal" },
  { tag: "{shopName}", label: "Boutique" },
  { tag: "{points}", label: "Points" },
  { tag: "{reward}", label: "Récompense" },
  { tag: "{daysSince}", label: "Jours d'inactivité" },
];

const DEMO = {
  firstName: "Marie",
  lastName: "Dupont",
  petName: "Luna",
  points: 120,
};

type PreviewTab = "email" | "notifications";

// ─── Helpers ─────────────────────────────────────────────────────────────────

function injectVars(text: string, shopName: string): string {
  return text
    .replace(/\{firstName\}/g, DEMO.firstName)
    .replace(/\{petName\}/g, DEMO.petName)
    .replace(/\{shopName\}/g, shopName)
    .replace(/\{points\}/g, String(DEMO.points))
    .replace(/\{reward\}/g, "Shampooing offert")
    .replace(/\{daysSince\}/g, "45");
}

function unicodeBar(current: number, next: number, width = 8): string {
  if (next <= 0) return "■".repeat(width);
  const filled = Math.min(Math.round((current / next) * width), width);
  return "■".repeat(filled) + "□".repeat(width - filled);
}

// ─── ImageUploader ────────────────────────────────────────────────────────────

function ImageUploader({
  value,
  onChange,
  type,
  label,
  hint,
  aspectClass,
}: {
  value: string;
  onChange: (url: string) => void;
  type: "strip" | "banner" | "logo";
  label: string;
  hint?: string;
  aspectClass?: string;
}) {
  const inputRef = useRef<HTMLInputElement>(null);
  const [uploading, setUploading] = useState(false);
  const [error, setError] = useState("");

  const handleFile = async (file: File) => {
    setUploading(true);
    setError("");
    try {
      const form = new FormData();
      form.append("file", file);
      const res = await fetch(`/api/admin/upload-template-asset?type=${type}`, {
        method: "POST",
        body: form,
      });
      const data = await res.json() as { url?: string; error?: string };
      if (!res.ok || !data.url) throw new Error(data.error ?? "Upload échoué");
      onChange(data.url);
    } catch (e) {
      setError(e instanceof Error ? e.message : "Erreur upload");
    } finally {
      setUploading(false);
    }
  };

  return (
    <div>
      <label className="text-xs font-medium" style={{ color: "#8E8E93" }}>{label}</label>
      <div
        className={`relative mt-1 overflow-hidden rounded-xl cursor-pointer group ${aspectClass ?? ""}`}
        style={{ border: "1.5px dashed #D1D1D6", background: "#FAFAFA", minHeight: 64 }}
        onClick={() => !uploading && inputRef.current?.click()}
      >
        {value ? (
          <>
            <img src={value} alt="" className="w-full h-full object-cover" />
            <div className="absolute inset-0 flex items-center justify-center opacity-0 group-hover:opacity-100 transition-opacity" style={{ background: "rgba(0,0,0,0.4)" }}>
              <ImagePlus className="h-5 w-5 text-white" />
            </div>
          </>
        ) : (
          <div className="flex flex-col items-center justify-center gap-1.5 py-4 px-3">
            {uploading
              ? <Loader2 className="h-5 w-5 animate-spin" style={{ color: "#8E8E93" }} />
              : <ImagePlus className="h-5 w-5" style={{ color: "#C7C7CC" }} />
            }
            <p className="text-[10px] text-center" style={{ color: "#AEAEB2" }}>
              {uploading ? "Envoi en cours…" : "Cliquer pour importer"}
            </p>
          </div>
        )}
        <input
          ref={inputRef}
          type="file"
          accept="image/jpeg,image/png,image/webp"
          className="sr-only"
          onChange={e => { const f = e.target.files?.[0]; if (f) handleFile(f); }}
        />
      </div>
      {value && (
        <button
          onClick={() => onChange("")}
          className="mt-1 text-[10px]"
          style={{ color: "#FF3B30" }}
        >
          Supprimer
        </button>
      )}
      {error && <p className="mt-1 text-[10px]" style={{ color: "#FF3B30" }}>{error}</p>}
      {hint && !error && <p className="mt-1 text-[10px]" style={{ color: "#AEAEB2" }}>{hint}</p>}
    </div>
  );
}

// ─── Toggle ───────────────────────────────────────────────────────────────────

function Toggle({ value, onChange }: { value: boolean; onChange: (v: boolean) => void }) {
  return (
    <button
      role="switch"
      aria-checked={value}
      onClick={() => onChange(!value)}
      className="relative inline-flex h-5 w-9 items-center rounded-full transition-colors shrink-0"
      style={{ background: value ? "#34C759" : "#D1D1D6" }}
    >
      <span
        className="inline-block h-4 w-4 rounded-full bg-white shadow transition-transform"
        style={{ transform: value ? "translateX(18px)" : "translateX(2px)" }}
      />
    </button>
  );
}

// ─── Section header ───────────────────────────────────────────────────────────

function SectionToggle({ id, open, icon: Icon, label, onToggle }: {
  id: string; open: boolean; icon: React.ElementType; label: string; onToggle: () => void;
}) {
  return (
    <button
      onClick={onToggle}
      className="w-full flex items-center justify-between py-3 px-1 text-left"
      style={{ borderBottom: open ? "none" : "1px solid #F2F2F7" }}
      aria-expanded={open}
      aria-controls={`section-${id}`}
    >
      <div className="flex items-center gap-2.5">
        <div className="flex h-6 w-6 items-center justify-center rounded-md" style={{ background: "#EEF0FF" }}>
          <Icon className="h-3.5 w-3.5" style={{ color: "#5865F2" }} />
        </div>
        <span className="text-sm font-semibold" style={{ color: "#1C1C1E" }}>{label}</span>
      </div>
      {open
        ? <ChevronDown className="h-4 w-4" style={{ color: "#8E8E93" }} />
        : <ChevronRight className="h-4 w-4" style={{ color: "#8E8E93" }} />
      }
    </button>
  );
}

// ─── Email Preview ─────────────────────────────────────────────────────────────

function EmailPreview({ t, shopName, shopTiers }: { t: TemplateConfig; shopName: string; shopTiers: LoyaltyTier[] }) {
  const primary = t.primaryColor ?? DEFAULTS.primaryColor;
  const radius = `${t.ctaBorderRadius ?? DEFAULTS.ctaBorderRadius}px`;
  const pts = DEMO.points;

  const sorted = [...shopTiers].sort((a, b) => a.points_cost - b.points_cost);
  const unlockedTier = [...sorted].reverse().find(r => r.points_cost <= pts);
  const nextTier = sorted.find(r => r.points_cost > pts);
  const bar = nextTier ? unicodeBar(pts, nextTier.points_cost) : "■■■■■■■■";
  const ptsToNext = nextTier ? nextTier.points_cost - pts : 0;

  const bodyText = injectVars(t.message || "Votre message apparaîtra ici...", shopName);

  return (
    <div className="rounded-2xl overflow-hidden text-left" style={{ background: "#FFFFFF", border: "1px solid #E5E5EA" }}>

      {/* Inbox top bar */}
      <div className="px-3 py-2 flex items-center gap-2" style={{ background: "#F8F9FA", borderBottom: "1px solid #E5E5EA" }}>
        <div className="h-2 w-2 rounded-full" style={{ background: "#FF5F57" }} />
        <div className="h-2 w-2 rounded-full" style={{ background: "#FFBD2E" }} />
        <div className="h-2 w-2 rounded-full" style={{ background: "#28C840" }} />
        <span className="ml-2 text-[10px] truncate flex-1" style={{ color: "#8E8E93" }}>
          {injectVars(t.subject || t.name, shopName)}
        </span>
      </div>

      {/* Email banner image */}
      {t.bannerUrl && (
        <div className="w-full" style={{ maxHeight: 120, overflow: "hidden" }}>
          <img src={t.bannerUrl} alt="" className="w-full object-cover" style={{ maxHeight: 120 }} />
        </div>
      )}

      {/* Header band */}
      {(t.headerEnabled ?? DEFAULTS.headerEnabled) && (
        <div
          className="px-4 py-4 flex flex-col items-center gap-2"
          style={{ background: t.bannerUrl ? "transparent" : primary }}
        >
          {t.logoUrl && (
            <img src={t.logoUrl} alt={shopName} className="h-8 object-contain" />
          )}
          {!t.bannerUrl && (
            <p className="text-sm font-bold text-center text-white">
              {injectVars(t.headerTitle || shopName, shopName)}
            </p>
          )}
        </div>
      )}

      {/* Body */}
      {(t.bodyEnabled ?? DEFAULTS.bodyEnabled) && (
        <div className="px-4 pt-3 space-y-2">
          <p className="text-sm font-bold" style={{ color: "#1C1C1E" }}>Bonjour {DEMO.firstName} !</p>
          <p className="text-xs leading-relaxed whitespace-pre-line" style={{ color: "#48484A" }}>{bodyText}</p>
        </div>
      )}

      {/* Offer badge */}
      {t.offerValue && (
        <div className="mx-4 mt-3 rounded-xl px-3 py-2.5" style={{ background: "#F0FDF4", border: "1px solid #BBF7D0" }}>
          <p className="text-xs font-semibold" style={{ color: "#15803D" }}>
            🎁 {t.offerValue}{t.offerValidityDays ? ` · Valable ${t.offerValidityDays} jours` : ""}
          </p>
        </div>
      )}

      {/* Unlocked reward */}
      {unlockedTier && (
        <div className="mx-4 mt-2 rounded-xl px-3 py-2.5" style={{ background: "#FFFBEB", border: "1px solid #FDE68A" }}>
          <p className="text-xs font-semibold" style={{ color: "#92400E" }}>
            ✅ {unlockedTier.name} DISPONIBLE
          </p>
        </div>
      )}

      {/* CTA */}
      {(t.ctaEnabled ?? DEFAULTS.ctaEnabled) && t.ctaLabel && (
        <div className="px-4 pt-3">
          <div
            className="py-3 text-center text-xs font-bold text-white"
            style={{ background: primary, borderRadius: radius }}
          >
            {t.ctaLabel}
          </div>
        </div>
      )}

      {/* Tiers from shop */}
      {(t.tiersEnabled ?? false) && sorted.length > 0 && (
        <div className="px-4 pt-3">
          <p className="text-[10px] font-bold uppercase tracking-wider mb-2" style={{ color: "#8E8E93" }}>
            Programme fidélité
          </p>
          <div className="space-y-1.5">
            {sorted.map(tier => (
              <div key={tier.id} className="flex items-center justify-between">
                <span className="text-xs" style={{ color: tier.points_cost <= pts ? "#15803D" : "#1C1C1E" }}>
                  {tier.points_cost <= pts ? "✅ " : ""}{tier.name}
                </span>
                <span className="text-[10px]" style={{ color: "#8E8E93" }}>{tier.points_cost} pts</span>
              </div>
            ))}
          </div>
          {nextTier && (
            <p className="mt-2 text-[11px] font-mono" style={{ color: primary }}>
              {bar} <span className="font-sans text-[10px]" style={{ color: "#8E8E93" }}>
                {ptsToNext} pts avant «{nextTier.name}»
              </span>
            </p>
          )}
        </div>
      )}

      {/* Footer */}
      <div className="px-4 py-4 mt-2 text-center" style={{ borderTop: "1px solid #F2F2F7" }}>
        <p className="text-[10px]" style={{ color: "#AEAEB2" }}>
          {shopName} · <span style={{ textDecoration: "underline" }}>Se désabonner</span>
        </p>
      </div>
    </div>
  );
}

// ─── Apple Wallet Preview ─────────────────────────────────────────────────────

function AppleWalletPreview({ t, shopName, shopTiers }: { t: TemplateConfig; shopName: string; shopTiers: LoyaltyTier[] }) {
  const primary = t.primaryColor ?? DEFAULTS.primaryColor;
  const pts = DEMO.points;

  const sorted = [...shopTiers].sort((a, b) => a.points_cost - b.points_cost);
  const unlockedTier = [...sorted].reverse().find(r => r.points_cost <= pts);
  const nextTier = sorted.find(r => r.points_cost > pts);
  const bar = nextTier ? unicodeBar(pts, nextTier.points_cost) : "■■■■■■■■";
  const ptsToNext = nextTier ? nextTier.points_cost - pts : 0;

  return (
    <div
      className="rounded-2xl overflow-hidden"
      style={{
        background: primary,
        boxShadow: "0 8px 32px rgba(0,0,0,0.28)",
        border: "1px solid rgba(255,255,255,0.15)",
      }}
    >
      {/* Header — logo + shop name + solde */}
      <div className="flex items-center justify-between px-4 pt-4 pb-3">
        <div className="flex items-center gap-2.5">
          {t.logoUrl
            ? <img src={t.logoUrl} alt={shopName} className="h-10 w-10 rounded-xl object-cover" style={{ background: "rgba(255,255,255,0.2)" }} />
            : (
              <div className="h-10 w-10 rounded-xl flex items-center justify-center text-lg font-bold text-white" style={{ background: "rgba(255,255,255,0.2)" }}>
                {shopName.charAt(0)}
              </div>
            )
          }
          <p className="text-sm font-bold text-white leading-tight max-w-[120px] truncate">{shopName}</p>
        </div>
        <div className="text-right">
          <p className="text-[9px] font-bold uppercase tracking-widest" style={{ color: "rgba(255,255,255,0.65)" }}>CRÉDITS</p>
          <p className="text-2xl font-bold text-white leading-none">{pts}</p>
        </div>
      </div>

      {/* Strip image */}
      {t.stripUrl ? (
        <div className="w-full overflow-hidden" style={{ height: 120 }}>
          <img src={t.stripUrl} alt="" className="w-full h-full object-cover" />
        </div>
      ) : (
        <div
          className="w-full flex items-center justify-center"
          style={{ height: 80, background: "rgba(0,0,0,0.15)" }}
        >
          <p className="text-[10px]" style={{ color: "rgba(255,255,255,0.4)" }}>Bannière (1125 × 432 px)</p>
        </div>
      )}

      {/* Primary fields: name + tier */}
      <div className="flex items-start justify-between px-4 pt-3 pb-1">
        <div>
          <p className="text-[9px] font-bold uppercase tracking-widest" style={{ color: "rgba(255,255,255,0.55)" }}>{DEMO.firstName}</p>
          <p className="text-xl font-bold text-white">{DEMO.lastName.toUpperCase()}</p>
        </div>
        <div className="text-right">
          <p className="text-[9px] font-bold uppercase tracking-widest" style={{ color: "rgba(255,255,255,0.55)" }}>
            {sorted.length > 0 ? "PROGRAMME" : "FIDÉLITÉ"}
          </p>
          <p className="text-sm font-bold text-white">
            {unlockedTier ? unlockedTier.name : (nextTier ? nextTier.name : "Carte fidélité")}
          </p>
        </div>
      </div>

      {/* Progress bar */}
      {nextTier && (
        <div className="px-4 pb-2">
          <p className="text-[10px] font-mono" style={{ color: "rgba(255,255,255,0.75)" }}>
            {bar} <span className="font-sans text-[9px]" style={{ color: "rgba(255,255,255,0.5)" }}>{ptsToNext} pts avant «{nextTier.name}»</span>
          </p>
        </div>
      )}

      {/* Unlocked reward badge */}
      {unlockedTier && (
        <div className="mx-4 mb-2 rounded-xl px-3 py-2" style={{ background: "rgba(52,199,89,0.2)" }}>
          <p className="text-[11px] font-bold" style={{ color: "#34C759" }}>✅ {unlockedTier.name} DISPONIBLE</p>
        </div>
      )}

      {/* Barcode */}
      <div className="mx-4 mb-4 mt-2 rounded-xl px-4 py-4 text-center" style={{ background: "#FFFFFF" }}>
        {/* Simulated barcode */}
        <div className="flex items-end justify-center gap-px h-10 mb-1">
          {Array.from({ length: 48 }).map((_, i) => {
            const heights = [80, 100, 60, 100, 40, 100, 80, 60, 100, 80, 40, 100];
            const h = heights[i % heights.length];
            return (
              <div
                key={i}
                style={{
                  width: i % 3 === 0 ? 3 : 1.5,
                  height: `${h}%`,
                  background: "#1C1C1E",
                  borderRadius: 1,
                }}
              />
            );
          })}
        </div>
        <p className="text-[10px] font-mono mt-1" style={{ color: "#8E8E93" }}>1720129284875</p>
      </div>
    </div>
  );
}

// ─── Google Wallet Preview ────────────────────────────────────────────────────

function GoogleWalletPreview({ t, shopName, shopTiers }: { t: TemplateConfig; shopName: string; shopTiers: LoyaltyTier[] }) {
  const primary = t.primaryColor ?? DEFAULTS.primaryColor;
  const pts = DEMO.points;

  const sorted = [...shopTiers].sort((a, b) => a.points_cost - b.points_cost);
  const unlockedTier = [...sorted].reverse().find(r => r.points_cost <= pts);
  const nextTier = sorted.find(r => r.points_cost > pts);
  const bar = nextTier ? unicodeBar(pts, nextTier.points_cost) : "■■■■■■■■";
  const ptsToNext = nextTier ? nextTier.points_cost - pts : 0;

  return (
    <div
      className="rounded-2xl overflow-hidden"
      style={{ background: "#FFFFFF", border: `1.5px solid ${primary}`, boxShadow: "0 4px 16px rgba(0,0,0,0.12)" }}
    >
      {/* Header */}
      <div className="flex items-center gap-3 px-4 py-3" style={{ background: primary }}>
        {t.logoUrl
          ? <img src={t.logoUrl} alt={shopName} className="h-8 w-8 rounded-lg object-cover" style={{ background: "rgba(255,255,255,0.2)" }} />
          : (
            <div className="h-8 w-8 rounded-lg flex items-center justify-center text-sm font-bold text-white" style={{ background: "rgba(255,255,255,0.2)" }}>
              {shopName.charAt(0)}
            </div>
          )
        }
        <p className="text-sm font-bold text-white truncate flex-1">{shopName}</p>
        <p className="text-[9px] font-medium" style={{ color: "rgba(255,255,255,0.75)" }}>Google Wallet</p>
      </div>

      {/* Strip */}
      {t.stripUrl && (
        <div className="w-full overflow-hidden" style={{ height: 90 }}>
          <img src={t.stripUrl} alt="" className="w-full h-full object-cover" />
        </div>
      )}

      {/* Points */}
      <div className="px-4 pt-3 pb-1">
        <p className="text-[9px] font-bold uppercase tracking-widest" style={{ color: "#8E8E93" }}>SOLDE DE POINTS</p>
        <p className="text-3xl font-bold mt-0.5" style={{ color: primary }}>{pts} pts</p>
      </div>

      {/* Next tier + bar */}
      <div className="px-4 pb-3" style={{ borderBottom: "1px solid #F2F2F7" }}>
        {nextTier ? (
          <>
            <p className="text-[9px] font-bold uppercase tracking-widest" style={{ color: "#8E8E93" }}>PROCHAIN PALIER</p>
            <p className="text-xs font-medium mt-0.5" style={{ color: "#1C1C1E" }}>{nextTier.points_cost} pts → {nextTier.name}</p>
            <p className="text-sm font-mono mt-1" style={{ color: primary }}>
              {bar} <span className="font-sans text-[10px]" style={{ color: "#8E8E93" }}>{ptsToNext} pts</span>
            </p>
          </>
        ) : (
          <p className="text-[10px]" style={{ color: "#8E8E93" }}>Programme fidélité</p>
        )}
      </div>

      {/* Unlocked */}
      <div className="px-4 py-3">
        {unlockedTier ? (
          <div className="rounded-xl px-3 py-2" style={{ background: "#F0FDF4" }}>
            <p className="text-xs font-bold" style={{ color: "#15803D" }}>✅ {unlockedTier.name} DISPONIBLE</p>
          </div>
        ) : (
          <p className="text-[10px]" style={{ color: "#8E8E93" }}>
            {t.shortMessage ? injectVars(t.shortMessage, shopName) : `Présentez votre carte à ${shopName}`}
          </p>
        )}
      </div>

      {/* Barcode */}
      <div className="mx-4 mb-4 rounded-xl px-4 py-3 text-center" style={{ background: "#F8F9FA" }}>
        <div className="flex items-end justify-center gap-px h-8">
          {Array.from({ length: 44 }).map((_, i) => {
            const heights = [80, 100, 60, 100, 40, 100, 80, 60];
            return (
              <div key={i} style={{ width: i % 3 === 0 ? 2.5 : 1.5, height: `${heights[i % heights.length]}%`, background: "#1C1C1E", borderRadius: 1 }} />
            );
          })}
        </div>
        <p className="text-[9px] font-mono mt-1" style={{ color: "#8E8E93" }}>1720129284875</p>
      </div>
    </div>
  );
}

// ─── Notifications Preview ────────────────────────────────────────────────────

function NotificationsPreview({ title, body, shopName }: { title: string; body: string; shopName: string }) {
  const today = new Date().toLocaleDateString("fr-FR", { weekday: "long", day: "numeric", month: "long" });
  const NOTIF_ACCENT = "#5865F2";
  return (
    <div style={{ width: "100%", background: "#1C1C1E", borderRadius: 28, overflow: "hidden", boxShadow: "0 8px 40px rgba(0,0,0,0.4)", padding: "36px 16px 24px" }}>
      <div style={{ display: "flex", justifyContent: "space-between", marginBottom: 16, padding: "0 4px" }}>
        <span style={{ color: "#fff", fontSize: 12, fontWeight: 600, fontFamily: "system-ui, sans-serif" }}>9:41</span>
        <span style={{ color: "rgba(255,255,255,0.6)", fontSize: 10, fontFamily: "system-ui, sans-serif" }}>●●● 100%</span>
      </div>
      <div style={{ textAlign: "center", marginBottom: 20 }}>
        <p style={{ margin: 0, color: "#fff", fontSize: 52, fontWeight: 200, fontFamily: "system-ui, sans-serif", letterSpacing: -2, lineHeight: 1 }}>9:41</p>
        <p style={{ margin: "4px 0 0", color: "rgba(255,255,255,0.55)", fontSize: 12, fontFamily: "system-ui, sans-serif" }}>{today}</p>
      </div>
      <div style={{ background: "rgba(255,255,255,0.15)", backdropFilter: "blur(20px)", borderRadius: 14, padding: "10px 12px", border: "1px solid rgba(255,255,255,0.18)" }}>
        <div style={{ display: "flex", alignItems: "flex-start", gap: 8 }}>
          <div style={{ width: 32, height: 32, borderRadius: 8, background: NOTIF_ACCENT, display: "flex", alignItems: "center", justifyContent: "center", flexShrink: 0, fontSize: 16 }}>🎁</div>
          <div style={{ flex: 1, minWidth: 0 }}>
            <div style={{ display: "flex", justifyContent: "space-between" }}>
              <p style={{ margin: 0, fontSize: 11, fontWeight: 600, color: "#fff", fontFamily: "system-ui, sans-serif" }}>{shopName}</p>
              <p style={{ margin: 0, fontSize: 9, color: "rgba(255,255,255,0.45)", fontFamily: "system-ui, sans-serif" }}>À l&apos;instant</p>
            </div>
            <p style={{ margin: "2px 0 0", fontSize: 12, fontWeight: 600, color: "#fff", fontFamily: "system-ui, sans-serif", lineHeight: 1.3 }}>
              {title || <span style={{ color: "rgba(255,255,255,0.35)" }}>Objet de l&apos;email</span>}
            </p>
            {body && <p style={{ margin: "2px 0 0", fontSize: 11, color: "rgba(255,255,255,0.72)", fontFamily: "system-ui, sans-serif", lineHeight: 1.4 }}>{body.slice(0, 80)}</p>}
          </div>
        </div>
      </div>
      <div style={{ width: 100, height: 4, borderRadius: 2, background: "rgba(255,255,255,0.35)", margin: "20px auto 0" }} />
    </div>
  );
}

// ─── Main component ───────────────────────────────────────────────────────────

interface Props {
  template: TemplateConfig;
  shopName: string;
  shopTiers: LoyaltyTier[];
  onClose: () => void;
  onSave: (template: TemplateConfig) => Promise<void>;
  loyaltyMode?: "visits" | "points";
}

export function TemplateEditor({ template: initial, shopName: shopNameProp, shopTiers, onClose, onSave, loyaltyMode = "visits" }: Props) {
  const shopName = shopNameProp || "Ma Boutique";
  // Variables adaptées au mode fidélité
  const LOYALTY_VARIABLES = loyaltyMode === "visits"
    ? [
        { tag: "{firstName}", label: "Prénom" },
        { tag: "{shopName}", label: "Boutique" },
        { tag: "{visitCount}", label: "Nb passages" },
        { tag: "{reward}", label: "Récompense" },
        { tag: "{daysSince}", label: "Jours d'inactivité" },
      ]
    : [
        { tag: "{firstName}", label: "Prénom" },
        { tag: "{petName}", label: "Animal" },
        { tag: "{shopName}", label: "Boutique" },
        { tag: "{points}", label: "Points" },
        { tag: "{visitCount}", label: "Nb passages" },
        { tag: "{reward}", label: "Récompense" },
        { tag: "{daysSince}", label: "Jours d'inactivité" },
      ];
  const [t, setT] = useState<TemplateConfig>({ ...DEFAULTS, ...initial });
  const [isDirty, setIsDirty] = useState(false);
  const [previewTab, setPreviewTab] = useState<PreviewTab>("email");
  const [openSection, setOpenSection] = useState<string>("body");
  const [showSettings, setShowSettings] = useState(false);
  const [saving, setSaving] = useState(false);
  const [saved, setSaved] = useState(false);
  const [testing, setTesting] = useState(false);
  const [tested, setTested] = useState(false);
  const [showTestInput, setShowTestInput] = useState(false);
  const [testEmail, setTestEmail] = useState("");

  const update = (patch: Partial<TemplateConfig>) => {
    setT(prev => ({ ...prev, ...patch }));
    setSaved(false);
    setIsDirty(true);
  };

  const handleClose = () => {
    if (isDirty && !saved) {
      if (!window.confirm("Vous avez des modifications non sauvegardées. Quitter sans enregistrer ?")) return;
    }
    onClose();
  };

  const toggleSection = (id: string) => setOpenSection(prev => prev === id ? "" : id);

  const handleSave = async () => {
    setSaving(true);
    await onSave(t);
    setSaving(false);
    setSaved(true);
    setIsDirty(false);
    setTimeout(() => setSaved(false), 2500);
  };

  const handleTest = async () => {
    if (!showTestInput) { setShowTestInput(true); return; }
    if (!testEmail.trim()) return;
    setTesting(true);
    await fetch("/api/admin/test-campaign-email", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ config: t, shopTiers, sendTo: testEmail.trim() }),
    });
    setTesting(false);
    setTested(true);
    setShowTestInput(false);
    setTimeout(() => setTested(false), 3000);
  };

  const inputCls = "w-full mt-1 rounded-xl px-3 py-2 text-sm outline-none focus:ring-2 focus:ring-[#5865F2]/30";
  const inputStyle = { background: "#F8F9FA", border: "1px solid #E5E5EA", color: "#1C1C1E" };

  return (
    <div className="fixed inset-0 z-50 flex flex-col" style={{ background: "rgba(0,0,0,0.5)" }} onClick={e => { if (e.target === e.currentTarget) handleClose(); }}>
      <div className="flex flex-col flex-1 overflow-hidden m-3 rounded-3xl" style={{ background: "#FFFFFF" }}>

        {/* Top bar */}
        <div className="shrink-0 flex items-center justify-between px-5 py-3.5" style={{ borderBottom: "1px solid #F2F2F7" }}>
          <div className="flex items-center gap-3">
            <span className="text-xl">{t.icon}</span>
            <div>
              <p className="text-sm font-bold" style={{ color: "#1C1C1E" }}>{t.name}</p>
              <p className="text-xs" style={{ color: "#8E8E93" }}>{t.trigger}</p>
            </div>
          </div>
          <div className="flex items-center gap-2">
            <span className="text-xs mr-1" style={{ color: "#8E8E93" }}>{t.active ? "Actif" : "Inactif"}</span>
            <Toggle value={t.active} onChange={v => update({ active: v })} />
            <button onClick={handleClose} className="ml-2 flex h-8 w-8 items-center justify-center rounded-full" style={{ background: "#F2F2F7" }}>
              <X className="h-4 w-4" style={{ color: "#8E8E93" }} />
            </button>
          </div>
        </div>

        {/* Body */}
        <div className="flex-1 overflow-hidden flex">

          {/* Left: config */}
          <div className="w-80 xl:w-96 shrink-0 overflow-y-auto flex flex-col" style={{ borderRight: "1px solid #F2F2F7" }}>

            {/* ══ BLOCKS MODE : builder directement visible ══ */}
            {t.category === "email" && (t.emailMode ?? "classic") === "blocks" ? (
              <div className="flex flex-col flex-1 p-4 gap-3">

                {/* Mode toggle */}
                <div className="flex gap-1 p-1 rounded-xl shrink-0" style={{ background: "#F2F2F7" }}>
                  <button onClick={() => update({ emailMode: "classic" })}
                    className="flex-1 rounded-lg py-1.5 text-xs font-semibold transition-all"
                    style={{ background: "transparent", color: "#8E8E93" }}>
                    Classique
                  </button>
                  <button className="flex-1 rounded-lg py-1.5 text-xs font-semibold"
                    style={{ background: "#FFFFFF", color: "#1C1C1E", boxShadow: "0 1px 3px rgba(0,0,0,0.12)" }}>
                    ✦ Blocs
                  </button>
                </div>

                {/* Objet */}
                <div className="shrink-0">
                  <label className="text-xs font-medium" style={{ color: "#8E8E93" }}>Objet de l&apos;email</label>
                  <input type="text" value={t.subject} onChange={e => update({ subject: e.target.value })}
                    className={inputCls} style={inputStyle} placeholder="Ex: Merci pour votre visite !" />
                </div>

                {/* Block editor — prend tout l'espace */}
                <div className="flex-1 min-h-0 overflow-y-auto">
                  <BlockEmailEditor
                    blocks={t.blocks ?? [{ ...BLOCK_DEFAULTS.text, id: genBlockId() } as Block]}
                    onChange={blocks => update({ blocks })}
                  />
                </div>

                {/* Variables */}
                <div className="shrink-0 flex flex-wrap gap-1.5">
                  {LOYALTY_VARIABLES.map(v => (
                    <span key={v.tag} className="rounded-md px-1.5 py-0.5 text-[10px] font-mono font-semibold"
                      style={{ background: "#EEF0FF", color: "#5865F2" }}>
                      {v.tag}
                    </span>
                  ))}
                </div>

                {/* Paramètres discrets (couleur, logo, délai, strip, paliers) */}
                <div className="shrink-0" style={{ borderTop: "1px solid #F2F2F7" }}>
                  <button
                    onClick={() => setShowSettings(v => !v)}
                    className="w-full flex items-center justify-between py-3 text-xs font-semibold"
                    style={{ color: "#8E8E93" }}
                  >
                    <span>⚙ Paramètres</span>
                    <ChevronDown className="h-3.5 w-3.5 transition-transform" style={{ transform: showSettings ? "rotate(180deg)" : "rotate(0deg)" }} />
                  </button>
                  {showSettings && (
                    <div className="pb-3 space-y-3">
                      {/* Couleur + Logo */}
                      <div>
                        <label className="text-xs font-medium" style={{ color: "#8E8E93" }}>Couleur primaire</label>
                        <div className="flex items-center gap-2 mt-1">
                          <input type="color" value={t.primaryColor ?? DEFAULTS.primaryColor} onChange={e => update({ primaryColor: e.target.value })}
                            className="h-8 w-8 rounded-lg cursor-pointer border-0 p-0.5" style={{ background: "none" }} />
                          <input type="text" value={t.primaryColor ?? DEFAULTS.primaryColor} onChange={e => update({ primaryColor: e.target.value })}
                            className={inputCls} style={inputStyle} placeholder="#5865F2" maxLength={7} />
                        </div>
                      </div>
                      <ImageUploader value={t.logoUrl ?? ""} onChange={url => update({ logoUrl: url })} type="logo" label="Logo boutique" aspectClass="h-14" />
                      {t.stripUrl !== undefined && (
                        <ImageUploader value={t.stripUrl ?? ""} onChange={url => update({ stripUrl: url })} type="strip" label="Bannière Wallet" hint="Apple Wallet : 1125×432 px" aspectClass="h-16" />
                      )}
                      {t.delayHours !== "" && (
                        <div>
                          <label className="text-xs font-medium" style={{ color: "#8E8E93" }}>Délai d&apos;envoi</label>
                          <div className="flex items-center gap-2 mt-1">
                            <input type="number" min="0" value={t.delayHours} onChange={e => update({ delayHours: e.target.value })}
                              className="w-20 rounded-xl px-3 py-2 text-sm outline-none" style={inputStyle} />
                            <span className="text-xs" style={{ color: "#8E8E93" }}>h après le déclencheur</span>
                          </div>
                        </div>
                      )}
                      <div className="flex items-center justify-between">
                        <span className="text-xs font-medium" style={{ color: "#8E8E93" }}>Afficher les paliers</span>
                        <Toggle value={t.tiersEnabled ?? DEFAULTS.tiersEnabled} onChange={v => update({ tiersEnabled: v })} />
                      </div>
                    </div>
                  )}
                </div>
              </div>

            ) : (
              /* ══ CLASSIC MODE / WALLET : accordéon ══ */
              <div className="p-4 space-y-0.5">

              {/* Mode toggle (email seulement) */}
              {t.category === "email" && (
                <div className="flex gap-1 p-1 rounded-xl mb-2" style={{ background: "#F2F2F7" }}>
                  <button className="flex-1 rounded-lg py-1.5 text-xs font-semibold"
                    style={{ background: "#FFFFFF", color: "#1C1C1E", boxShadow: "0 1px 3px rgba(0,0,0,0.12)" }}>
                    Classique
                  </button>
                  <button onClick={() => {
                    const newBlocks = (t.blocks?.length) ? t.blocks : [
                      { type: "image" as const, id: genBlockId(), url: t.bannerUrl ?? "", alt: "Bannière", ratio: "16/9" as const, caption: "", zoom: 1, offsetX: 50, offsetY: 50 },
                      { type: "title" as const, id: genBlockId(), level: "h1" as const, text: "{shopName}", align: "center" as const, color: t.primaryColor ?? "#5865F2" },
                      { type: "text" as const, id: genBlockId(), content: `Bonjour {firstName},\n\n${t.message || "Votre message ici."}` },
                      { type: "reward_badge" as const, id: genBlockId(), text: "✅ {reward} DISPONIBLE", bgColor: "#F0FDF4", textColor: "#15803D" },
                      { type: "cta" as const, id: genBlockId(), label: t.ctaLabel || "Voir mes avantages", url: t.ctaUrl || "#", color: t.primaryColor ?? "#5865F2", radius: 8, align: "center" as const },
                    ];
                    update({ emailMode: "blocks", blocks: newBlocks });
                  }}
                    className="flex-1 rounded-lg py-1.5 text-xs font-semibold transition-all"
                    style={{ background: "transparent", color: "#8E8E93" }}>
                    ✦ Blocs
                  </button>
                </div>
              )}

              {/* ── Thème ── */}
              <SectionToggle id="theme" open={openSection === "theme"} icon={Palette} label="Thème global" onToggle={() => toggleSection("theme")} />
              {openSection === "theme" && (
                <div className="pb-4 pt-2 space-y-3" style={{ borderBottom: "1px solid #F2F2F7" }}>
                  <div>
                    <label className="text-xs font-medium" style={{ color: "#8E8E93" }}>Couleur primaire</label>
                    <div className="flex items-center gap-2 mt-1">
                      <input type="color" value={t.primaryColor ?? DEFAULTS.primaryColor} onChange={e => update({ primaryColor: e.target.value })}
                        className="h-9 w-9 rounded-xl cursor-pointer border-0 p-0.5" style={{ background: "none" }} />
                      <input type="text" value={t.primaryColor ?? DEFAULTS.primaryColor} onChange={e => update({ primaryColor: e.target.value })}
                        className={inputCls} style={inputStyle} placeholder="#5865F2" maxLength={7} />
                    </div>
                  </div>
                  <ImageUploader value={t.logoUrl ?? ""} onChange={url => update({ logoUrl: url })} type="logo" label="Logo boutique" hint="PNG/SVG transparent recommandé · max 320×160 px" aspectClass="h-16" />
                  {t.delayHours !== "" && (
                    <div>
                      <label className="text-xs font-medium" style={{ color: "#8E8E93" }}>Délai d&apos;envoi</label>
                      <div className="flex items-center gap-2 mt-1">
                        <input type="number" min="0" value={t.delayHours} onChange={e => update({ delayHours: e.target.value })}
                          className="w-20 rounded-xl px-3 py-2 text-sm outline-none" style={inputStyle} />
                        <span className="text-xs" style={{ color: "#8E8E93" }}>heures après le déclencheur</span>
                      </div>
                    </div>
                  )}
                </div>
              )}

              {/* ── En-tête ── */}
              <SectionToggle id="header" open={openSection === "header"} icon={Layout} label="En-tête" onToggle={() => toggleSection("header")} />
              {openSection === "header" && (
                <div className="pb-4 pt-2 space-y-3" style={{ borderBottom: "1px solid #F2F2F7" }}>
                  <div className="flex items-center justify-between">
                    <span className="text-xs font-medium" style={{ color: "#8E8E93" }}>Afficher l&apos;en-tête</span>
                    <Toggle value={t.headerEnabled ?? DEFAULTS.headerEnabled} onChange={v => update({ headerEnabled: v })} />
                  </div>
                  {(t.headerEnabled ?? DEFAULTS.headerEnabled) && (
                    <div>
                      <label className="text-xs font-medium" style={{ color: "#8E8E93" }}>Titre (optionnel)</label>
                      <input type="text" value={t.headerTitle ?? ""} onChange={e => update({ headerTitle: e.target.value })}
                        className={inputCls} style={inputStyle} placeholder={`Laisser vide pour afficher "${shopName}"`} />
                    </div>
                  )}
                </div>
              )}

              {/* ── Images ── */}
              <SectionToggle id="images" open={openSection === "images"} icon={ImagePlus} label="Images" onToggle={() => toggleSection("images")} />
              {openSection === "images" && (
                <div className="pb-4 pt-2 space-y-4" style={{ borderBottom: "1px solid #F2F2F7" }}>
                  {t.category === "email" && (
                    <ImageUploader value={t.bannerUrl ?? ""} onChange={url => update({ bannerUrl: url })} type="banner" label="Bannière email (en-tête)" hint="Idéal : 1200×400 px · s'affiche en haut du mail" aspectClass="h-24" />
                  )}
                  <ImageUploader value={t.stripUrl ?? ""} onChange={url => update({ stripUrl: url })} type="strip" label={t.category === "email" ? "Bannière Wallet (strip)" : "Bannière (strip)"} hint="Apple Wallet : 1125×432 px · remplace le fond coloré" aspectClass="h-24" />
                </div>
              )}

              {/* ── Corps ── */}
              <SectionToggle id="body" open={openSection === "body"} icon={AlignLeft} label="Corps du message" onToggle={() => toggleSection("body")} />
              {openSection === "body" && (
                <div className="pb-4 pt-2 space-y-3" style={{ borderBottom: "1px solid #F2F2F7" }}>
                  <div className="flex items-center justify-between">
                    <span className="text-xs font-medium" style={{ color: "#8E8E93" }}>Afficher le corps</span>
                    <Toggle value={t.bodyEnabled ?? DEFAULTS.bodyEnabled} onChange={v => update({ bodyEnabled: v })} />
                  </div>
                  {(t.bodyEnabled ?? DEFAULTS.bodyEnabled) && (
                    <>
                      {t.category === "email" && (
                        <div>
                          <label className="text-xs font-medium" style={{ color: "#8E8E93" }}>Objet de l&apos;email</label>
                          <input type="text" value={t.subject} onChange={e => update({ subject: e.target.value })}
                            className={inputCls} style={inputStyle} placeholder="Ex: Merci pour votre visite !" />
                        </div>
                      )}
                      <div>
                        <label className="text-xs font-medium" style={{ color: "#8E8E93" }}>
                          {t.category === "wallet" ? "Message court (≤ 80 car.)" : "Message"}
                        </label>
                        <textarea
                          value={t.category === "wallet" ? t.shortMessage : t.message}
                          onChange={e => update(t.category === "wallet" ? { shortMessage: e.target.value } : { message: e.target.value })}
                          rows={t.category === "wallet" ? 2 : 5}
                          className={`${inputCls} resize-none`}
                          style={inputStyle}
                          placeholder="Votre message personnalisé..."
                        />
                        {t.category === "wallet" && (
                          <p className="mt-1 text-[10px]" style={{ color: (t.shortMessage?.length ?? 0) > 80 ? "#FF3B30" : "#AEAEB2" }}>
                            {t.shortMessage?.length ?? 0}/80
                          </p>
                        )}
                      </div>
                      <div>
                        <p className="text-[10px] font-semibold mb-1.5" style={{ color: "#8E8E93" }}>Variables</p>
                        <div className="flex flex-wrap gap-1.5">
                          {LOYALTY_VARIABLES.map(v => (
                            <button key={v.tag} onClick={() => {
                              if (t.category === "wallet") update({ shortMessage: (t.shortMessage ?? "") + v.tag });
                              else update({ message: t.message + v.tag });
                            }} className="rounded-lg px-2 py-1 text-[10px] font-mono" style={{ background: "#EEF0FF", color: "#5865F2" }}>
                              {v.tag}
                            </button>
                          ))}
                        </div>
                      </div>
                      <div className="flex gap-2">
                        <div className="flex-1">
                          <label className="text-xs font-medium" style={{ color: "#8E8E93" }}>Offre / avantage</label>
                          <input type="text" value={t.offerValue} onChange={e => update({ offerValue: e.target.value })}
                            className={inputCls} style={inputStyle} placeholder="-10%, cadeau, 5 pts" />
                        </div>
                        <div className="w-24">
                          <label className="text-xs font-medium" style={{ color: "#8E8E93" }}>Validité (j)</label>
                          <input type="number" min="0" value={t.offerValidityDays} onChange={e => update({ offerValidityDays: e.target.value })}
                            className={inputCls} style={inputStyle} placeholder="30" />
                        </div>
                      </div>
                    </>
                  )}
                </div>
              )}

              {/* ── CTA ── */}
              {t.category === "email" && (
                <>
                  <SectionToggle id="cta" open={openSection === "cta"} icon={MousePointer} label="Bouton d'action (CTA)" onToggle={() => toggleSection("cta")} />
                  {openSection === "cta" && (
                    <div className="pb-4 pt-2 space-y-3" style={{ borderBottom: "1px solid #F2F2F7" }}>
                      <div className="flex items-center justify-between">
                        <span className="text-xs font-medium" style={{ color: "#8E8E93" }}>Afficher le bouton</span>
                        <Toggle value={t.ctaEnabled ?? DEFAULTS.ctaEnabled} onChange={v => update({ ctaEnabled: v })} />
                      </div>
                      {(t.ctaEnabled ?? DEFAULTS.ctaEnabled) && (
                        <>
                          <div>
                            <label className="text-xs font-medium" style={{ color: "#8E8E93" }}>Texte du bouton</label>
                            <input type="text" value={t.ctaLabel} onChange={e => update({ ctaLabel: e.target.value })}
                              className={inputCls} style={inputStyle} placeholder="Voir mes avantages" />
                          </div>
                          <div>
                            <label className="text-xs font-medium" style={{ color: "#8E8E93" }}>Lien (URL)</label>
                            <input type="url" value={t.ctaUrl ?? ""} onChange={e => update({ ctaUrl: e.target.value })}
                              className={inputCls} style={inputStyle} placeholder="https://..." />
                          </div>
                          <div>
                            <label className="text-xs font-medium" style={{ color: "#8E8E93" }}>
                              Arrondi : {t.ctaBorderRadius ?? DEFAULTS.ctaBorderRadius}px
                            </label>
                            <input type="range" min="0" max="32" step="2" value={t.ctaBorderRadius ?? DEFAULTS.ctaBorderRadius}
                              onChange={e => update({ ctaBorderRadius: e.target.value })} className="w-full mt-1 accent-[#5865F2]" />
                          </div>
                        </>
                      )}
                    </div>
                  )}
                </>
              )}

              {/* ── Paliers de fidélité ── */}
              <SectionToggle id="tiers" open={openSection === "tiers"} icon={BarChart2} label="Paliers de fidélité" onToggle={() => toggleSection("tiers")} />
              {openSection === "tiers" && (
                <div className="pb-4 pt-2 space-y-3" style={{ borderBottom: "1px solid #F2F2F7" }}>
                  <div className="flex items-center justify-between">
                    <span className="text-xs font-medium" style={{ color: "#8E8E93" }}>Afficher le tableau des paliers</span>
                    <Toggle value={t.tiersEnabled ?? DEFAULTS.tiersEnabled} onChange={v => update({ tiersEnabled: v })} />
                  </div>
                  {/* Read-only list from shop loyalty_rewards */}
                  {shopTiers.length > 0 ? (
                    <div className="rounded-xl overflow-hidden" style={{ border: "1px solid #E5E5EA" }}>
                      {[...shopTiers].sort((a, b) => a.points_cost - b.points_cost).map((tier, i, arr) => (
                        <div
                          key={tier.id}
                          className="flex items-center justify-between px-3 py-2"
                          style={{ borderBottom: i < arr.length - 1 ? "1px solid #F2F2F7" : "none", background: "#FAFAFA" }}
                        >
                          <span className="text-xs" style={{ color: "#1C1C1E" }}>{tier.name}</span>
                          <span className="text-[11px] font-semibold" style={{ color: "#5865F2" }}>{tier.points_cost} pts</span>
                        </div>
                      ))}
                    </div>
                  ) : (
                    <p className="text-[11px]" style={{ color: "#AEAEB2" }}>
                      Aucun palier configuré pour cette boutique.
                    </p>
                  )}
                  <p className="text-[10px]" style={{ color: "#AEAEB2" }}>
                    Les paliers sont définis dans les <span style={{ textDecoration: "underline", color: "#5865F2" }}>Paramètres → Fidélité</span>.
                  </p>
                </div>
              )}

              {/* ── Options avancées ── */}
              {t.fields.length > 0 && (
                <>
                  <SectionToggle id="advanced" open={openSection === "advanced"} icon={ChevronDown} label="Options avancées" onToggle={() => toggleSection("advanced")} />
                  {openSection === "advanced" && (
                    <div className="pb-4 pt-2 space-y-3" style={{ borderBottom: "1px solid #F2F2F7" }}>
                      {t.fields.map(f => (
                        <div key={f.key}>
                          <label className="text-xs font-medium" style={{ color: "#8E8E93" }}>{f.label}</label>
                          {f.type === "textarea" ? (
                            <textarea value={(t as unknown as Record<string, unknown>)[f.key] as string ?? ""}
                              onChange={e => update({ [f.key]: e.target.value } as Partial<TemplateConfig>)}
                              placeholder={f.placeholder} rows={2}
                              className={`${inputCls} resize-none`} style={inputStyle} />
                          ) : f.type === "select" ? (
                            <select value={(t as unknown as Record<string, unknown>)[f.key] as string ?? ""}
                              onChange={e => update({ [f.key]: e.target.value } as Partial<TemplateConfig>)}
                              className={inputCls} style={inputStyle}>
                              {f.options?.map(o => <option key={o.value} value={o.value}>{o.label}</option>)}
                            </select>
                          ) : (
                            <input type={f.type}
                              value={(t as unknown as Record<string, unknown>)[f.key] as string ?? ""}
                              onChange={e => update({ [f.key]: e.target.value } as Partial<TemplateConfig>)}
                              placeholder={f.placeholder} className={inputCls} style={inputStyle} />
                          )}
                          {f.hint && <p className="mt-1 text-[10px]" style={{ color: "#AEAEB2" }}>{f.hint}</p>}
                        </div>
                      ))}
                    </div>
                  )}
                </>
              )}

            </div>
            )}
          </div>

          {/* Right: preview */}
          <div className="flex-1 overflow-y-auto flex flex-col" style={{ background: "#F5F5F7" }}>

            {/* Tab switcher */}
            <div className="sticky top-0 z-10 flex items-center justify-center gap-1 px-4 py-3"
              style={{ background: "#F5F5F7", borderBottom: "1px solid #E5E5EA" }}>
              {(["email", "notifications"] as PreviewTab[]).map(tab => {
                const labels: Record<PreviewTab, string> = {
                  email: "📧 Email",
                  notifications: "🔔 Notifications",
                };
                const active = previewTab === tab;
                return (
                  <button key={tab} onClick={() => setPreviewTab(tab)}
                    className="rounded-xl px-3 py-1.5 text-xs font-semibold transition-all"
                    style={active
                      ? { background: "#FFFFFF", color: "#1C1C1E", boxShadow: "0 1px 4px rgba(0,0,0,0.12)" }
                      : { background: "transparent", color: "#8E8E93" }
                    }>
                    {labels[tab]}
                  </button>
                );
              })}
            </div>

            {/* Phone frame */}
            <div className="flex-1 flex items-start justify-center py-6 px-4">
              <div className="w-full max-w-sm">
                <div className="mx-auto w-64 h-5 rounded-t-3xl"
                  style={{ background: previewTab === "notifications" ? "#1C1C1E" : "#FFFFFF", border: "2px solid #D1D1D6", borderBottom: "none" }} />
                <div className="rounded-b-3xl overflow-hidden"
                  style={{
                    border: "2px solid #D1D1D6",
                    borderTop: "none",
                    background: previewTab === "notifications" ? "#111111" : "#F0F0F0",
                    padding: "0 12px 16px",
                    minHeight: 520,
                  }}>
                  <div className="pt-2">
                    {previewTab === "email" && (t.emailMode === "blocks" && (t.blocks?.length ?? 0) > 0
                      ? <BlockEmailPreview blocks={t.blocks!} campaignName={t.subject || t.name} />
                      : <EmailPreview t={t} shopName={shopName} shopTiers={shopTiers} />
                    )}
                    {previewTab === "notifications" && (
                      <NotificationsPreview
                        title={t.subject || t.name}
                        body={t.shortMessage || t.message?.slice(0, 100) || ""}
                        shopName={shopName}
                      />
                    )}
                  </div>
                  <p className="mt-3 text-center text-[9px]"
                    style={{ color: previewTab === "notifications" ? "rgba(255,255,255,0.25)" : "#C7C7CC" }}>
                    Aperçu simulé · iPhone 15
                  </p>
                </div>
                <div className="mx-auto mt-2 h-1 w-24 rounded-full" style={{ background: "#D1D1D6" }} />
              </div>
            </div>
          </div>
        </div>

        {/* Footer */}
        <div className="shrink-0 flex items-center justify-between gap-3 px-5 py-3.5"
          style={{ borderTop: "1px solid #F2F2F7", background: "#FAFAFA" }}>
          <div className="text-[11px] space-x-2" style={{ color: "#8E8E93" }}>
            <span>{t.category === "email" ? "📧 Email" : "💳 Wallet"}</span>
            <span>·</span>
            <span className="truncate max-w-40 inline-block align-bottom">{t.trigger}</span>
          </div>
          <div className="flex items-center gap-2">
            {showTestInput && (
              <input type="email" value={testEmail} onChange={e => setTestEmail(e.target.value)}
                onKeyDown={e => e.key === "Enter" && handleTest()} autoFocus
                placeholder="email@test.com"
                className="rounded-xl px-3 py-2 text-xs outline-none w-44"
                style={{ background: "#F2F2F7", border: "1px solid #E5E5EA", color: "#1C1C1E" }} />
            )}
            <button onClick={showTestInput ? handleTest : () => setShowTestInput(true)}
              disabled={testing}
              className="flex items-center gap-1.5 rounded-xl px-3 py-2 text-[12px] font-semibold disabled:opacity-50 transition-all"
              style={{ background: "#F2F2F7", color: tested ? "#15803D" : "#5865F2" }}>
              {testing ? "…" : tested ? <><Check className="h-3.5 w-3.5" /> Envoyé</> : <><Send className="h-3.5 w-3.5" /> Tester</>}
            </button>
            {showTestInput && (
              <button onClick={() => setShowTestInput(false)}
                className="flex items-center justify-center h-8 w-8 rounded-xl"
                style={{ background: "#F2F2F7" }}>
                <X className="h-3.5 w-3.5" style={{ color: "#8E8E93" }} />
              </button>
            )}
            <button onClick={handleSave} disabled={saving}
              className="flex items-center gap-1.5 rounded-xl px-4 py-2 text-[12px] font-bold text-white disabled:opacity-50 transition-all"
              style={{ background: saved ? "#34C759" : "#5865F2" }}>
              {saving ? "…" : saved ? <><Check className="h-3.5 w-3.5" /> Enregistré</> : "Enregistrer"}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
