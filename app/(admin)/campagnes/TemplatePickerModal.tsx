"use client";

import { useState } from "react";
import { X, Sparkles, ArrowRight } from "lucide-react";
import { TEMPLATE_PRESETS, TEMPLATE_CATEGORIES, type TemplatePreset } from "./template-presets";
import type { Block } from "@/app/(admin)/modeles/BlockEmailEditor";

// ─── Visual block renderer ────────────────────────────────────────────────────

function BlockVisual({ block, accent }: { block: Block; accent: string }) {
  if (block.type === "spacer") return <div style={{ height: Math.min(block.height * 0.15, 8) }} />;

  if (block.type === "separator") return (
    <div style={{ padding: "3px 0" }}>
      <div style={{ height: 1, background: "#E5E5EA" }} />
    </div>
  );

  if (block.type === "image") return (
    <div style={{ borderRadius: 5, overflow: "hidden", background: "#F0F0F5", height: 38, display: "flex", alignItems: "center", justifyContent: "center" }}>
      <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="#C7C7CC" strokeWidth="1.5">
        <rect x="3" y="3" width="18" height="18" rx="2" /><circle cx="8.5" cy="8.5" r="1.5" /><path d="m21 15-5-5L5 21" />
      </svg>
    </div>
  );

  if (block.type === "hero") return (
    <div style={{ borderRadius: 5, overflow: "hidden", height: 52, position: "relative", background: `linear-gradient(135deg, ${accent}33 0%, ${accent}88 100%)` }}>
      <div style={{ position: "absolute", inset: 0, display: "flex", flexDirection: "column", alignItems: "center", justifyContent: "center", gap: 4 }}>
        <div style={{ width: 56, height: 5, borderRadius: 3, background: "rgba(255,255,255,0.85)" }} />
        <div style={{ padding: "2px 10px", borderRadius: 10, border: "1.5px solid rgba(255,255,255,0.7)", background: "transparent" }}>
          <div style={{ width: 28, height: 4, borderRadius: 2, background: "rgba(255,255,255,0.8)" }} />
        </div>
      </div>
    </div>
  );

  if (block.type === "product_grid") return (
    <div style={{ display: "flex", gap: 4 }}>
      {[0, 1].map(i => (
        <div key={i} style={{ flex: 1, borderRadius: 4, overflow: "hidden", border: "1px solid #F0F0F0" }}>
          <div style={{ height: 24, background: "#F5F5F5", display: "flex", alignItems: "center", justifyContent: "center" }}>
            <svg width="10" height="10" viewBox="0 0 24 24" fill="none" stroke="#C7C7CC" strokeWidth="1.5">
              <rect x="3" y="3" width="18" height="18" rx="2" /><circle cx="8.5" cy="8.5" r="1.5" /><path d="m21 15-5-5L5 21" />
            </svg>
          </div>
          <div style={{ padding: "3px 4px", background: "#fff" }}>
            <div style={{ width: "70%", height: 3, borderRadius: 2, background: "#E5E5EA", marginBottom: 2 }} />
            <div style={{ width: "90%", height: 3, borderRadius: 2, border: `1px solid ${accent}66` }} />
          </div>
        </div>
      ))}
    </div>
  );

  if (block.type === "columns") return (
    <div style={{ display: "flex", gap: 3, height: 30 }}>
      <div style={{ flex: 1, borderRadius: 3, background: "#F5F5F5", padding: "4px 5px" }}>
        <div style={{ width: "80%", height: 3, borderRadius: 2, background: "#E0E0E0", marginBottom: 3 }} />
        <div style={{ width: "60%", height: 3, borderRadius: 2, background: "#EBEBEB" }} />
      </div>
      <div style={{ flex: 1, borderRadius: 3, background: "#F0EDE8" }} />
    </div>
  );

  if (block.type === "cta") return (
    <div style={{ display: "flex", justifyContent: block.align === "right" ? "flex-end" : block.align === "left" ? "flex-start" : "center" }}>
      <div style={{ padding: "4px 12px", borderRadius: Math.min(block.radius, 12), background: accent, display: "inline-block" }}>
        <div style={{ width: 36, height: 4, borderRadius: 2, background: "rgba(255,255,255,0.85)" }} />
      </div>
    </div>
  );

  if (block.type === "smart_cta") return (
    <div style={{ display: "flex", justifyContent: "center" }}>
      <div style={{ padding: "4px 12px", borderRadius: 8, background: accent }}>
        <div style={{ width: 40, height: 4, borderRadius: 2, background: "rgba(255,255,255,0.85)" }} />
      </div>
    </div>
  );

  if (block.type === "social_links") {
    const SOCIAL_COLORS: Record<string, string> = { instagram: "#E4405F", facebook: "#1877F2", tiktok: "#010101", youtube: "#FF0000", twitter: "#000000", pinterest: "#E60023", linkedin: "#0077B5", snapchat: "#FFFC00" };
    const SOCIAL_SVG: Record<string, string> = {
      instagram: "M12 2.163c3.204 0 3.584.012 4.85.07 3.252.148 4.771 1.691 4.919 4.919.058 1.265.069 1.645.069 4.849 0 3.205-.012 3.584-.069 4.849-.149 3.225-1.664 4.771-4.919 4.919-1.266.058-1.644.07-4.85.07-3.204 0-3.584-.012-4.849-.07-3.26-.149-4.771-1.699-4.919-4.92-.058-1.265-.07-1.644-.07-4.849 0-3.204.013-3.583.07-4.849.149-3.227 1.664-4.771 4.919-4.919 1.266-.057 1.645-.069 4.849-.069zm0-2.163c-3.259 0-3.667.014-4.947.072-4.358.2-6.78 2.618-6.98 6.98-.059 1.281-.073 1.689-.073 4.948 0 3.259.014 3.668.072 4.948.2 4.358 2.618 6.78 6.98 6.98 1.281.058 1.689.072 4.948.072 3.259 0 3.668-.014 4.948-.072 4.354-.2 6.782-2.618 6.979-6.98.059-1.28.073-1.689.073-4.948 0-3.259-.014-3.667-.072-4.947-.196-4.354-2.617-6.78-6.979-6.98-1.281-.059-1.69-.073-4.949-.073zm0 5.838c-3.403 0-6.162 2.759-6.162 6.162s2.759 6.163 6.162 6.163 6.162-2.759 6.162-6.163c0-3.403-2.759-6.162-6.162-6.162zm0 10.162c-2.209 0-4-1.79-4-4 0-2.209 1.791-4 4-4s4 1.791 4 4c0 2.21-1.791 4-4 4zm6.406-11.845c-.796 0-1.441.645-1.441 1.44s.645 1.44 1.441 1.44c.795 0 1.439-.645 1.439-1.44s-.644-1.44-1.439-1.44z",
      facebook:  "M24 12.073c0-6.627-5.373-12-12-12s-12 5.373-12 12c0 5.99 4.388 10.954 10.125 11.854v-8.385H7.078v-3.47h3.047V9.43c0-3.007 1.792-4.669 4.533-4.669 1.312 0 2.686.235 2.686.235v2.953H15.83c-1.491 0-1.956.925-1.956 1.874v2.25h3.328l-.532 3.47h-2.796v8.385C19.612 23.027 24 18.062 24 12.073z",
      tiktok:    "M12.525.02c1.31-.02 2.61-.01 3.91-.02.08 1.53.63 3.09 1.75 4.17 1.12 1.11 2.7 1.62 4.24 1.79v4.03c-1.44-.05-2.89-.35-4.2-.97-.57-.26-1.1-.59-1.62-.93-.01 2.92.01 5.84-.02 8.75-.08 1.4-.54 2.79-1.35 3.94-1.31 1.92-3.58 3.17-5.91 3.21-1.43.08-2.86-.31-4.08-1.03-2.02-1.19-3.44-3.37-3.65-5.71-.02-.5-.03-1-.01-1.49.18-1.9 1.12-3.72 2.58-4.96 1.66-1.44 3.98-2.13 6.15-1.72.02 1.48-.04 2.96-.04 4.44-.99-.32-2.15-.23-3.02.37-.63.41-1.11 1.04-1.36 1.75-.21.51-.15 1.07-.14 1.61.24 1.64 1.82 3.02 3.5 2.87 1.12-.01 2.19-.66 2.77-1.61.19-.33.4-.67.41-1.06.1-1.79.06-3.57.07-5.36.01-4.03-.01-8.05.02-12.07z",
      youtube:   "M23.498 6.186a3.016 3.016 0 0 0-2.122-2.136C19.505 3.545 12 3.545 12 3.545s-7.505 0-9.377.505A3.017 3.017 0 0 0 .502 6.186C0 8.07 0 12 0 12s0 3.93.502 5.814a3.016 3.016 0 0 0 2.122 2.136c1.871.505 9.376.505 9.376.505s7.505 0 9.377-.505a3.015 3.015 0 0 0 2.122-2.136C24 15.93 24 12 24 12s0-3.93-.502-5.814zM9.545 15.568V8.432L15.818 12l-6.273 3.568z",
      twitter:   "M18.244 2.25h3.308l-7.227 8.26 8.502 11.24H16.17l-4.714-6.231-5.401 6.231H2.747l7.73-8.835L1.254 2.25H8.08l4.713 6.231zm-1.161 17.52h1.833L7.084 4.126H5.117z",
      linkedin:  "M20.447 20.452h-3.554v-5.569c0-1.328-.027-3.037-1.852-3.037-1.853 0-2.136 1.445-2.136 2.939v5.667H9.351V9h3.414v1.561h.046c.477-.9 1.637-1.85 3.37-1.85 3.601 0 4.267 2.37 4.267 5.455v6.286zM5.337 7.433c-1.144 0-2.063-.926-2.063-2.065 0-1.138.92-2.063 2.063-2.063 1.14 0 2.064.925 2.064 2.063 0 1.139-.925 2.065-2.064 2.065zm1.782 13.019H3.555V9h3.564v11.452zM22.225 0H1.771C.792 0 0 .774 0 1.729v20.542C0 23.227.792 24 1.771 24h20.451C23.2 24 24 23.227 24 22.271V1.729C24 .774 23.2 0 22.222 0h.003z",
    };
    return (
      <div style={{ display: "flex", justifyContent: "center", gap: 4, padding: "2px 0" }}>
        {block.links.slice(0, 5).map((link, i) => {
          const bg = SOCIAL_COLORS[link.platform] ?? accent;
          const fill = link.platform === "snapchat" ? "#000" : "#fff";
          const path = SOCIAL_SVG[link.platform];
          return (
            <div key={i} style={{ width: 16, height: 16, borderRadius: "50%", background: bg, display: "flex", alignItems: "center", justifyContent: "center", flexShrink: 0 }}>
              {path && <svg viewBox="0 0 24 24" width={9} height={9} fill={fill}><path d={path} /></svg>}
            </div>
          );
        })}
      </div>
    );
  }

  if (block.type === "discount_code") return (
    <div style={{ borderRadius: 5, padding: "5px 8px", border: `1.5px dashed ${accent}`, background: accent + "0D", textAlign: "center" }}>
      <div style={{ width: 32, height: 3, borderRadius: 2, background: accent + "99", margin: "0 auto 3px" }} />
      <div style={{ width: 44, height: 5, borderRadius: 2, background: accent, margin: "0 auto" }} />
    </div>
  );

  if (block.type === "reward_badge") return (
    <div style={{ borderRadius: 5, padding: "4px 8px", background: "#F0FDF4", border: "1px solid #BBF7D0" }}>
      <div style={{ width: "70%", height: 3, borderRadius: 2, background: "#86EFAC" }} />
    </div>
  );

  if (block.type === "title") return (
    <div style={{ width: block.level === "h1" ? "75%" : "55%", height: block.level === "h1" ? 6 : 4, borderRadius: 3, background: "#1C1C1E", margin: block.align === "center" ? "0 auto" : block.align === "right" ? "0 0 0 auto" : "0" }} />
  );

  if (block.type === "text") return (
    <div style={{ display: "flex", flexDirection: "column", gap: 2.5 }}>
      <div style={{ width: "90%", height: 3, borderRadius: 2, background: "#D1D1D6" }} />
      <div style={{ width: "75%", height: 3, borderRadius: 2, background: "#E5E5EA" }} />
      <div style={{ width: "82%", height: 3, borderRadius: 2, background: "#D1D1D6" }} />
    </div>
  );

  return null;
}

// ─── Template card ────────────────────────────────────────────────────────────

function TemplateCard({ preset, onSelect }: { preset: TemplatePreset; onSelect: () => void }) {
  const [hovered, setHovered] = useState(false);
  const preview = preset.blocks.slice(0, 7);

  return (
    <div
      className="cursor-pointer group"
      onMouseEnter={() => setHovered(true)}
      onMouseLeave={() => setHovered(false)}
      onClick={onSelect}
    >
      {/* Card */}
      <div
        className="relative rounded-2xl overflow-hidden transition-all duration-200"
        style={{
          border: hovered ? `1.5px solid ${preset.accentColor}` : "1.5px solid #E5E5EA",
          background: "#FFFFFF",
          transform: hovered ? "translateY(-2px)" : "translateY(0)",
          boxShadow: hovered ? `0 8px 24px ${preset.accentColor}22, 0 2px 8px rgba(0,0,0,0.06)` : "0 1px 4px rgba(0,0,0,0.05)",
        }}
      >
        {/* Colored top bar */}
        <div style={{ height: 4, background: preset.accentColor }} />

        {/* Block visual stack */}
        <div style={{ padding: "10px 10px 8px", minHeight: 130, display: "flex", flexDirection: "column", gap: 5 }}>
          {preview.map((b, i) => (
            <BlockVisual key={i} block={b} accent={preset.accentColor} />
          ))}
          {preset.blocks.length > 7 && (
            <div style={{ display: "flex", justifyContent: "center", paddingTop: 2 }}>
              <span style={{ fontSize: 9, color: "#AEAEB2", background: "#F5F5F5", borderRadius: 8, padding: "1px 6px" }}>
                +{preset.blocks.length - 7} blocs
              </span>
            </div>
          )}
        </div>

        {/* Hover overlay */}
        <div
          className="absolute inset-0 flex items-center justify-center transition-all duration-200"
          style={{
            background: hovered ? `${preset.accentColor}E8` : "transparent",
            opacity: hovered ? 1 : 0,
            backdropFilter: hovered ? "blur(2px)" : "none",
          }}
        >
          <div
            className="flex items-center gap-2 rounded-full px-4 py-2.5 text-xs font-bold text-white"
            style={{ background: "rgba(0,0,0,0.35)", backdropFilter: "blur(8px)", border: "1px solid rgba(255,255,255,0.25)" }}
          >
            Utiliser ce modèle <ArrowRight className="h-3 w-3" />
          </div>
        </div>
      </div>

      {/* Label */}
      <div className="mt-2.5 px-0.5">
        <p className="text-xs font-bold leading-tight" style={{ color: "#1C1C1E" }}>
          {preset.emoji} {preset.name}
        </p>
        <p className="text-[10px] mt-0.5 leading-tight" style={{ color: "#8E8E93" }}>
          {preset.description}
        </p>
      </div>
    </div>
  );
}

// ─── Main modal ───────────────────────────────────────────────────────────────

interface TemplatePickerModalProps {
  onSelect: (blocks: Block[]) => void;
  onClose: () => void;
}

export function TemplatePickerModal({ onSelect, onClose }: TemplatePickerModalProps) {
  const [activeCategory, setActiveCategory] = useState<string>("all");

  const filtered = activeCategory === "all"
    ? TEMPLATE_PRESETS
    : TEMPLATE_PRESETS.filter(t => t.category === activeCategory);

  const handleSelect = (preset: TemplatePreset) => {
    const fresh = preset.blocks.map(b => ({
      ...b,
      id: Math.random().toString(36).slice(2, 9),
    }));
    onSelect(fresh as Block[]);
    onClose();
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-end sm:items-center justify-center"
      style={{ background: "rgba(0,0,0,0.5)", backdropFilter: "blur(4px)" }}
      onClick={e => { if (e.target === e.currentTarget) onClose(); }}
    >
      <div
        className="w-full sm:max-w-3xl rounded-t-3xl sm:rounded-3xl overflow-hidden flex flex-col"
        style={{ background: "#FAFAFA", maxHeight: "90vh", boxShadow: "0 24px 64px rgba(0,0,0,0.2)" }}
      >
        {/* Header */}
        <div className="flex items-center justify-between px-6 py-5" style={{ background: "#FFFFFF", borderBottom: "1px solid #F0F0F0" }}>
          <div className="flex items-center gap-3">
            <div className="flex h-9 w-9 items-center justify-center rounded-2xl" style={{ background: "linear-gradient(135deg, #EEF0FF 0%, #E0E4FF 100%)" }}>
              <Sparkles className="h-4 w-4" style={{ color: "#5865F2" }} />
            </div>
            <div>
              <p className="text-sm font-bold" style={{ color: "#1C1C1E" }}>Choisir un modèle</p>
              <p className="text-[11px]" style={{ color: "#8E8E93" }}>{TEMPLATE_PRESETS.length} modèles · chaque bloc reste modifiable</p>
            </div>
          </div>
          <button
            onClick={onClose}
            className="flex h-8 w-8 items-center justify-center rounded-full transition-colors hover:bg-[#F2F2F7]"
          >
            <X className="h-4 w-4" style={{ color: "#8E8E93" }} />
          </button>
        </div>

        {/* Category filters */}
        <div className="flex gap-2 px-6 py-3 overflow-x-auto" style={{ background: "#FFFFFF", borderBottom: "1px solid #F0F0F0" }}>
          {[{ id: "all", label: "Tous" }, ...TEMPLATE_CATEGORIES].map(cat => {
            const active = activeCategory === cat.id;
            return (
              <button
                key={cat.id}
                onClick={() => setActiveCategory(cat.id)}
                className="shrink-0 rounded-full px-3.5 py-1.5 text-xs font-semibold transition-all"
                style={active
                  ? { background: "#1C1C1E", color: "#FFFFFF", boxShadow: "0 2px 8px rgba(0,0,0,0.15)" }
                  : { background: "#F2F2F7", color: "#8E8E93" }
                }
              >
                {cat.label}
              </button>
            );
          })}
        </div>

        {/* Template grid */}
        <div className="flex-1 overflow-y-auto px-6 py-5">
          <div className="grid grid-cols-2 sm:grid-cols-3 gap-5">
            {filtered.map(preset => (
              <TemplateCard key={preset.id} preset={preset} onSelect={() => handleSelect(preset)} />
            ))}
          </div>
        </div>

        {/* Footer */}
        <div className="px-6 py-3.5" style={{ background: "#FFFFFF", borderTop: "1px solid #F0F0F0" }}>
          <p className="text-[10px] text-center" style={{ color: "#AEAEB2" }}>
            Chaque bloc est indépendant — déplacez, modifiez ou supprimez-les librement
          </p>
        </div>
      </div>
    </div>
  );
}
