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

  if (block.type === "social_links") return (
    <div style={{ display: "flex", justifyContent: "center", gap: 4, padding: "2px 0" }}>
      {block.links.slice(0, 4).map((_, i) => (
        <div key={i} style={{ width: 14, height: 14, borderRadius: "50%", background: accent + "99" }} />
      ))}
    </div>
  );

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
