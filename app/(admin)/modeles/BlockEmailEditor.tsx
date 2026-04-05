"use client";

import { useState, useRef } from "react";
import {
  Plus, Trash2, ArrowUp, ArrowDown,
  Image as ImageIcon, AlignLeft, AlignCenter, AlignRight,
  Upload,
} from "lucide-react";

// ─── Types ────────────────────────────────────────────────────────────────────

export type BlockType = "title" | "text" | "image" | "cta" | "spacer" | "reward_badge" | "smart_cta";
export type SmartCtaAction = "optin" | "apple_wallet" | "google_wallet" | "web_push";

export interface TitleBlock  { type: "title";  id: string; level: "h1" | "h2"; text: string; align: "left" | "center" | "right"; color: string; }
export interface TextBlock   { type: "text";   id: string; content: string; }
export interface ImageBlock  { type: "image";  id: string; url: string; alt: string; ratio: "16/9" | "4/3" | "1/1"; caption: string; zoom?: number; offsetX?: number; offsetY?: number; }
export interface CtaBlock    { type: "cta";    id: string; label: string; url: string; color: string; radius: number; align: "left" | "center" | "right"; }
export interface SpacerBlock { type: "spacer"; id: string; height: number; }
export interface RewardBadgeBlock { type: "reward_badge"; id: string; text: string; bgColor: string; textColor: string; }
export interface SmartCtaBlock { type: "smart_cta"; id: string; action: SmartCtaAction; label: string; color: string; radius: number; align: "left" | "center" | "right"; }
export type Block = TitleBlock | TextBlock | ImageBlock | CtaBlock | SpacerBlock | RewardBadgeBlock | SmartCtaBlock;

// ─── Constants ────────────────────────────────────────────────────────────────

const ACCENT = "#5865F2";
const T = { text: "#1C1C1E", textTer: "#8E8E93" };

const BLOCK_LABELS: Record<BlockType, string> = {
  title: "Titre", text: "Texte", image: "Image", cta: "Bouton CTA", spacer: "Espaceur", reward_badge: "Badge récompense", smart_cta: "Bouton action",
};

// Définitions des 4 actions smart_cta
export const SMART_CTA_ACTIONS: Record<SmartCtaAction, { label: string; color: string; icon: string; description: string }> = {
  optin:        { label: "Confirmer mon inscription", color: "#22C55E", icon: "✅", description: "Valide l'opt-in RGPD" },
  apple_wallet: { label: "Ajouter à Apple Wallet",   color: "#1C1C1E", icon: "🍎", description: "Télécharge le pass Wallet" },
  google_wallet:{ label: "Ajouter à Google Wallet",  color: "#4285F4", icon: "🤖", description: "Ouvre Google Wallet" },
  web_push:     { label: "Activer les notifications", color: "#5865F2", icon: "🔔", description: "Page d'abonnement push" },
};

export const BLOCK_DEFAULTS = {
  title:  { type: "title"  as const, level: "h1"    as const, text: "Votre titre", align: "left" as const, color: "#1C1C1E" },
  text:   { type: "text"   as const, content: "Bonjour {firstName},\n\nVotre message ici." },
  image:  { type: "image"  as const, url: "", alt: "", ratio: "16/9" as const, caption: "", zoom: 1, offsetX: 50, offsetY: 50 },
  cta:    { type: "cta"    as const, label: "Voir l'offre", url: "#", color: ACCENT, radius: 8, align: "center" as const },
  spacer: { type: "spacer" as const, height: 24 },
  reward_badge: { type: "reward_badge" as const, text: "✅ {reward} DISPONIBLE", bgColor: "#F0FDF4", textColor: "#15803D" },
  smart_cta: { type: "smart_cta" as const, action: "optin" as SmartCtaAction, label: "", color: "#22C55E", radius: 8, align: "center" as const },
};

export const ADD_BLOCKS: { type: BlockType; label: string; icon: string }[] = [
  { type: "title",        label: "Titre",           icon: "T" },
  { type: "text",         label: "Texte",           icon: "¶" },
  { type: "image",        label: "Image",           icon: "🖼" },
  { type: "cta",          label: "Bouton CTA",      icon: "→" },
  { type: "smart_cta",   label: "Bouton action",   icon: "🔗" },
  { type: "spacer",       label: "Espaceur",        icon: "—" },
  { type: "reward_badge", label: "Badge récompense", icon: "✅" },
];

// ─── Helper ───────────────────────────────────────────────────────────────────

export function genBlockId() { return Math.random().toString(36).slice(2, 9); }

// ─── Internal: injectVars ─────────────────────────────────────────────────────

function injectVars(text: string) {
  return text
    .replace(/\{firstName\}/g, "Marie")
    .replace(/\{petName\}/g, "Luna")
    .replace(/\{shopName\}/g, "Ma Boutique")
    .replace(/\{points\}/g, "120")
    .replace(/\{reward\}/g, "Shampooing offert");
}

// ─── Internal: BlockPreview ───────────────────────────────────────────────────

function BlockPreview({ block }: { block: Block }) {
  if (block.type === "title") {
    return (
      <p style={{
        margin: 0, fontFamily: "Arial, sans-serif",
        fontSize: block.level === "h1" ? 18 : 15,
        fontWeight: 700, color: block.color,
        textAlign: block.align, lineHeight: 1.3,
      }}>
        {injectVars(block.text) || <span style={{ color: "#C7C7CC" }}>Titre…</span>}
      </p>
    );
  }
  if (block.type === "text") {
    return (
      <p style={{ margin: 0, fontFamily: "Arial, sans-serif", fontSize: 14, color: "#1C1C1E", lineHeight: 1.6, whiteSpace: "pre-line" }}>
        {injectVars(block.content) || <span style={{ color: "#C7C7CC" }}>Texte…</span>}
      </p>
    );
  }
  if (block.type === "image") {
    const ratioMap = { "16/9": "56.25%", "4/3": "75%", "1/1": "100%" };
    const ratio = block.ratio ?? "16/9";
    const zoom = block.zoom ?? 1;
    const ox = block.offsetX ?? 50;
    const oy = block.offsetY ?? 50;
    // Build the same Sharp-cropped URL that the real email uses → pixel-perfect preview
    let imgSrc = block.url || "";
    if (imgSrc && imgSrc.includes("/api/image/")) {
      const sep = imgSrc.includes("?") ? "&" : "?";
      imgSrc = `${imgSrc}${sep}ratio=${ratio.replace("/", ":")}&zoom=${zoom}&ox=${ox}&oy=${oy}`;
    }
    return (
      <div>
        <div style={{ position: "relative", paddingTop: ratioMap[ratio], background: "#F2F2F7", borderRadius: 8, overflow: "hidden" }}>
          {imgSrc ? (
            <img
              src={imgSrc}
              alt={block.alt || ""}
              style={{ position: "absolute", inset: 0, width: "100%", height: "100%", objectFit: "fill", display: "block" }}
            />
          ) : (
            <div style={{ position: "absolute", inset: 0, display: "flex", alignItems: "center", justifyContent: "center" }}>
              <ImageIcon style={{ height: 28, width: 28, color: "#C7C7CC" }} />
            </div>
          )}
        </div>
        {block.caption && <p style={{ margin: "4px 0 0", fontSize: 12, color: "#8E8E93", fontFamily: "Arial, sans-serif" }}>{block.caption}</p>}
      </div>
    );
  }
  if (block.type === "cta") {
    return (
      <div style={{ textAlign: block.align }}>
        <span style={{ display: "inline-block", background: block.color, color: "#fff", padding: "11px 24px", borderRadius: block.radius, fontSize: 14, fontWeight: 700, fontFamily: "Arial, sans-serif" }}>
          {block.label || "Bouton"}
        </span>
      </div>
    );
  }
  if (block.type === "smart_cta") {
    const def = SMART_CTA_ACTIONS[block.action];
    const label = block.label || def.label;
    return (
      <div style={{ textAlign: block.align }}>
        <span style={{ display: "inline-block", background: block.color, color: "#fff", padding: "11px 24px", borderRadius: block.radius, fontSize: 14, fontWeight: 700, fontFamily: "Arial, sans-serif", opacity: 0.95 }}>
          {def.icon} {label}
        </span>
        <p style={{ margin: "4px 0 0", fontSize: 10, color: "#8E8E93", fontFamily: "Arial, sans-serif" }}>
          {def.description} — URL personnalisée par client à l&apos;envoi
        </p>
      </div>
    );
  }
  if (block.type === "spacer") {
    return <div style={{ height: block.height }} />;
  }
  if (block.type === "reward_badge") {
    return (
      <div style={{ borderRadius: 10, padding: "8px 12px", background: block.bgColor, border: `1px solid rgba(0,0,0,0.08)` }}>
        <p style={{ margin: 0, fontSize: 12, fontWeight: 700, color: block.textColor, fontFamily: "Arial, sans-serif" }}>
          {injectVars(block.text || "")}
        </p>
      </div>
    );
  }
  return null;
}

// ─── Internal: ImageBlockEditor ───────────────────────────────────────────────

function ImageBlockEditor({ block, onChange }: { block: ImageBlock; onChange: (b: Block) => void }) {
  const [uploading, setUploading] = useState(false);
  const fileRef = useRef<HTMLInputElement>(null);
  const dragRef = useRef<{ startX: number; startY: number; ox: number; oy: number } | null>(null);

  const upload = async (file: File) => {
    setUploading(true);
    const fd = new FormData();
    fd.append("file", file);
    try {
      const res = await fetch("/api/admin/upload-template-asset?type=banner", { method: "POST", body: fd });
      const data = await res.json() as { url?: string };
      if (data.url) onChange({ ...block, url: data.url });
    } catch { /* ignore */ }
    setUploading(false);
  };

  const zoom = block.zoom ?? 1;
  const offsetX = block.offsetX ?? 50;
  const offsetY = block.offsetY ?? 50;

  const ratioMap: Record<string, number> = { "16/9": 9 / 16, "4/3": 3 / 4, "1/1": 1 };
  const previewW = 296;
  const previewH = Math.round(previewW * (ratioMap[block.ratio] ?? 9 / 16));

  const onMouseDown = (e: React.MouseEvent) => {
    e.preventDefault();
    dragRef.current = { startX: e.clientX, startY: e.clientY, ox: offsetX, oy: offsetY };
  };
  const onMouseMove = (e: React.MouseEvent) => {
    if (!dragRef.current) return;
    const dx = e.clientX - dragRef.current.startX;
    const dy = e.clientY - dragRef.current.startY;
    // Sensitivity: base drag distance = 1.5× preview size → full 0–100% range
    // Works at any zoom level, including zoom=1 (useful for cover crop positioning)
    const dragBase = Math.max(zoom, 1) * previewW * 1.5;
    const dragBaseH = Math.max(zoom, 1) * previewH * 1.5;
    const newOx = Math.max(0, Math.min(100, dragRef.current.ox - (dx / dragBase) * 100));
    const newOy = Math.max(0, Math.min(100, dragRef.current.oy - (dy / dragBaseH) * 100));
    onChange({ ...block, offsetX: newOx, offsetY: newOy });
  };
  const onMouseUp = () => { dragRef.current = null; };

  return (
    <div className="space-y-2 pt-2">
      {/* Upload zone */}
      <div onClick={() => fileRef.current?.click()}
        className="flex items-center justify-center rounded-xl cursor-pointer overflow-hidden"
        style={{ height: 60, border: "2px dashed #C7C7CC", background: "#FAFAFA" }}>
        {uploading ? (
          <div className="h-5 w-5 animate-spin rounded-full border-2 border-t-transparent" style={{ borderColor: "#E5E5EA", borderTopColor: ACCENT }} />
        ) : block.url ? (
          <div className="flex items-center gap-2">
            <Upload style={{ height: 14, width: 14, color: "#8E8E93" }} />
            <p className="text-[11px]" style={{ color: "#8E8E93" }}>Changer l&apos;image</p>
          </div>
        ) : (
          <div className="flex flex-col items-center gap-1">
            <Upload style={{ height: 18, width: 18, color: "#AEAEB2" }} />
            <p className="text-[11px]" style={{ color: "#AEAEB2" }}>Uploader une image</p>
          </div>
        )}
      </div>
      <input ref={fileRef} type="file" accept="image/*" className="hidden"
        onChange={e => { const f = e.target.files?.[0]; if (f) upload(f); }} />

      {/* Ratio */}
      <div className="flex gap-1.5">
        {(["16/9", "4/3", "1/1"] as const).map(r => (
          <button key={r} onClick={() => onChange({ ...block, ratio: r })}
            className="rounded-lg px-3 py-1 text-xs font-semibold"
            style={block.ratio === r ? { background: ACCENT, color: "#fff" } : { background: "#E5E5EA", color: T.text }}>
            {r}
          </button>
        ))}
      </div>

      {/* Crop preview — only when image uploaded */}
      {block.url && (
        <div className="space-y-1.5">
          <p className="text-[10px]" style={{ color: "#8E8E93" }}>
            Cadrage <span style={{ color: "#AEAEB2" }}>· glisser pour repositionner · zoomer pour recadrer</span>
          </p>
          <div
            onMouseDown={onMouseDown}
            onMouseMove={onMouseMove}
            onMouseUp={onMouseUp}
            onMouseLeave={onMouseUp}
            className="rounded-xl select-none"
            style={{
              width: previewW,
              height: previewH,
              overflow: "hidden",
              cursor: "grab",
              border: "1px solid #E5E5EA",
              position: "relative",
            }}
          >
            <div style={{
              position: "absolute", inset: 0,
              backgroundImage: `url(${block.url})`,
              backgroundSize: "cover",
              backgroundPosition: `${offsetX}% ${offsetY}%`,
              backgroundRepeat: "no-repeat",
              // For zoom < 1 keep cover (no whitespace in drag editor — Sharp handles the real crop)
              transform: zoom > 1 ? `scale(${zoom})` : undefined,
              transformOrigin: `${offsetX}% ${offsetY}%`,
            }} />
          </div>
          {/* Zoom slider */}
          <div className="flex items-center gap-2">
            <span className="text-sm">🔍</span>
            <input
              type="range" min={25} max={300} step={5}
              value={Math.round(zoom * 100)}
              onChange={e => onChange({ ...block, zoom: Number(e.target.value) / 100 })}
              className="flex-1 accent-[#5865F2]"
            />
            <span className="text-[10px] w-9 text-right tabular-nums" style={{ color: T.textTer }}>
              {Math.round(zoom * 100)}%
            </span>
          </div>
        </div>
      )}
    </div>
  );
}

// ─── Internal: RewardBadgeEditor ─────────────────────────────────────────────

function RewardBadgeEditor({ block, onChange }: { block: RewardBadgeBlock; onChange: (b: Block) => void }) {
  const inputStyle = { background: "#F8F9FA", border: "1px solid #E5E5EA", color: "#1C1C1E" };
  const inputClass = "w-full rounded-lg px-3 py-2 text-sm outline-none";
  return (
    <div className="space-y-2 pt-2">
      <input type="text" value={block.text} onChange={e => onChange({ ...block, text: e.target.value })}
        placeholder="✅ {reward} DISPONIBLE" className={inputClass} style={inputStyle} />
      <p className="text-[10px]" style={{ color: "#AEAEB2" }}>Variables : {"{reward}"} {"{firstName}"}</p>
      <div className="flex items-center gap-3">
        <div className="flex items-center gap-1.5">
          <span className="text-xs" style={{ color: "#8E8E93" }}>Fond</span>
          <input type="color" value={block.bgColor} onChange={e => onChange({ ...block, bgColor: e.target.value })}
            className="h-7 w-7 rounded-lg cursor-pointer" style={{ padding: "2px", border: "1px solid #E5E5EA" }} />
        </div>
        <div className="flex items-center gap-1.5">
          <span className="text-xs" style={{ color: "#8E8E93" }}>Texte</span>
          <input type="color" value={block.textColor} onChange={e => onChange({ ...block, textColor: e.target.value })}
            className="h-7 w-7 rounded-lg cursor-pointer" style={{ padding: "2px", border: "1px solid #E5E5EA" }} />
        </div>
      </div>
    </div>
  );
}

// ─── Internal: BlockEditor ────────────────────────────────────────────────────

function BlockEditor({ block, onChange }: { block: Block; onChange: (b: Block) => void }) {
  const inputStyle = { background: "#F8F9FA", border: "1px solid #E5E5EA", color: T.text };
  const inputClass = "w-full rounded-lg px-3 py-2 text-sm outline-none";

  const AlignButtons = ({ value, onAlign }: { value: "left" | "center" | "right"; onAlign: (a: "left" | "center" | "right") => void }) => (
    <>
      {([{ a: "left" as const, I: AlignLeft }, { a: "center" as const, I: AlignCenter }, { a: "right" as const, I: AlignRight }]).map(({ a, I }) => (
        <button key={a} onClick={() => onAlign(a)}
          className="flex h-7 w-7 items-center justify-center rounded-lg"
          style={value === a ? { background: ACCENT, color: "#fff" } : { background: "#E5E5EA", color: T.text }}>
          <I className="h-3.5 w-3.5" />
        </button>
      ))}
    </>
  );

  if (block.type === "title") {
    return (
      <div className="space-y-2 pt-2">
        <input type="text" value={block.text} onChange={e => onChange({ ...block, text: e.target.value })}
          placeholder="Titre…" className={inputClass} style={inputStyle} />
        <div className="flex items-center gap-1.5 flex-wrap">
          {(["h1", "h2"] as const).map(l => (
            <button key={l} onClick={() => onChange({ ...block, level: l })}
              className="rounded-lg px-2.5 py-1 text-xs font-bold"
              style={block.level === l ? { background: ACCENT, color: "#fff" } : { background: "#E5E5EA", color: T.text }}>
              {l.toUpperCase()}
            </button>
          ))}
          <div className="w-px h-5 mx-1" style={{ background: "#E5E5EA" }} />
          <AlignButtons value={block.align} onAlign={a => onChange({ ...block, align: a })} />
          <div className="w-px h-5 mx-1" style={{ background: "#E5E5EA" }} />
          <input type="color" value={block.color} onChange={e => onChange({ ...block, color: e.target.value })}
            className="h-7 w-7 rounded-lg cursor-pointer" style={{ padding: "2px", border: "1px solid #E5E5EA" }} />
        </div>
      </div>
    );
  }
  if (block.type === "text") {
    return (
      <div className="space-y-1 pt-2">
        <textarea value={block.content} onChange={e => onChange({ ...block, content: e.target.value })}
          rows={4} placeholder="Texte…"
          className="w-full rounded-lg px-3 py-2 text-sm outline-none resize-none" style={inputStyle} />
        <p className="text-[10px]" style={{ color: "#AEAEB2" }}>
          Variables : {"{firstName}"} {"{petName}"} {"{shopName}"} {"{points}"} {"{reward}"}
        </p>
      </div>
    );
  }
  if (block.type === "image") return <ImageBlockEditor block={block} onChange={onChange} />;
  if (block.type === "reward_badge") return <RewardBadgeEditor block={block} onChange={onChange} />;
  if (block.type === "cta") {
    return (
      <div className="space-y-2 pt-2">
        <input type="text" value={block.label} onChange={e => onChange({ ...block, label: e.target.value })}
          placeholder="Texte du bouton" className={inputClass} style={inputStyle} />
        <input type="url" value={block.url} onChange={e => onChange({ ...block, url: e.target.value })}
          placeholder="https://…" className={inputClass} style={inputStyle} />
        <div className="flex items-center gap-2">
          <input type="color" value={block.color} onChange={e => onChange({ ...block, color: e.target.value })}
            className="h-7 w-7 shrink-0 rounded-lg cursor-pointer" style={{ padding: "2px", border: "1px solid #E5E5EA" }} />
          <input type="range" min={0} max={24} value={block.radius}
            onChange={e => onChange({ ...block, radius: Number(e.target.value) })} className="flex-1" />
          <span className="text-xs shrink-0" style={{ color: T.textTer }}>{block.radius}px</span>
          <div className="w-px h-5 shrink-0" style={{ background: "#E5E5EA" }} />
          <AlignButtons value={block.align} onAlign={a => onChange({ ...block, align: a })} />
        </div>
      </div>
    );
  }
  if (block.type === "smart_cta") {
    const actions = Object.entries(SMART_CTA_ACTIONS) as [SmartCtaAction, typeof SMART_CTA_ACTIONS[SmartCtaAction]][];
    return (
      <div className="space-y-2 pt-2">
        {/* Action selector */}
        <div className="grid grid-cols-2 gap-1.5">
          {actions.map(([key, def]) => (
            <button
              key={key}
              onClick={() => onChange({ ...block, action: key, color: block.color === SMART_CTA_ACTIONS[block.action].color ? def.color : block.color })}
              className="flex items-center gap-1.5 rounded-lg px-2.5 py-2 text-left transition-all"
              style={block.action === key
                ? { background: def.color, color: "#fff" }
                : { background: "#F2F2F7", color: T.text }}
            >
              <span className="text-sm shrink-0">{def.icon}</span>
              <span className="text-xs font-semibold truncate">{def.description}</span>
            </button>
          ))}
        </div>
        {/* Label override */}
        <input
          type="text"
          value={block.label}
          onChange={e => onChange({ ...block, label: e.target.value })}
          placeholder={SMART_CTA_ACTIONS[block.action].label}
          className={inputClass}
          style={inputStyle}
        />
        <p className="text-[10px]" style={{ color: "#AEAEB2" }}>Laisser vide pour le texte par défaut</p>
        {/* Color + radius + align */}
        <div className="flex items-center gap-2">
          <input type="color" value={block.color}
            onChange={e => onChange({ ...block, color: e.target.value })}
            className="h-7 w-7 shrink-0 rounded-lg cursor-pointer"
            style={{ padding: "2px", border: "1px solid #E5E5EA" }} />
          <input type="range" min={0} max={24} value={block.radius}
            onChange={e => onChange({ ...block, radius: Number(e.target.value) })} className="flex-1" />
          <span className="text-xs shrink-0" style={{ color: T.textTer }}>{block.radius}px</span>
          <div className="w-px h-5 shrink-0" style={{ background: "#E5E5EA" }} />
          <AlignButtons value={block.align} onAlign={a => onChange({ ...block, align: a })} />
        </div>
      </div>
    );
  }
  if (block.type === "spacer") {
    return (
      <div className="flex items-center gap-3 pt-2">
        <span className="text-xs shrink-0" style={{ color: T.textTer }}>Hauteur</span>
        <input type="range" min={8} max={80} step={8} value={block.height}
          onChange={e => onChange({ ...block, height: Number(e.target.value) })} className="flex-1" />
        <span className="text-xs shrink-0" style={{ color: T.textTer }}>{block.height}px</span>
      </div>
    );
  }
  return null;
}

// ─── Internal: BlockRow ───────────────────────────────────────────────────────

function BlockRow({
  block, isSelected, isFirst, isLast,
  onSelect, onChange, onDelete, onMoveUp, onMoveDown,
}: {
  block: Block; isSelected: boolean; isFirst: boolean; isLast: boolean;
  onSelect: () => void; onChange: (b: Block) => void;
  onDelete: () => void; onMoveUp: () => void; onMoveDown: () => void;
}) {
  const sub =
    block.type === "title" && block.text ? ` — ${block.text.slice(0, 22)}${block.text.length > 22 ? "…" : ""}` :
    block.type === "text"  && block.content ? ` — ${block.content.slice(0, 22)}${block.content.length > 22 ? "…" : ""}` :
    block.type === "cta"   && block.label ? ` — ${block.label}` :
    block.type === "smart_cta" ? ` — ${block.label || SMART_CTA_ACTIONS[block.action].label}` : "";

  return (
    <div className="rounded-xl overflow-hidden"
      style={{ border: isSelected ? `2px solid ${ACCENT}` : "1px solid #E5E5EA", background: "#FFFFFF" }}>
      <div className="flex items-center gap-2 px-3 py-2 cursor-pointer select-none"
        style={{ background: isSelected ? "#EEF0FF" : "#FAFAFA" }} onClick={onSelect}>
        <span className="text-xs font-semibold flex-1 truncate" style={{ color: isSelected ? ACCENT : T.text }}>
          {BLOCK_LABELS[block.type]}{sub}
        </span>
        <button onClick={e => { e.stopPropagation(); onMoveUp(); }} disabled={isFirst}
          className="flex h-6 w-6 items-center justify-center rounded disabled:opacity-25" style={{ color: T.textTer }}>
          <ArrowUp className="h-3 w-3" />
        </button>
        <button onClick={e => { e.stopPropagation(); onMoveDown(); }} disabled={isLast}
          className="flex h-6 w-6 items-center justify-center rounded disabled:opacity-25" style={{ color: T.textTer }}>
          <ArrowDown className="h-3 w-3" />
        </button>
        <button onClick={e => { e.stopPropagation(); onDelete(); }}
          className="flex h-6 w-6 items-center justify-center rounded" style={{ color: "#FF3B30" }}>
          <Trash2 className="h-3 w-3" />
        </button>
      </div>
      {isSelected && (
        <div className="px-3 pb-3">
          <BlockEditor block={block} onChange={onChange} />
        </div>
      )}
    </div>
  );
}

// ─── BlockEmailEditor ─────────────────────────────────────────────────────────

export interface BlockEmailEditorProps {
  blocks: Block[];
  onChange: (blocks: Block[]) => void;
}

export function BlockEmailEditor({ blocks, onChange }: BlockEmailEditorProps) {
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [showAddMenu, setShowAddMenu] = useState(false);

  const addBlock = (type: BlockType) => {
    const id = genBlockId();
    const newBlock = { ...BLOCK_DEFAULTS[type], id } as Block;
    onChange([...blocks, newBlock]);
    setSelectedId(id);
    setShowAddMenu(false);
  };

  const updateBlock = (updated: Block) => {
    onChange(blocks.map(b => b.id === updated.id ? updated : b));
  };

  const deleteBlock = (id: string) => {
    onChange(blocks.filter(b => b.id !== id));
    if (selectedId === id) setSelectedId(null);
  };

  const moveBlock = (index: number, dir: -1 | 1) => {
    const next = [...blocks];
    const target = index + dir;
    if (target < 0 || target >= next.length) return;
    [next[index], next[target]] = [next[target], next[index]];
    onChange(next);
  };

  return (
    <div className="flex flex-col gap-2">
      {blocks.map((block, i) => (
        <BlockRow
          key={block.id}
          block={block}
          isSelected={selectedId === block.id}
          isFirst={i === 0}
          isLast={i === blocks.length - 1}
          onSelect={() => setSelectedId(selectedId === block.id ? null : block.id)}
          onChange={updateBlock}
          onDelete={() => deleteBlock(block.id)}
          onMoveUp={() => moveBlock(i, -1)}
          onMoveDown={() => moveBlock(i, 1)}
        />
      ))}

      <div className="relative">
        <button
          onClick={() => setShowAddMenu(v => !v)}
          className="flex w-full items-center justify-center gap-1.5 rounded-xl py-2 text-xs font-semibold transition-colors"
          style={{ border: `1.5px dashed ${ACCENT}`, color: ACCENT, background: "#EEF0FF" }}>
          <Plus className="h-3.5 w-3.5" />
          Ajouter un bloc
        </button>
        {showAddMenu && (
          <div className="absolute left-0 right-0 top-full z-10 mt-1 rounded-xl overflow-hidden shadow-lg"
            style={{ border: "1px solid #E5E5EA", background: "#fff" }}>
            {ADD_BLOCKS.map(({ type, label, icon }) => (
              <button key={type} onClick={() => addBlock(type)}
                className="flex w-full items-center gap-2.5 px-3 py-2 text-sm hover:bg-[#F8F9FA] transition-colors"
                style={{ color: T.text }}>
                <span className="text-base w-5 text-center">{icon}</span>
                {label}
              </button>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}

// ─── BlockEmailPreview ────────────────────────────────────────────────────────

export interface BlockEmailPreviewProps {
  blocks: Block[];
  campaignName?: string;
}

export function BlockEmailPreview({ blocks, campaignName = "" }: BlockEmailPreviewProps) {
  return (
    <div style={{ width: "100%", maxWidth: 320, background: "#fff", borderRadius: 16, overflow: "hidden", boxShadow: "0 4px 20px rgba(0,0,0,0.12)" }}>
      <div style={{ padding: "10px 14px 8px", background: "#F8F9FA", borderBottom: "1px solid #E5E5EA" }}>
        <p style={{ margin: 0, fontSize: 11, fontWeight: 700, color: "#1C1C1E" }}>{campaignName.trim() || "Nouveau message"}</p>
        <p style={{ margin: "2px 0 0", fontSize: 10, color: "#8E8E93" }}>Ma Boutique &lt;noreply@…&gt;</p>
      </div>
      <div style={{ padding: "16px 16px 20px" }}>
        {blocks.length === 0 ? (
          <p style={{ textAlign: "center", fontSize: 13, color: "#C7C7CC", padding: "20px 0" }}>
            Ajoutez des blocs dans le panneau gauche
          </p>
        ) : (
          <div style={{ display: "flex", flexDirection: "column", gap: 12 }}>
            {blocks.map(b => <BlockPreview key={b.id} block={b} />)}
          </div>
        )}
      </div>
    </div>
  );
}
