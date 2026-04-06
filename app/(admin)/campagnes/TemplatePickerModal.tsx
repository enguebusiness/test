"use client";

import { useState } from "react";
import { X, Sparkles } from "lucide-react";
import { TEMPLATE_PRESETS, TEMPLATE_CATEGORIES, type TemplatePreset } from "./template-presets";
import type { Block } from "@/app/(admin)/modeles/BlockEmailEditor";

// ─── Mini preview of a template (block type badges) ──────────────────────────

function TemplateMiniPreview({ preset }: { preset: TemplatePreset }) {
  const blockEmojis: Record<string, string> = {
    title: "T", text: "¶", image: "🖼", cta: "→", spacer: "—",
    reward_badge: "✅", smart_cta: "🔗", separator: "─",
    social_links: "📱", discount_code: "🎫",
  };

  // Pick first 6 blocks for the preview
  const preview = preset.blocks.slice(0, 6);

  return (
    <div className="rounded-xl overflow-hidden" style={{ border: "1px solid #E5E5EA", background: "#fff" }}>
      {/* Color bar */}
      <div className="h-2" style={{ background: preset.accentColor }} />
      {/* Block list simulation */}
      <div className="p-3 space-y-1.5">
        {preview.map((b, i) => {
          const emoji = blockEmojis[b.type] ?? "·";
          const isTitle = b.type === "title";
          const isCta = b.type === "cta" || b.type === "smart_cta";
          const isImage = b.type === "image";
          const isSep = b.type === "separator";
          const isSpacer = b.type === "spacer";

          if (isSpacer) return <div key={i} style={{ height: 4 }} />;
          if (isSep) return (
            <div key={i} style={{ height: 1, background: "#E5E5EA", margin: "4px 0" }} />
          );

          return (
            <div key={i} className="rounded-md"
              style={{
                background: isImage ? "#F2F2F7" : isCta ? preset.accentColor : "#F8F9FA",
                padding: isImage ? "12px 8px" : "4px 8px",
                textAlign: isCta ? "center" : "left",
              }}>
              {isImage ? (
                <div style={{ textAlign: "center", fontSize: 16 }}>{emoji}</div>
              ) : (
                <div style={{
                  fontSize: isTitle ? 9 : 8,
                  fontWeight: isTitle ? 700 : 400,
                  color: isCta ? "#fff" : "#1C1C1E",
                  fontFamily: "Arial, sans-serif",
                  whiteSpace: "nowrap",
                  overflow: "hidden",
                  textOverflow: "ellipsis",
                }}>
                  {emoji} {b.type === "title" ? (b as { text: string }).text?.slice(0, 28) :
                    b.type === "text" ? (b as { content: string }).content?.slice(0, 30) :
                    b.type === "cta" ? (b as { label: string }).label :
                    b.type === "discount_code" ? (b as { code: string }).code :
                    b.type === "social_links" ? "Instagram · Facebook · TikTok" :
                    b.type === "reward_badge" ? (b as { text: string }).text?.slice(0, 28) :
                    ""}
                </div>
              )}
            </div>
          );
        })}
        {preset.blocks.length > 6 && (
          <p style={{ fontSize: 8, color: "#AEAEB2", textAlign: "center" }}>
            +{preset.blocks.length - 6} blocs
          </p>
        )}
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
  const [hovered, setHovered] = useState<string | null>(null);

  const filtered = activeCategory === "all"
    ? TEMPLATE_PRESETS
    : TEMPLATE_PRESETS.filter(t => t.category === activeCategory);

  const handleSelect = (preset: TemplatePreset) => {
    // Fresh IDs so blocks don't conflict if user loads multiple templates
    const fresh = preset.blocks.map(b => ({
      ...b,
      id: Math.random().toString(36).slice(2, 9),
    }));
    onSelect(fresh as Block[]);
    onClose();
  };

  return (
    <div className="fixed inset-0 z-50 flex items-end sm:items-center justify-center"
      style={{ background: "rgba(0,0,0,0.45)" }}
      onClick={e => { if (e.target === e.currentTarget) onClose(); }}>
      <div className="w-full sm:max-w-2xl rounded-t-3xl sm:rounded-2xl overflow-hidden flex flex-col"
        style={{ background: "#FFFFFF", maxHeight: "85vh" }}>

        {/* Header */}
        <div className="flex items-center justify-between px-5 py-4"
          style={{ borderBottom: "1px solid #E5E5EA" }}>
          <div className="flex items-center gap-2.5">
            <div className="flex h-8 w-8 items-center justify-center rounded-xl"
              style={{ background: "#EEF0FF" }}>
              <Sparkles className="h-4 w-4" style={{ color: "#5865F2" }} />
            </div>
            <div>
              <p className="text-sm font-bold" style={{ color: "#1C1C1E" }}>Choisir un modèle</p>
              <p className="text-[11px]" style={{ color: "#8E8E93" }}>Tous les blocs restent modifiables</p>
            </div>
          </div>
          <button onClick={onClose}
            className="flex h-8 w-8 items-center justify-center rounded-full transition-colors hover:bg-[#F2F2F7]">
            <X className="h-4 w-4" style={{ color: "#8E8E93" }} />
          </button>
        </div>

        {/* Category filters */}
        <div className="flex gap-2 px-5 py-3 overflow-x-auto" style={{ borderBottom: "1px solid #F2F2F7" }}>
          <button
            onClick={() => setActiveCategory("all")}
            className="rounded-full px-3 py-1 text-xs font-semibold shrink-0 transition-colors"
            style={activeCategory === "all"
              ? { background: "#1C1C1E", color: "#fff" }
              : { background: "#F2F2F7", color: "#1C1C1E" }}>
            Tous
          </button>
          {TEMPLATE_CATEGORIES.map(cat => (
            <button key={cat.id}
              onClick={() => setActiveCategory(cat.id)}
              className="rounded-full px-3 py-1 text-xs font-semibold shrink-0 transition-colors"
              style={activeCategory === cat.id
                ? { background: "#1C1C1E", color: "#fff" }
                : { background: "#F2F2F7", color: "#1C1C1E" }}>
              {cat.label}
            </button>
          ))}
        </div>

        {/* Template grid */}
        <div className="flex-1 overflow-y-auto p-5">
          <div className="grid grid-cols-2 sm:grid-cols-3 gap-4">
            {filtered.map(preset => (
              <div key={preset.id}
                className="cursor-pointer group"
                onMouseEnter={() => setHovered(preset.id)}
                onMouseLeave={() => setHovered(null)}
                onClick={() => handleSelect(preset)}>
                <div className="relative transition-transform group-hover:scale-[1.02]">
                  <TemplateMiniPreview preset={preset} />
                  {/* Hover overlay */}
                  <div className="absolute inset-0 rounded-xl flex items-center justify-center transition-opacity"
                    style={{
                      background: "rgba(88,101,242,0.85)",
                      opacity: hovered === preset.id ? 1 : 0,
                      borderRadius: "inherit",
                    }}>
                    <span className="text-white text-xs font-bold">Utiliser ce modèle</span>
                  </div>
                </div>
                <div className="mt-2">
                  <p className="text-xs font-semibold" style={{ color: "#1C1C1E" }}>
                    {preset.emoji} {preset.name}
                  </p>
                  <p className="text-[10px] mt-0.5 leading-tight" style={{ color: "#8E8E93" }}>
                    {preset.description}
                  </p>
                </div>
              </div>
            ))}
          </div>
        </div>

        {/* Footer note */}
        <div className="px-5 py-3" style={{ borderTop: "1px solid #F2F2F7" }}>
          <p className="text-[10px] text-center" style={{ color: "#AEAEB2" }}>
            Chaque bloc est indépendant — déplacez, modifiez ou supprimez-les librement
          </p>
        </div>
      </div>
    </div>
  );
}
