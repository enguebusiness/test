"use client";

import { useState, useRef } from "react";
import dynamic from "next/dynamic";
import {
  X, Check, Send, ChevronDown, ChevronRight,
  Palette, AlignLeft, MousePointer, BarChart2,
  Layout, ImagePlus, Loader2, Mail, CreditCard,
  Inbox, Gift, Cake, UserPlus, Clock, AlertTriangle, Trophy, Megaphone,
  type LucideIcon,
} from "lucide-react";
import type { JSONContent } from "@tiptap/core";
import { ColorSwatch } from "./ColorSwatch";
import { TemplateLibrary } from "./TemplateLibrary";

const MailyEditor = dynamic(
  () => import("./MailyEditor").then(m => ({ default: m.MailyEditor })),
  { ssr: false, loading: () => <div className="flex items-center justify-center h-40"><Loader2 className="h-5 w-5 animate-spin" style={{ color: "#C7C7CC" }} /></div> }
);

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
  // Maily email builder
  mailyJson?: JSONContent;
  // Filtre mode fidélité : masquer ce template si le mode ne correspond pas
  loyaltyOnly?: "points" | "visits";
  // Email uniquement — pas de preview notifications (ex: bienvenue)
  emailOnly?: boolean;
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

// ─── Main component ───────────────────────────────────────────────────────────

interface Props {
  template: TemplateConfig;
  shopName: string;
  shopTiers: LoyaltyTier[];
  onClose: () => void;
  onSave: (template: TemplateConfig) => Promise<void>;
  loyaltyMode?: "visits" | "points";
}

const TEMPLATE_ICON_MAP: Record<string, LucideIcon> = {
  UserPlus, Cake, Inbox, Gift, Clock, AlertTriangle, Trophy, CreditCard, Megaphone,
};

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
  const [openSection, setOpenSection] = useState<string>("body");
  const [showSettings, setShowSettings] = useState(false);
  const [saving, setSaving] = useState(false);
  const [saved, setSaved] = useState(false);
  const [testing, setTesting] = useState(false);
  const [tested, setTested] = useState(false);
  const [testError, setTestError] = useState(false);
  const [showTestInput, setShowTestInput] = useState(false);
  const [testEmail, setTestEmail] = useState("");
  const [showTemplateLibrary, setShowTemplateLibrary] = useState(false);
  const [editorKey, setEditorKey] = useState(0);
  const [activeTab, setActiveTab] = useState<"config" | "editor">("config");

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
    setTestError(false);
    const res = await fetch("/api/admin/test-campaign-email", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ config: t, shopTiers, sendTo: testEmail.trim() }),
    });
    setTesting(false);
    if (!res.ok) {
      setTestError(true);
      setTimeout(() => setTestError(false), 4000);
      return;
    }
    setTested(true);
    setShowTestInput(false);
    setTimeout(() => setTested(false), 3000);
  };

  const inputCls = "w-full mt-1 rounded-xl px-3 py-2 text-sm outline-none focus:ring-2 focus:ring-[#5865F2]/30";
  const inputStyle = { background: "#F8F9FA", border: "1px solid #E5E5EA", color: "#1C1C1E" };

  return (
    <>
    <div className="fixed inset-0 z-50 flex flex-col" style={{ background: "rgba(0,0,0,0.5)" }} onClick={e => { if (e.target === e.currentTarget) handleClose(); }}>
      <div className="flex flex-col flex-1 overflow-hidden m-3 rounded-3xl" style={{ background: "#FFFFFF" }}>

        {/* Top bar */}
        <div className="shrink-0 flex items-center justify-between px-5 py-3.5" style={{ borderBottom: "1px solid #F2F2F7" }}>
          <div className="flex items-center gap-3">
            {(() => { const TIcon = TEMPLATE_ICON_MAP[t.icon] ?? Megaphone; return <div className="flex h-8 w-8 items-center justify-center rounded-xl" style={{ background: "#EEF0FF" }}><TIcon className="h-4 w-4" style={{ color: "#5865F2" }} /></div>; })()}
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
        <div className="flex-1 overflow-hidden flex flex-col lg:flex-row">

          {/* Tab switcher — visible only on tablet/mobile (<lg) */}
          {t.category === "email" && (
            <div className="lg:hidden shrink-0 flex" style={{ borderBottom: "1px solid #F2F2F7" }}>
              {(["config", "editor"] as const).map(tab => (
                <button
                  key={tab}
                  onClick={() => setActiveTab(tab)}
                  className="flex-1 py-2.5 text-sm font-semibold transition-colors"
                  style={{
                    color: activeTab === tab ? "#5865F2" : "#8E8E93",
                    borderBottom: activeTab === tab ? "2px solid #5865F2" : "2px solid transparent",
                  }}
                >
                  {tab === "config" ? "Paramètres" : "Éditeur"}
                </button>
              ))}
            </div>
          )}

          {/* Left: config */}
          <div
            className={[
              "shrink-0 overflow-y-auto flex flex-col",
              "lg:flex lg:w-80 xl:lg:w-96",
              t.category === "email" ? (activeTab === "config" ? "flex w-full" : "hidden") : "flex w-80 xl:w-96",
            ].join(" ")}
            style={{ borderRight: "1px solid #F2F2F7" }}
          >

            {/* ══ EMAIL : éditeur Maily ══ */}
            {t.category === "email" ? (
              <div className="flex flex-col flex-1 p-4 gap-3">

                {/* Objet */}
                <div className="shrink-0">
                  <label className="text-xs font-medium" style={{ color: "#8E8E93" }}>Objet de l&apos;email</label>
                  <input type="text" value={t.subject} onChange={e => update({ subject: e.target.value })}
                    className={inputCls} style={inputStyle} placeholder="Ex: Merci pour votre visite !" />
                </div>

                {/* Template library picker */}
                <button
                  onClick={() => setShowTemplateLibrary(true)}
                  className="shrink-0 flex w-full items-center justify-center gap-2 rounded-xl py-2 text-xs font-semibold transition-colors"
                  style={{ background: "#EEF0FF", color: "#5865F2", border: "1.5px solid #C7D2FE" }}>
                  ✦ {t.mailyJson ? "Changer de modèle" : "Choisir un modèle"}
                </button>

                {/* Variables */}
                <div className="shrink-0 flex flex-wrap gap-1.5">
                  {LOYALTY_VARIABLES.map(v => (
                    <span key={v.tag} className="rounded-md px-1.5 py-0.5 text-[10px] font-mono font-semibold"
                      style={{ background: "#EEF0FF", color: "#5865F2" }}>
                      {v.tag}
                    </span>
                  ))}
                </div>

                {/* Délai d'envoi */}
                {t.delayHours !== "" && (
                  <div className="shrink-0 rounded-xl p-3 space-y-1.5" style={{ background: "#F8F9FA", border: "1px solid #E5E5EA" }}>
                    <label className="text-xs font-semibold" style={{ color: "#8E8E93" }}>Délai d&apos;envoi</label>
                    <div className="flex items-center gap-2">
                      <input type="number" min="0" value={t.delayHours} onChange={e => update({ delayHours: e.target.value })}
                        className="w-20 rounded-xl px-3 py-2 text-sm outline-none" style={inputStyle} />
                      <span className="text-xs" style={{ color: "#8E8E93" }}>heures après le déclencheur</span>
                    </div>
                  </div>
                )}

                {/* Options avancées (champs spécifiques au template) */}
                {t.fields.length > 0 && (
                  <details className="shrink-0 group rounded-xl overflow-hidden" style={{ border: "1px solid #E5E5EA" }}>
                    <summary className="flex items-center justify-between px-3 py-2.5 cursor-pointer list-none select-none"
                      style={{ background: "#F8F9FA" }}>
                      <span className="text-xs font-semibold" style={{ color: "#1C1C1E" }}>Options avancées</span>
                      <ChevronRight className="h-3.5 w-3.5 transition-transform group-open:rotate-90" style={{ color: "#8E8E93" }} />
                    </summary>
                    <div className="p-3 space-y-3" style={{ borderTop: "1px solid #E5E5EA" }}>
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
                  </details>
                )}

                {/* Paliers de fidélité */}
                {shopTiers.length > 0 && (
                  <details className="shrink-0 group rounded-xl overflow-hidden" style={{ border: "1px solid #E5E5EA" }}>
                    <summary className="flex items-center justify-between px-3 py-2.5 cursor-pointer list-none select-none"
                      style={{ background: "#F8F9FA" }}>
                      <span className="text-xs font-semibold" style={{ color: "#1C1C1E" }}>Paliers de fidélité</span>
                      <ChevronRight className="h-3.5 w-3.5 transition-transform group-open:rotate-90" style={{ color: "#8E8E93" }} />
                    </summary>
                    <div className="rounded-xl overflow-hidden" style={{ borderTop: "1px solid #E5E5EA" }}>
                      {[...shopTiers].sort((a, b) => a.points_cost - b.points_cost).map((tier, i, arr) => (
                        <div key={tier.id} className="flex items-center justify-between px-3 py-2"
                          style={{ borderBottom: i < arr.length - 1 ? "1px solid #F2F2F7" : "none", background: "#FAFAFA" }}>
                          <span className="text-xs" style={{ color: "#1C1C1E" }}>{tier.name}</span>
                          <span className="text-[11px] font-semibold" style={{ color: "#5865F2" }}>{tier.points_cost} pts</span>
                        </div>
                      ))}
                    </div>
                  </details>
                )}

              </div>

            ) : (
              /* ══ WALLET : accordéon classique ══ */
              <div className="p-4 space-y-0.5">

              {/* ── Thème ── */}
              <SectionToggle id="theme" open={openSection === "theme"} icon={Palette} label="Thème global" onToggle={() => toggleSection("theme")} />
              {openSection === "theme" && (
                <div className="pb-4 pt-2 space-y-3" style={{ borderBottom: "1px solid #F2F2F7" }}>
                  <div>
                    <label className="text-xs font-medium" style={{ color: "#8E8E93" }}>Couleur primaire</label>
                    <div className="mt-1">
                      <ColorSwatch
                        value={t.primaryColor ?? DEFAULTS.primaryColor}
                        onChange={v => update({ primaryColor: v })}
                        size="lg"
                      />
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

              {/* ── Thème (wallet) ── */}
              <SectionToggle id="theme" open={openSection === "theme"} icon={Palette} label="Thème global" onToggle={() => toggleSection("theme")} />
              {openSection === "theme" && (
                <div className="pb-4 pt-2 space-y-3" style={{ borderBottom: "1px solid #F2F2F7" }}>
                  <div>
                    <label className="text-xs font-medium" style={{ color: "#8E8E93" }}>Couleur primaire</label>
                    <div className="mt-1">
                      <ColorSwatch
                        value={t.primaryColor ?? DEFAULTS.primaryColor}
                        onChange={v => update({ primaryColor: v })}
                        size="lg"
                      />
                    </div>
                  </div>
                  <ImageUploader value={t.stripUrl ?? ""} onChange={url => update({ stripUrl: url })} type="strip" label="Bannière Wallet (strip)" hint="Apple Wallet : 1125×432 px" aspectClass="h-24" />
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

              {/* ── Corps ── */}
              <SectionToggle id="body" open={openSection === "body"} icon={AlignLeft} label="Corps du message" onToggle={() => toggleSection("body")} />
              {openSection === "body" && (
                <div className="pb-4 pt-2 space-y-3" style={{ borderBottom: "1px solid #F2F2F7" }}>
                  <div>
                    <label className="text-xs font-medium" style={{ color: "#8E8E93" }}>Message court (≤ 80 car.)</label>
                    <textarea
                      value={t.shortMessage}
                      onChange={e => update({ shortMessage: e.target.value })}
                      rows={2}
                      className={`${inputCls} resize-none`}
                      style={inputStyle}
                      placeholder="Votre message personnalisé..."
                    />
                    <p className="mt-1 text-[10px]" style={{ color: (t.shortMessage?.length ?? 0) > 80 ? "#FF3B30" : "#AEAEB2" }}>
                      {t.shortMessage?.length ?? 0}/80
                    </p>
                  </div>
                  <div>
                    <p className="text-[10px] font-semibold mb-1.5" style={{ color: "#8E8E93" }}>Variables</p>
                    <div className="flex flex-wrap gap-1.5">
                      {LOYALTY_VARIABLES.map(v => (
                        <button key={v.tag} onClick={() => update({ shortMessage: (t.shortMessage ?? "") + v.tag })}
                          className="rounded-lg px-2 py-1 text-[10px] font-mono" style={{ background: "#EEF0FF", color: "#5865F2" }}>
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

          {/* Right: Maily editor (email) or wallet preview */}
          <div
            className={[
              "flex-1 overflow-y-auto flex flex-col",
              t.category === "email" ? (activeTab === "editor" ? "flex" : "hidden lg:flex") : "flex",
            ].join(" ")}
            style={{ background: t.category === "email" ? "#FFFFFF" : "#F5F5F7" }}
          >

            {t.category === "email" ? (
              /* ── Maily editor canvas ── */
              <div className="flex-1 py-6">
                <div className="max-w-2xl mx-auto px-4">
                  {t.mailyJson ? (
                    <MailyEditor
                      key={editorKey}
                      contentJson={t.mailyJson}
                      onChange={json => update({ mailyJson: json })}
                    />
                  ) : (
                    <div className="flex flex-col items-center justify-center py-24 gap-3 text-center">
                      <div className="text-3xl">✦</div>
                      <p className="text-sm font-semibold" style={{ color: "#1C1C1E" }}>Choisissez un modèle</p>
                      <p className="text-xs" style={{ color: "#8E8E93" }}>
                        <span className="lg:hidden">Allez dans l&apos;onglet &laquo;&nbsp;Paramètres&nbsp;&raquo; pour choisir un modèle.</span>
                        <span className="hidden lg:inline">Utilisez le bouton dans le panneau gauche pour sélectionner un modèle de départ.</span>
                      </p>
                    </div>
                  )}
                </div>
              </div>
            ) : (
              /* ── Wallet / email classic preview ── */
              <>
                <div className="sticky top-0 z-10 flex items-center justify-center gap-1 px-4 py-3"
                  style={{ background: "#F5F5F7", borderBottom: "1px solid #E5E5EA" }}>
                  <div className="flex items-center gap-1.5 rounded-xl px-3 py-1.5 text-xs font-semibold"
                    style={{ background: "#FFFFFF", color: "#1C1C1E", boxShadow: "0 1px 4px rgba(0,0,0,0.12)" }}>
                    <Mail className="h-3 w-3" /> Email
                  </div>
                </div>
                <div className="flex-1 flex items-start justify-center py-6 px-4">
                  <div className="w-full max-w-sm">
                    <div className="mx-auto w-64 h-5 rounded-t-3xl"
                      style={{ background: "#FFFFFF", border: "2px solid #D1D1D6", borderBottom: "none" }} />
                    <div className="rounded-b-3xl overflow-hidden"
                      style={{ border: "2px solid #D1D1D6", borderTop: "none", background: "#F0F0F0", padding: "0 12px 16px", minHeight: 520 }}>
                      <div className="pt-2">
                        <EmailPreview t={t} shopName={shopName} shopTiers={shopTiers} />
                      </div>
                      <p className="mt-3 text-center text-[9px]" style={{ color: "#C7C7CC" }}>Aperçu simulé · iPhone 15</p>
                    </div>
                    <div className="mx-auto mt-2 h-1 w-24 rounded-full" style={{ background: "#D1D1D6" }} />
                  </div>
                </div>
              </>
            )}
          </div>
        </div>

        {/* Footer */}
        <div className="shrink-0 flex items-center justify-between gap-3 px-5 py-3.5"
          style={{ borderTop: "1px solid #F2F2F7", background: "#FAFAFA" }}>
          <div className="text-[11px] space-x-2" style={{ color: "#8E8E93" }}>
            <span className="inline-flex items-center gap-1">{t.category === "email" ? <><Mail className="h-3 w-3" /> Email</> : <><CreditCard className="h-3 w-3" /> Wallet</>}</span>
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
              style={{ background: "#F2F2F7", color: testError ? "#DC2626" : tested ? "#15803D" : "#5865F2" }}>
              {testing ? "…" : testError ? "Erreur d'envoi" : tested ? <><Check className="h-3.5 w-3.5" /> Envoyé</> : <><Send className="h-3.5 w-3.5" /> Tester</>}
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

    {showTemplateLibrary && (
      <div className="fixed inset-0 z-[60] flex items-center justify-center bg-black/40 p-4" onClick={e => { if (e.target === e.currentTarget) setShowTemplateLibrary(false); }}>
        <div className="bg-white rounded-3xl shadow-2xl w-full max-w-2xl max-h-[90vh] overflow-y-auto p-6">
          <div className="flex items-center justify-between mb-4">
            <p className="text-sm font-bold" style={{ color: "#1C1C1E" }}>Choisissez un modèle</p>
            <button onClick={() => setShowTemplateLibrary(false)} className="flex h-8 w-8 items-center justify-center rounded-full" style={{ background: "#F2F2F7" }}>
              <X className="h-4 w-4" style={{ color: "#8E8E93" }} />
            </button>
          </div>
          <TemplateLibrary
            onSelect={tmpl => {
              update({ mailyJson: tmpl.content_json, subject: tmpl.subject || t.subject });
              setEditorKey(k => k + 1);
              setShowTemplateLibrary(false);
            }}
          />
        </div>
      </div>
    )}
    </>
  );
}
