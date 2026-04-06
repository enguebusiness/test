"use client";

import { useState, useEffect, useRef } from "react";
import {
  X, Plus, Trash2, ArrowUp, ArrowDown, Send,
  Image as ImageIcon, AlignLeft, AlignCenter, AlignRight,
  Mail, Bell, Upload, Check, ChevronDown, Search, Users,
} from "lucide-react";
import { SEGMENT_DEFS, type CustomSegmentDef } from "../segments/segment-definitions";

// ─── Types ──────────────────────────────────────────────────────────────────

type BlockType = "title" | "text" | "image" | "cta" | "spacer";

interface TitleBlock  { type: "title";  id: string; level: "h1" | "h2"; text: string; align: "left" | "center" | "right"; color: string; }
interface TextBlock   { type: "text";   id: string; content: string; }
interface ImageBlock  { type: "image";  id: string; url: string; alt: string; ratio: "16/9" | "4/3" | "1/1"; caption: string; zoom?: number; offsetX?: number; offsetY?: number; }
interface CtaBlock    { type: "cta";    id: string; label: string; url: string; color: string; radius: number; align: "left" | "center" | "right"; }
interface SpacerBlock { type: "spacer"; id: string; height: number; }
type Block = TitleBlock | TextBlock | ImageBlock | CtaBlock | SpacerBlock;

export interface SegmentCondition {
  type: "rfm" | "tag" | "product";
  value: string;
  label: string;
  icon: string;
}

export interface CustomerInfo {
  id: string;
  first_name: string | null;
  last_name: string | null;
  email: string;
}

function customerDisplayName(c: CustomerInfo): string {
  const name = [c.first_name, c.last_name].filter(Boolean).join(" ");
  return name || c.email;
}

export interface QuickCampaignInitialData {
  campaignName?: string;
  emailSubject?: string;
  emailBlocks?: Block[];          // null = canal email ignoré
  applePush?: { title: string; body: string } | null;
  webPush?: { title: string; body: string } | null;
  segmentConditions?: SegmentCondition[];
  segmentOperators?: ("and" | "or")[];
  specificCustomers?: CustomerInfo[];
  // Legacy compat
  mode?: "email" | "wallet";
  blocks?: Block[];
  pushTitle?: string;
  pushBody?: string;
  channels?: string[];
}

interface Props {
  visitTags: string[];
  customSegments?: CustomSegmentDef[];
  onClose: () => void;
  onCreated: () => void;
  initialData?: QuickCampaignInitialData;
}

// ─── Constants ───────────────────────────────────────────────────────────────

const ACCENT = "#5865F2";
const T = { text: "#1C1C1E", textTer: "#8E8E93" };

const BLOCK_LABELS: Record<BlockType, string> = {
  title: "Titre", text: "Texte", image: "Image", cta: "Bouton CTA", spacer: "Espaceur",
};

const BLOCK_DEFAULTS = {
  title:  { type: "title"  as const, level: "h1"    as const, text: "Votre titre", align: "left" as const, color: "#1C1C1E" },
  text:   { type: "text"   as const, content: "Bonjour {firstName},\n\nVotre message ici." },
  image:  { type: "image"  as const, url: "", alt: "", ratio: "16/9" as const, caption: "", zoom: 1, offsetX: 50, offsetY: 50 },
  cta:    { type: "cta"    as const, label: "Voir l'offre", url: "#", color: ACCENT, radius: 8, align: "center" as const },
  spacer: { type: "spacer" as const, height: 24 },
};

const ADD_BLOCKS: { type: BlockType; label: string; icon: string }[] = [
  { type: "title",  label: "Titre",      icon: "T" },
  { type: "text",   label: "Texte",      icon: "¶" },
  { type: "image",  label: "Image",      icon: "🖼" },
  { type: "cta",    label: "Bouton CTA", icon: "→" },
  { type: "spacer", label: "Espaceur",   icon: "—" },
];

function genId() { return Math.random().toString(36).slice(2, 9); }

function injectVars(text: string) {
  return text
    .replace(/\{firstName\}/g, "Marie")
    .replace(/\{petName\}/g, "Luna")
    .replace(/\{shopName\}/g, "Ma Boutique")
    .replace(/\{points\}/g, "120")
    .replace(/\{reward\}/g, "Shampooing offert");
}

// ─── Block Preview ───────────────────────────────────────────────────────────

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
    return (
      <div>
        <div style={{ position: "relative", paddingTop: ratioMap[block.ratio], background: "#F2F2F7", borderRadius: 8, overflow: "hidden" }}>
          {block.url ? (
            // eslint-disable-next-line @next/next/no-img-element
            <img src={block.url} alt={block.alt} style={{ position: "absolute", inset: 0, width: "100%", height: "100%", objectFit: "cover" }} />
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
  if (block.type === "spacer") {
    return <div style={{ height: block.height }} />;
  }
  return null;
}

// ─── Image Block Editor ──────────────────────────────────────────────────────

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
    const overflow = zoom - 1;
    if (overflow < 0.01) return;
    const newOx = Math.max(0, Math.min(100, dragRef.current.ox - (dx / (overflow * previewW)) * 100));
    const newOy = Math.max(0, Math.min(100, dragRef.current.oy - (dy / (overflow * previewH)) * 100));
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
            <p className="text-xs" style={{ color: "#8E8E93" }}>Changer l&apos;image</p>
          </div>
        ) : (
          <div className="flex flex-col items-center gap-1">
            <Upload style={{ height: 18, width: 18, color: "#AEAEB2" }} />
            <p className="text-xs" style={{ color: "#AEAEB2" }}>Uploader une image</p>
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
          <p className="text-xs" style={{ color: "#8E8E93" }}>
            Cadrage <span style={{ color: "#AEAEB2" }}>· glisser pour déplacer</span>
          </p>
          <div
            onMouseDown={onMouseDown}
            onMouseMove={onMouseMove}
            onMouseUp={onMouseUp}
            onMouseLeave={onMouseUp}
            className="rounded-xl overflow-hidden select-none"
            style={{
              width: previewW,
              height: previewH,
              backgroundImage: `url(${block.url})`,
              backgroundSize: `${zoom * 100}%`,
              backgroundPosition: `${offsetX}% ${offsetY}%`,
              backgroundRepeat: "no-repeat",
              cursor: zoom > 1.01 ? "grab" : "default",
              border: "1px solid #E5E5EA",
            }}
          />
          {/* Zoom slider */}
          <div className="flex items-center gap-2">
            <span className="text-sm">🔍</span>
            <input
              type="range" min={100} max={300} step={5}
              value={Math.round(zoom * 100)}
              onChange={e => onChange({ ...block, zoom: Number(e.target.value) / 100 })}
              className="flex-1 accent-[#5865F2]"
            />
            <span className="text-xs w-9 text-right tabular-nums" style={{ color: T.textTer }}>
              {Math.round(zoom * 100)}%
            </span>
          </div>
        </div>
      )}
    </div>
  );
}

// ─── Block Editor ────────────────────────────────────────────────────────────

function BlockEditor({ block, onChange }: { block: Block; onChange: (b: Block) => void }) {
  const inputStyle = { background: "#F8F9FA", border: "1px solid #E5E5EA", color: T.text };
  const inputClass = "w-full rounded-lg px-3 py-2 text-sm outline-none";
  const textareaRef = useRef<HTMLTextAreaElement>(null);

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

  const insertVar = (tag: string) => {
    const el = textareaRef.current;
    if (block.type !== "text") return;
    if (!el) { onChange({ ...block, content: (block as { content: string }).content + tag }); return; }
    const start = el.selectionStart;
    const end = el.selectionEnd;
    const content = (block as { content: string }).content;
    const next = content.slice(0, start) + tag + content.slice(end);
    onChange({ ...block, content: next } as Block);
    setTimeout(() => { el.focus(); el.setSelectionRange(start + tag.length, start + tag.length); }, 0);
  };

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
      <div className="space-y-1.5 pt-2">
        <textarea ref={textareaRef} value={block.content} onChange={e => onChange({ ...block, content: e.target.value })}
          rows={4} placeholder="Texte…"
          className="w-full rounded-lg px-3 py-2 text-sm outline-none resize-none" style={inputStyle} />
        <div className="flex flex-wrap gap-1">
          {["{firstName}", "{shopName}", "{points}", "{reward}"].map(tag => (
            <button key={tag} onClick={() => insertVar(tag)}
              className="rounded-md px-1.5 py-0.5 text-[10px] font-mono font-semibold"
              style={{ background: "#EEF0FF", color: ACCENT }}>
              {tag}
            </button>
          ))}
        </div>
      </div>
    );
  }
  if (block.type === "image") return <ImageBlockEditor block={block} onChange={onChange} />;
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

// ─── Block Row ───────────────────────────────────────────────────────────────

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
    block.type === "cta"   && block.label ? ` — ${block.label}` : "";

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

// ─── Email Preview ───────────────────────────────────────────────────────────

function EmailPreview({ blocks, campaignName }: { blocks: Block[]; campaignName: string }) {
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

// ─── Wallet Push Preview ─────────────────────────────────────────────────────

function WalletPushPreview({ pushTitle, pushBody }: { pushTitle: string; pushBody: string }) {
  const today = new Date().toLocaleDateString("fr-FR", { weekday: "long", day: "numeric", month: "long" });
  return (
    <div style={{ width: "100%", maxWidth: 320, background: "#1C1C1E", borderRadius: 40, overflow: "hidden", boxShadow: "0 8px 40px rgba(0,0,0,0.4)", padding: "40px 20px 28px" }}>
      <div style={{ display: "flex", justifyContent: "space-between", marginBottom: 20, padding: "0 4px" }}>
        <span style={{ color: "#fff", fontSize: 13, fontWeight: 600, fontFamily: "system-ui, sans-serif" }}>9:41</span>
        <span style={{ color: "rgba(255,255,255,0.6)", fontSize: 11, fontFamily: "system-ui, sans-serif" }}>●●● 100%</span>
      </div>
      <div style={{ textAlign: "center", marginBottom: 24 }}>
        <p style={{ margin: 0, color: "#fff", fontSize: 60, fontWeight: 200, fontFamily: "system-ui, sans-serif", letterSpacing: -2, lineHeight: 1 }}>9:41</p>
        <p style={{ margin: "6px 0 0", color: "rgba(255,255,255,0.55)", fontSize: 14, fontFamily: "system-ui, sans-serif" }}>{today}</p>
      </div>
      <div style={{ background: "rgba(255,255,255,0.15)", backdropFilter: "blur(20px)", borderRadius: 16, padding: "12px 14px", border: "1px solid rgba(255,255,255,0.18)" }}>
        <div style={{ display: "flex", alignItems: "flex-start", gap: 10 }}>
          <div style={{ width: 36, height: 36, borderRadius: 9, background: ACCENT, display: "flex", alignItems: "center", justifyContent: "center", flexShrink: 0, fontSize: 18 }}>🎁</div>
          <div style={{ flex: 1, minWidth: 0 }}>
            <div style={{ display: "flex", justifyContent: "space-between" }}>
              <p style={{ margin: 0, fontSize: 12, fontWeight: 600, color: "#fff", fontFamily: "system-ui, sans-serif" }}>Ma Boutique</p>
              <p style={{ margin: 0, fontSize: 10, color: "rgba(255,255,255,0.45)", fontFamily: "system-ui, sans-serif" }}>À l&apos;instant</p>
            </div>
            <p style={{ margin: "3px 0 0", fontSize: 13, fontWeight: 600, color: "#fff", fontFamily: "system-ui, sans-serif", lineHeight: 1.3 }}>
              {injectVars(pushTitle) || <span style={{ color: "rgba(255,255,255,0.35)" }}>Titre de la notification</span>}
            </p>
            {pushBody && <p style={{ margin: "3px 0 0", fontSize: 12, color: "rgba(255,255,255,0.72)", fontFamily: "system-ui, sans-serif", lineHeight: 1.4 }}>{injectVars(pushBody)}</p>}
          </div>
        </div>
      </div>
      <div style={{ width: 120, height: 5, borderRadius: 3, background: "rgba(255,255,255,0.35)", margin: "24px auto 0" }} />
    </div>
  );
}

// ─── Helpers ─────────────────────────────────────────────────────────────────

/** "Prêt-à-porter > Bas > Jupes" → { path: "Prêt-à-porter > Bas", leaf: "Jupes" } */
function splitTagLabel(tag: string): { path: string; leaf: string } {
  const parts = tag.split(" > ").map(s => s.trim()).filter(Boolean);
  if (parts.length <= 1) return { path: "", leaf: tag };
  return { path: parts.slice(0, -1).join(" > "), leaf: parts[parts.length - 1] };
}

// ─── Compound Segment Builder ─────────────────────────────────────────────────

function SegmentBuilder({
  conditions, operators, visitTags, customSegments, posProducts,
  onChange, onOperatorToggle, estimate, estimating,
}: {
  conditions: SegmentCondition[];
  operators: ("and" | "or")[];   // length = conditions.length - 1, one per gap
  visitTags: string[];
  customSegments: CustomSegmentDef[];
  posProducts: string[];
  onChange: (c: SegmentCondition[], ops: ("and" | "or")[]) => void;
  onOperatorToggle: (gapIndex: number) => void;
  estimate: number | null;
  estimating: boolean;
}) {
  const [open, setOpen] = useState(false);
  const pickerRef = useRef<HTMLDivElement>(null);

  // Close picker on outside click
  useEffect(() => {
    if (!open) return;
    const handler = (e: MouseEvent) => {
      if (pickerRef.current && !pickerRef.current.contains(e.target as Node)) setOpen(false);
    };
    document.addEventListener("mousedown", handler);
    return () => document.removeEventListener("mousedown", handler);
  }, [open]);

  const addCondition = (c: SegmentCondition) => {
    if (conditions.some(x => x.type === c.type && x.value === c.value)) return;
    // Inherit the last operator as default for the new gap
    const newOps = [...operators, operators[operators.length - 1] ?? "and"];
    onChange([...conditions, c], newOps);
    setOpen(false);
  };

  const remove = (idx: number) => {
    const newConds = conditions.filter((_, i) => i !== idx);
    // Remove the operator at gap idx (or idx-1 if last)
    const newOps = operators.filter((_, i) => i !== (idx === 0 ? 0 : idx - 1)).slice(0, newConds.length - 1);
    onChange(newConds, newOps);
  };

  const existingKeys = new Set(conditions.map(c => `${c.type}:${c.value}`));

  return (
    <div>
      <p className="text-xs font-semibold mb-2" style={{ color: T.textTer }}>Audience</p>

      {/* Pills with inline operators between them */}
      <div className="flex flex-wrap items-center gap-1.5 mb-2">
        {conditions.length === 0 ? (
          <span className="rounded-full px-2.5 py-1 text-xs font-semibold"
            style={{ background: "#F2F2F7", color: T.textTer }}>
            👥 Tous les clients
          </span>
        ) : (
          conditions.map((c, i) => {
            const leaf = c.type === "tag" ? splitTagLabel(c.label).leaf : c.label;
            const op = operators[i - 1]; // operator BEFORE this condition
            return (
              <span key={i} className="contents">
                {/* Inline operator badge between conditions */}
                {i > 0 && (
                  <button
                    onClick={() => onOperatorToggle(i - 1)}
                    className="rounded-full px-2 py-0.5 text-xs font-black uppercase tracking-wide transition-all hover:opacity-80 active:scale-95"
                    style={op === "and"
                      ? { background: ACCENT, color: "#fff" }
                      : { background: "#34C759", color: "#fff" }}
                    title="Cliquer pour basculer ET / OU"
                  >
                    {op === "and" ? "ET" : "OU"}
                  </button>
                )}
                <span className="flex items-center gap-1 rounded-full px-2.5 py-1 text-xs font-semibold"
                  style={{ background: c.type === "tag" ? "#F0FDF4" : c.type === "product" ? "#FFF7ED" : "#EEF0FF", color: c.type === "tag" ? "#15803D" : c.type === "product" ? "#C2410C" : ACCENT }}>
                  {c.icon} {leaf}
                  <button onClick={() => remove(i)} className="ml-0.5 text-sm leading-none hover:opacity-60">×</button>
                </span>
              </span>
            );
          })
        )}

        {/* Add condition button */}
        <div className="relative" ref={pickerRef}>
          <button onClick={() => setOpen(v => !v)}
            className="flex items-center gap-1 rounded-full px-2.5 py-1 text-xs font-semibold transition-all"
            style={{ background: open ? ACCENT : "#F2F2F7", color: open ? "#fff" : T.textTer, border: "1px dashed #C7C7CC" }}>
            <Plus className="h-3 w-3" /> Filtre
          </button>

          {open && (
            <div className="absolute left-0 top-full z-30 mt-1 w-72 rounded-xl overflow-hidden"
              style={{ border: "1px solid #E5E5EA", background: "#FFFFFF", boxShadow: "0 4px 16px rgba(0,0,0,0.10)" }}>
              <div className="p-3 space-y-3 max-h-72 overflow-y-auto">

                {/* Predefined segments */}
                <div>
                  <p className="text-xs font-bold tracking-wide mb-1.5" style={{ color: T.textTer }}>SEGMENTS</p>
                  <div className="flex flex-wrap gap-1.5">
                    {SEGMENT_DEFS.map(s => {
                      const key = `rfm:${s.id}`;
                      const already = existingKeys.has(key);
                      return (
                        <button key={s.id}
                          onClick={() => !already && addCondition({ type: "rfm", value: s.id, label: s.label, icon: s.icon })}
                          className="rounded-full px-2.5 py-1 text-xs font-semibold transition-all"
                          style={already
                            ? { background: "#EEF0FF", color: ACCENT, opacity: 0.5, cursor: "default" }
                            : { background: "#F2F2F7", color: T.text }}>
                          {s.icon} {s.label}
                          {already && <Check className="inline h-3 w-3 ml-1" />}
                        </button>
                      );
                    })}
                  </div>
                </div>

                {/* Custom segments */}
                {customSegments.length > 0 && (
                  <div>
                    <p className="text-xs font-bold tracking-wide mb-1.5" style={{ color: T.textTer }}>MES SEGMENTS</p>
                    <div className="flex flex-wrap gap-1.5">
                      {customSegments.map(s => {
                        const key = `rfm:custom_segment:${s.id}`;
                        const already = existingKeys.has(key);
                        return (
                          <button key={s.id}
                            onClick={() => !already && addCondition({ type: "rfm", value: `custom_segment:${s.id}`, label: s.label, icon: s.icon })}
                            className="rounded-full px-2.5 py-1 text-xs font-semibold transition-all"
                            style={already
                              ? { background: s.badgeBg, color: s.badgeColor, opacity: 0.5, cursor: "default" }
                              : { background: s.badgeBg, color: s.badgeColor }}>
                            {s.icon} {s.label}
                            {already && <Check className="inline h-3 w-3 ml-1" />}
                          </button>
                        );
                      })}
                    </div>
                  </div>
                )}

                {/* Tag affinities */}
                {visitTags.length > 0 && (
                  <div>
                    <p className="text-xs font-bold tracking-wide mb-1.5" style={{ color: T.textTer }}>AFFINITÉ CATÉGORIE</p>
                    <div className="flex flex-wrap gap-1.5">
                      {visitTags.map(tag => {
                        const key = `tag:${tag}`;
                        const already = existingKeys.has(key);
                        const { leaf } = splitTagLabel(tag);
                        return (
                          <button key={tag}
                            onClick={() => !already && addCondition({ type: "tag", value: tag, label: tag, icon: "🏷️" })}
                            className="rounded-full px-2.5 py-1 text-xs font-semibold transition-all"
                            style={already
                              ? { background: "#F0FDF4", color: "#15803D", opacity: 0.5, cursor: "default" }
                              : { background: "#F2F2F7", color: T.text }}>
                            🏷️ {leaf}
                            {already && <Check className="inline h-3 w-3 ml-1" />}
                          </button>
                        );
                      })}
                    </div>
                  </div>
                )}

                {/* Articles SumUp */}
                {posProducts.length > 0 && (
                  <div>
                    <p className="text-xs font-bold tracking-wide mb-1.5" style={{ color: T.textTer }}>A ACHETÉ L'ARTICLE</p>
                    <div className="flex flex-wrap gap-1.5">
                      {posProducts.map(product => {
                        const key = `product:${product}`;
                        const already = existingKeys.has(key);
                        return (
                          <button key={product}
                            onClick={() => !already && addCondition({ type: "product", value: product, label: product, icon: "🛍️" })}
                            className="rounded-full px-2.5 py-1 text-xs font-semibold transition-all"
                            style={already
                              ? { background: "#FFF7ED", color: "#C2410C", opacity: 0.5, cursor: "default" }
                              : { background: "#F2F2F7", color: T.text }}>
                            🛍️ {product}
                            {already && <Check className="inline h-3 w-3 ml-1" />}
                          </button>
                        );
                      })}
                    </div>
                  </div>
                )}
              </div>
              <button onClick={() => setOpen(false)}
                className="w-full py-2 text-xs text-center"
                style={{ borderTop: "1px solid #F2F2F7", color: T.textTer }}>
                Fermer
              </button>
            </div>
          )}
        </div>
      </div>

      {/* Hint when 2+ conditions */}
      {conditions.length >= 2 && (
        <p className="text-xs mb-1.5" style={{ color: "#AEAEB2" }}>
          Cliquez sur ET / OU pour changer la logique entre deux filtres.
        </p>
      )}

      {/* Estimate */}
      <p className="text-xs" style={{ color: ACCENT, minHeight: 16 }}>
        {estimating ? "Calcul…" : estimate !== null
          ? `≈ ${estimate} client${estimate > 1 ? "s" : ""} ciblé${estimate > 1 ? "s" : ""}`
          : ""}
      </p>
    </div>
  );
}

// ─── Customer Selector ────────────────────────────────────────────────────────

function CustomerSelector({
  selected, onAdd, onRemove,
}: {
  selected: CustomerInfo[];
  onAdd: (c: CustomerInfo) => void;
  onRemove: (id: string) => void;
}) {
  const [query, setQuery] = useState("");
  const [results, setResults] = useState<CustomerInfo[]>([]);
  const [loading, setLoading] = useState(false);
  const timerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const selectedIds = new Set(selected.map(c => c.id));

  useEffect(() => {
    if (timerRef.current) clearTimeout(timerRef.current);
    if (query.trim().length < 2) { setResults([]); return; }
    timerRef.current = setTimeout(async () => {
      setLoading(true);
      try {
        const res = await fetch(`/api/admin/customers?q=${encodeURIComponent(query)}&limit=8`);
        const data = await res.json() as { customers: CustomerInfo[] };
        setResults((data.customers ?? []).filter(c => !selectedIds.has(c.id)));
      } catch { /* ignore */ }
      setLoading(false);
    }, 280);
  }, [query]); // eslint-disable-line react-hooks/exhaustive-deps

  return (
    <div className="space-y-2">
      {/* Pills clients sélectionnés */}
      {selected.length > 0 && (
        <div className="flex flex-wrap gap-1.5">
          {selected.map(c => (
            <span
              key={c.id}
              className="flex items-center gap-1 rounded-full px-2.5 py-1 text-xs font-semibold"
              style={{ background: "#EEF0FF", color: ACCENT }}
            >
              👤 {customerDisplayName(c)}
              <button
                onClick={() => onRemove(c.id)}
                className="ml-0.5 text-sm leading-none hover:opacity-60"
              >
                ×
              </button>
            </span>
          ))}
        </div>
      )}

      {/* Champ de recherche */}
      <div className="relative">
        <div className="relative">
          <Search
            className="absolute left-3 top-1/2 -translate-y-1/2 h-3.5 w-3.5"
            style={{ color: T.textTer }}
          />
          <input
            type="text"
            value={query}
            onChange={e => setQuery(e.target.value)}
            placeholder="Rechercher par nom ou email…"
            className="w-full rounded-xl py-2.5 pl-8 pr-9 text-sm outline-none"
            style={{ background: "#F8F9FA", border: "1px solid #E5E5EA", color: T.text }}
          />
          {loading && (
            <div
              className="absolute right-3 top-1/2 -translate-y-1/2 h-3.5 w-3.5 animate-spin rounded-full border-2 border-t-transparent"
              style={{ borderColor: "#E5E5EA", borderTopColor: ACCENT }}
            />
          )}
        </div>

        {/* Dropdown résultats */}
        {results.length > 0 && (
          <div
            className="absolute left-0 right-0 top-full z-30 mt-1 rounded-xl overflow-hidden"
            style={{ border: "1px solid #E5E5EA", background: "#FFFFFF", boxShadow: "0 4px 16px rgba(0,0,0,0.10)" }}
          >
            {results.map(c => (
              <button
                key={c.id}
                onClick={() => { onAdd(c); setQuery(""); setResults([]); }}
                className="flex w-full items-center gap-3 px-4 py-2.5 text-left transition-colors hover:bg-[#F8F9FA]"
              >
                <div
                  className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full text-xs font-bold"
                  style={{ background: "#EEF0FF", color: ACCENT }}
                >
                  {(c.first_name?.[0] ?? c.email[0] ?? "?").toUpperCase()}
                </div>
                <div className="min-w-0 flex-1">
                  <p className="text-sm font-semibold truncate" style={{ color: T.text }}>
                    {customerDisplayName(c)}
                  </p>
                  <p className="text-xs truncate" style={{ color: T.textTer }}>{c.email}</p>
                </div>
                <Plus className="h-3.5 w-3.5 shrink-0" style={{ color: ACCENT }} />
              </button>
            ))}
          </div>
        )}
      </div>

      {selected.length === 0 && (
        <p className="text-xs" style={{ color: "#AEAEB2" }}>
          Tapez au moins 2 caractères pour chercher un client.
        </p>
      )}
    </div>
  );
}

// ─── Layout Components (module-level to avoid focus loss on re-render) ────────

function StepProgressBar({ current }: { current: 1 | 2 | 3 }) {
  const steps = [
    { n: 1, label: "Email" },
    { n: 2, label: "Apple" },
    { n: 3, label: "Web" },
  ];
  return (
    <div className="flex items-center justify-center gap-2 mb-6">
      {steps.map((s, i) => (
        <span key={s.n} className="contents">
          {i > 0 && (
            <div className="h-px w-8" style={{ background: current > s.n - 1 ? ACCENT : "#E5E5EA" }} />
          )}
          <div
            className="flex items-center gap-1.5 rounded-full px-3 py-1 text-xs font-bold"
            style={
              s.n === current
                ? { background: ACCENT, color: "#fff" }
                : s.n < current
                  ? { background: "#EEF0FF", color: ACCENT }
                  : { background: "#F2F2F7", color: T.textTer }
            }
          >
            {s.n < current && <Check className="h-3 w-3" />}
            {s.label}
          </div>
        </span>
      ))}
    </div>
  );
}

function FullScreenShell({ children, onClose, campaignName }: { children: React.ReactNode; onClose: () => void; campaignName: string }) {
  return (
    <div className="fixed inset-0 z-50 flex flex-col" style={{ background: "#F5F5F5" }}>
      {/* Top bar */}
      <div className="flex items-center gap-3 px-5 py-3 shrink-0"
        style={{ background: "#FFFFFF", borderBottom: "1px solid #E5E5EA" }}>
        <button onClick={onClose} className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full"
          style={{ background: "#F2F2F7" }}>
          <X className="h-4 w-4" style={{ color: T.textTer }} />
        </button>
        <p className="flex-1 text-sm font-semibold truncate" style={{ color: T.text }}>
          {campaignName.trim() || "Nouvelle campagne"}
        </p>
      </div>
      {children}
    </div>
  );
}

function CenteredBody({ children }: { children: React.ReactNode }) {
  return (
    <div className="flex flex-1 items-start justify-center overflow-y-auto py-10 px-4">
      <div className="w-full max-w-2xl">
        {children}
      </div>
    </div>
  );
}

function BottomBar({ children }: { children: React.ReactNode }) {
  return (
    <div className="shrink-0 flex items-center justify-between gap-3 px-6 py-4"
      style={{ background: "#FFFFFF", borderTop: "1px solid #E5E5EA" }}>
      {children}
    </div>
  );
}

function BtnBack({ onClick }: { onClick: () => void }) {
  return (
    <button onClick={onClick}
      className="flex items-center gap-1.5 rounded-xl px-4 py-2 text-sm font-semibold"
      style={{ background: "#F2F2F7", color: T.text }}>
      ← Retour
    </button>
  );
}

function BtnSkip({ onClick }: { onClick: () => void }) {
  return (
    <button onClick={onClick}
      className="rounded-xl px-4 py-2 text-sm font-semibold"
      style={{ color: T.textTer }}>
      Passer cette étape
    </button>
  );
}

function BtnNext({ onClick, label = "Continuer →" }: { onClick: () => void; label?: string }) {
  return (
    <button onClick={onClick}
      className="flex items-center gap-2 rounded-xl px-5 py-2 text-sm font-bold text-white"
      style={{ background: "#34C759" }}>
      {label}
    </button>
  );
}

// ─── Main Component ───────────────────────────────────────────────────────────

export function QuickCampaign({ visitTags, customSegments = [], onClose, onCreated, initialData }: Props) {
  const [step, setStep] = useState(0); // 0=audience, 1=email, 2=apple, 3=web, 4=summary
  const [campaignName, setCampaignName] = useState(initialData?.campaignName ?? "");

  // Email
  const [emailSubject, setEmailSubject] = useState(initialData?.emailSubject ?? "");
  const [emailBlocks, setEmailBlocks] = useState<Block[]>(
    initialData?.emailBlocks ?? initialData?.blocks ??
    [{ type: "text", id: genId(), content: "Bonjour {firstName},\n\nVotre message ici." }]
  );
  const [emailEnabled, setEmailEnabled] = useState(
    initialData?.emailBlocks != null || initialData?.blocks != null || !initialData?.mode || initialData.mode === "email"
  );
  const [selectedBlockId, setSelectedBlockId] = useState<string | null>(null);
  const [showAddMenu, setShowAddMenu] = useState(false);

  // Undo bloc supprimé
  const [lastDeleted, setLastDeleted] = useState<{ block: Block; idx: number } | null>(null);
  const undoTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  // Apple push
  const [applePushEnabled, setApplePushEnabled] = useState(initialData?.applePush != null || initialData?.pushTitle != null);
  const [appleTitle, setAppleTitle] = useState(initialData?.applePush?.title ?? initialData?.pushTitle ?? "");
  const [appleBody, setAppleBody] = useState(initialData?.applePush?.body ?? initialData?.pushBody ?? "");

  // Web push
  const [webPushEnabled, setWebPushEnabled] = useState(initialData?.webPush != null);
  const [webTitle, setWebTitle] = useState(initialData?.webPush?.title ?? "");
  const [webBody, setWebBody] = useState(initialData?.webPush?.body ?? "");

  // Audience
  const [segmentConditions, setSegmentConditions] = useState<SegmentCondition[]>(initialData?.segmentConditions ?? []);
  const [segmentOperators, setSegmentOperators] = useState<("and" | "or")[]>(initialData?.segmentOperators ?? []);
  const [targeting, setTargeting] = useState<"segment" | "specific">(
    (initialData?.specificCustomers?.length ?? 0) > 0 ? "specific" : "segment"
  );
  const [specificCustomers, setSpecificCustomers] = useState<CustomerInfo[]>(initialData?.specificCustomers ?? []);
  const [estimate, setEstimate] = useState<number | null>(null);
  const [estimating, setEstimating] = useState(false);

  // Channel availability (checked at mount via preview API)
  const [channelsAvailable, setChannelsAvailable] = useState<{ apple: boolean; web: boolean }>({ apple: true, web: true });

  // Articles SumUp (chargés au mount)
  const [posProducts, setPosProducts] = useState<string[]>([]);

  // Summary / send
  const [channelPreview, setChannelPreview] = useState<{
    total: number; email: number; apple: number; web: number; none: number;
  } | null>(null);
  const [loadingPreview, setLoadingPreview] = useState(false);
  const [saving, setSaving] = useState(false);
  const [sendError, setSendError] = useState<string | null>(null);
  const [sentSuccess, setSentSuccess] = useState(false);
  const [sentTotal, setSentTotal] = useState(0);

  // ── Helpers ──────────────────────────────────────────────────────────────

  const effectiveOperator = (ops: ("and" | "or")[]): "and" | "or" => {
    const orCount = ops.filter(o => o === "or").length;
    return orCount > ops.length / 2 ? "or" : "and";
  };

  const fetchEstimate = (conditions: SegmentCondition[], ops: ("and" | "or")[]) => {
    setEstimating(true);
    if (conditions.length === 0) {
      fetch("/api/admin/campaigns/estimate?segment=tous")
        .then(r => r.json())
        .then((d: { count: number }) => { setEstimate(d.count); setEstimating(false); })
        .catch(() => setEstimating(false));
      return;
    }
    fetch("/api/admin/campaigns/estimate", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        conditions: conditions.map(c => ({ type: c.type, value: c.value })),
        operator: effectiveOperator(ops),
      }),
    })
      .then(r => r.json())
      .then((d: { count: number }) => { setEstimate(d.count); setEstimating(false); })
      .catch(() => setEstimating(false));
  };

  useEffect(() => {
    fetchEstimate([], []);
    // Check channel availability (apple + web) with empty segment
    fetch("/api/admin/campaigns/preview", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ segment_type: "tous", segment_rules: null, has_email: false, has_apple: true, has_web: true }),
    })
      .then(r => r.ok ? r.json() : null)
      .then((d: { apple: number; web: number } | null) => {
        if (d) setChannelsAvailable({ apple: d.apple > 0, web: d.web > 0 });
      })
      .catch(() => null);
    // Charger les articles SumUp pour le picker d'audience
    fetch("/api/admin/pos/products")
      .then(r => r.ok ? r.json() : [])
      .then((d: string[]) => { if (Array.isArray(d)) setPosProducts(d); })
      .catch(() => null);
  }, []); // eslint-disable-line react-hooks/exhaustive-deps

  const handleConditionsChange = (conditions: SegmentCondition[], ops: ("and" | "or")[]) => {
    setSegmentConditions(conditions);
    setSegmentOperators(ops);
    fetchEstimate(conditions, ops);
  };

  const handleOperatorToggle = (gapIndex: number) => {
    const newOps = segmentOperators.map((op, i) => i === gapIndex ? (op === "and" ? "or" : "and") : op);
    setSegmentOperators(newOps);
    fetchEstimate(segmentConditions, newOps);
  };

  const addBlock = (type: BlockType) => {
    const newBlock = { ...BLOCK_DEFAULTS[type], id: genId() } as Block;
    setEmailBlocks(prev => [...prev, newBlock]);
    setSelectedBlockId(newBlock.id);
    setShowAddMenu(false);
  };

  const updateBlock = (updated: Block) => setEmailBlocks(prev => prev.map(b => b.id === updated.id ? updated : b));

  const deleteBlock = (id: string) => {
    setEmailBlocks(prev => {
      const idx = prev.findIndex(b => b.id === id);
      if (idx < 0) return prev;
      const block = prev[idx];
      // Store for undo
      if (undoTimerRef.current) clearTimeout(undoTimerRef.current);
      setLastDeleted({ block, idx });
      undoTimerRef.current = setTimeout(() => setLastDeleted(null), 5000);
      const next = prev.filter(b => b.id !== id);
      if (selectedBlockId === id) setSelectedBlockId(next[0]?.id ?? null);
      return next;
    });
  };

  const undoDelete = () => {
    if (!lastDeleted) return;
    if (undoTimerRef.current) clearTimeout(undoTimerRef.current);
    setEmailBlocks(prev => {
      const next = [...prev];
      next.splice(lastDeleted.idx, 0, lastDeleted.block);
      return next;
    });
    setSelectedBlockId(lastDeleted.block.id);
    setLastDeleted(null);
  };

  const moveBlock = (id: string, dir: -1 | 1) => {
    setEmailBlocks(prev => {
      const idx = prev.findIndex(b => b.id === id);
      if (idx < 0) return prev;
      const next = [...prev];
      const target = idx + dir;
      if (target < 0 || target >= next.length) return prev;
      [next[idx], next[target]] = [next[target], next[idx]];
      return next;
    });
  };

  const buildSegmentParams = () => {
    const isSpecific = targeting === "specific";
    if (isSpecific) {
      return { segment_type: "specific", segment_rules: { customer_ids: specificCustomers.map(c => c.id) } };
    }
    const hasCompound = segmentConditions.length > 1 || (segmentConditions.length === 1 && segmentConditions[0].type === "tag");
    const segment_type = segmentConditions.length === 0
      ? "tous"
      : segmentConditions.length === 1 && segmentConditions[0].type === "rfm"
        ? segmentConditions[0].value
        : "custom";
    const segment_rules = hasCompound
      ? {
          conditions: segmentConditions.map(c => ({ type: c.type, value: c.value })),
          operators: segmentOperators,
          operator: effectiveOperator(segmentOperators),
        }
      : null;
    return { segment_type, segment_rules };
  };

  const fetchChannelPreview = async () => {
    setLoadingPreview(true);
    setChannelPreview(null);
    try {
      const { segment_type, segment_rules } = buildSegmentParams();
      const res = await fetch("/api/admin/campaigns/preview", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          segment_type,
          segment_rules,
          has_email: emailEnabled,
          has_apple: applePushEnabled,
          has_web: webPushEnabled,
        }),
      });
      const data = await res.json() as { total: number; email: number; apple: number; web: number; none: number };
      setChannelPreview(data);
    } catch { /* ignore */ }
    setLoadingPreview(false);
  };

  useEffect(() => {
    if (step === 4) { fetchChannelPreview(); }
  }, [step]); // eslint-disable-line react-hooks/exhaustive-deps

  const handleSend = async () => {
    setSaving(true);
    setSendError(null);

    const offer = {
      ...(emailEnabled && emailBlocks.length > 0 ? { email: { subject: emailSubject.trim() || undefined, blocks: emailBlocks } } : {}),
      ...(applePushEnabled && appleTitle.trim() ? { apple_push: { title: appleTitle.trim(), body: appleBody.trim() } } : {}),
      ...(webPushEnabled && webTitle.trim() ? { web_push: { title: webTitle.trim(), body: webBody.trim() } } : {}),
      // Legacy compat
      mode: emailEnabled ? "email" : "wallet",
      blocks: emailEnabled ? emailBlocks : [],
      pushTitle: applePushEnabled ? appleTitle : webTitle,
      pushBody: applePushEnabled ? appleBody : webBody,
    };

    const channels = [
      ...(emailEnabled && emailBlocks.length > 0 ? ["email"] : []),
      ...(applePushEnabled && appleTitle.trim() ? ["apple_wallet"] : []),
      ...(webPushEnabled && webTitle.trim() ? ["web_push"] : []),
    ];

    const { segment_type, segment_rules } = buildSegmentParams();

    try {
      const res = await fetch("/api/admin/campaigns", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          name: campaignName.trim() || "Nouveau message",
          type: "ponctuelle",
          objective: "promouvoir",
          status: "active",
          segment_type,
          segment_rules,
          offer,
          channels,
          timing: { immediate: true },
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        setSendError(data?.error ?? `Erreur ${res.status}`);
        setSaving(false);
        return;
      }
      // Show success overlay then close
      const total = channelPreview?.total ?? estimate ?? 0;
      setSentTotal(total);
      setSentSuccess(true);
      onCreated();
      setTimeout(() => { onClose(); }, 2200);
    } catch {
      setSendError("Erreur réseau — veuillez réessayer.");
      setSaving(false);
    }
  };

  const canSendFinal =
    !saving &&
    (emailEnabled || applePushEnabled || webPushEnabled) &&
    (emailEnabled ? emailBlocks.length > 0 : true) &&
    (applePushEnabled ? appleTitle.trim().length > 0 : true) &&
    (webPushEnabled ? webTitle.trim().length > 0 : true);

  // ── Dynamic step navigation (skip unavailable push channels) ─────────────
  const nextAfterEmail   = channelsAvailable.apple ? 2 : (channelsAvailable.web ? 3 : 4);
  const nextAfterApple   = channelsAvailable.web ? 3 : 4;
  const prevOfSummary    = channelsAvailable.web ? 3 : (channelsAvailable.apple ? 2 : 1);
  const prevOfWeb        = channelsAvailable.apple ? 2 : 1;

  // ── Success overlay ───────────────────────────────────────────────────────
  if (sentSuccess) {
    return (
      <div className="fixed inset-0 z-50 flex items-center justify-center" style={{ background: "rgba(0,0,0,0.5)" }}>
        <div className="flex flex-col items-center gap-4 rounded-3xl px-10 py-10" style={{ background: "#FFFFFF" }}>
          <div className="flex h-16 w-16 items-center justify-center rounded-full" style={{ background: "#E8F8EE" }}>
            <Check className="h-8 w-8" style={{ color: "#15803D" }} />
          </div>
          <p className="text-xl font-bold text-center" style={{ color: "#1C1C1E" }}>Message envoyé !</p>
          <p className="text-sm text-center" style={{ color: "#8E8E93" }}>
            {sentTotal > 0 ? `${sentTotal} cliente${sentTotal > 1 ? "s" : ""} vont recevoir ce message.` : "Votre campagne est en cours d'envoi."}
          </p>
        </div>
      </div>
    );
  }

  // ── Step 0 — Audience ─────────────────────────────────────────────────────

  if (step === 0) {
    return (
      <FullScreenShell onClose={onClose} campaignName={campaignName}>
        <CenteredBody>
          <h2 className="text-2xl font-bold mb-1" style={{ color: T.text }}>À qui envoyer ?</h2>
          <p className="text-sm mb-6" style={{ color: T.textTer }}>Définissez le nom et l&apos;audience de votre campagne.</p>

          {/* Campaign name */}
          <div className="mb-6">
            <label className="text-xs font-semibold block mb-1.5" style={{ color: T.textTer }}>Nom de la campagne</label>
            <input
              type="text"
              value={campaignName}
              onChange={e => setCampaignName(e.target.value)}
              placeholder="Ex : Promo printemps 2026…"
              autoFocus
              className="w-full rounded-xl px-4 py-3 text-sm outline-none"
              style={{ background: "#FFFFFF", border: "1px solid #E5E5EA", color: T.text }}
            />
          </div>

          {/* Audience toggle */}
          <div className="rounded-2xl p-5" style={{ background: "#FFFFFF", border: "1px solid #E5E5EA" }}>
            <div className="flex gap-2 mb-4">
              <button
                onClick={() => setTargeting("segment")}
                className="flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-semibold"
                style={targeting === "segment"
                  ? { background: ACCENT, color: "#fff" }
                  : { background: "#F2F2F7", color: T.textTer, border: "1px solid #E5E5EA" }}
              >
                <Users className="h-3 w-3" /> Par segment
              </button>
              <button
                onClick={() => setTargeting("specific")}
                className="flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-semibold"
                style={targeting === "specific"
                  ? { background: ACCENT, color: "#fff" }
                  : { background: "#F2F2F7", color: T.textTer, border: "1px solid #E5E5EA" }}
              >
                <Search className="h-3 w-3" /> Clients spécifiques
              </button>
            </div>

            {targeting === "segment" ? (
              <SegmentBuilder
                conditions={segmentConditions}
                operators={segmentOperators}
                visitTags={visitTags}
                customSegments={customSegments}
                posProducts={posProducts}
                onChange={handleConditionsChange}
                onOperatorToggle={handleOperatorToggle}
                estimate={estimate}
                estimating={estimating}
              />
            ) : (
              <>
                <CustomerSelector
                  selected={specificCustomers}
                  onAdd={c => setSpecificCustomers(prev => [...prev, c])}
                  onRemove={id => setSpecificCustomers(prev => prev.filter(c => c.id !== id))}
                />
                <p className="text-xs mt-1" style={{ color: ACCENT, minHeight: 16 }}>
                  {specificCustomers.length > 0
                    ? `${specificCustomers.length} client${specificCustomers.length > 1 ? "s" : ""} sélectionné${specificCustomers.length > 1 ? "s" : ""}`
                    : ""}
                </p>
              </>
            )}
          </div>
        </CenteredBody>
        <BottomBar>
          <div />
          <BtnNext onClick={() => setStep(1)} label="Suivant →" />
        </BottomBar>
      </FullScreenShell>
    );
  }

  // ── Step 1 — Email ────────────────────────────────────────────────────────

  if (step === 1) {
    return (
      <div className="fixed inset-0 z-50 flex flex-col" style={{ background: "#F5F5F5" }}>
        {/* Top bar */}
        <div className="flex items-center gap-3 px-5 py-3 shrink-0"
          style={{ background: "#FFFFFF", borderBottom: "1px solid #E5E5EA" }}>
          <button onClick={onClose} className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full"
            style={{ background: "#F2F2F7" }}>
            <X className="h-4 w-4" style={{ color: T.textTer }} />
          </button>
          <p className="flex-1 text-sm font-semibold truncate" style={{ color: T.text }}>
            {campaignName.trim() || "Nouvelle campagne"}
          </p>
          <StepProgressBar current={1} />
        </div>

        {/* 2-column body */}
        <div className="flex flex-1 min-h-0">
          {/* LEFT: Block builder */}
          <div className="flex flex-col overflow-y-auto shrink-0"
            style={{ width: 360, borderRight: "1px solid #E5E5EA", background: "#FFFFFF" }}>
            <div className="flex-1 p-4 space-y-2.5">
              {/* Email subject */}
              <div className="pb-1">
                <label className="text-xs font-semibold block mb-1" style={{ color: T.textTer }}>Objet de l&apos;email</label>
                <input
                  type="text"
                  value={emailSubject}
                  onChange={e => setEmailSubject(e.target.value)}
                  placeholder="Ex : Votre récompense vous attend 🎁"
                  className="w-full rounded-xl px-3 py-2 text-sm outline-none"
                  style={{ background: "#F8F9FA", border: "1px solid #E5E5EA", color: T.text }}
                />
              </div>
              {emailBlocks.map((block, idx) => (
                <BlockRow
                  key={block.id} block={block}
                  isSelected={selectedBlockId === block.id}
                  isFirst={idx === 0} isLast={idx === emailBlocks.length - 1}
                  onSelect={() => setSelectedBlockId(selectedBlockId === block.id ? null : block.id)}
                  onChange={updateBlock}
                  onDelete={() => deleteBlock(block.id)}
                  onMoveUp={() => moveBlock(block.id, -1)}
                  onMoveDown={() => moveBlock(block.id, 1)}
                />
              ))}

              {/* Undo toast */}
              {lastDeleted && (
                <div className="flex items-center justify-between rounded-xl px-3 py-2.5"
                  style={{ background: "#1C1C1E", color: "#FFFFFF" }}>
                  <span className="text-xs">Bloc supprimé</span>
                  <button onClick={undoDelete}
                    className="text-xs font-bold underline ml-3"
                    style={{ color: "#5865F2" }}>
                    Annuler
                  </button>
                </div>
              )}
              <div className="relative">
                <button onClick={() => setShowAddMenu(v => !v)}
                  className="flex w-full items-center justify-center gap-2 rounded-xl py-2.5 text-sm font-semibold"
                  style={{ border: `2px dashed ${showAddMenu ? ACCENT : "#C7C7CC"}`, color: showAddMenu ? ACCENT : T.textTer }}>
                  <Plus className="h-4 w-4" /> Ajouter un bloc
                </button>
                {showAddMenu && (
                  <div className="absolute left-0 right-0 top-full z-10 mt-1 rounded-xl overflow-hidden"
                    style={{ border: "1px solid #E5E5EA", background: "#FFFFFF", boxShadow: "0 4px 12px rgba(0,0,0,0.08)" }}>
                    {ADD_BLOCKS.map(({ type, label, icon }) => (
                      <button key={type} onClick={() => addBlock(type)}
                        className="flex w-full items-center gap-3 px-4 py-2.5 text-sm text-left transition-colors hover:bg-gray-50"
                        style={{ color: T.text }}>
                        <span className="w-5 text-center text-base">{icon}</span>
                        {label}
                      </button>
                    ))}
                  </div>
                )}
              </div>
            </div>
          </div>

          {/* RIGHT: Preview */}
          <div className="flex-1 flex items-center justify-center p-8 overflow-y-auto">
            <EmailPreview blocks={emailBlocks} campaignName={campaignName} />
          </div>
        </div>

        <BottomBar>
          <BtnBack onClick={() => setStep(0)} />
          <div className="flex items-center gap-2">
            <BtnSkip onClick={() => { setEmailEnabled(false); setStep(nextAfterEmail); }} />
            <BtnNext onClick={() => { setEmailEnabled(true); setStep(nextAfterEmail); }} />
          </div>
        </BottomBar>
      </div>
    );
  }

  // ── Step 2 — Apple Wallet Push ────────────────────────────────────────────

  if (step === 2) {
    return (
      <FullScreenShell onClose={onClose} campaignName={campaignName}>
        <CenteredBody>
          <div className="flex items-center gap-2 mb-4">
            <span className="rounded-full px-3 py-1 text-xs font-bold" style={{ background: "#EEF0FF", color: ACCENT }}>
              Étape 2/3
            </span>
          </div>

          <StepProgressBar current={2} />

          <div className="rounded-xl px-4 py-3 mb-6 text-sm font-medium"
            style={{ background: "#FFF8ED", border: "1px solid #FECF7A", color: "#92400E" }}>
            🍎 Notification sur l&apos;écran de verrouillage des clients iPhone qui ont installé leur carte
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
            {/* Form */}
            <div className="space-y-4">
              <div>
                <div className="flex items-center justify-between mb-1.5">
                  <label className="text-xs font-semibold" style={{ color: T.textTer }}>Titre</label>
                  <span className="text-xs tabular-nums" style={{ color: appleTitle.length > 60 ? "#FF3B30" : T.textTer }}>
                    {appleTitle.length}/60
                  </span>
                </div>
                <input
                  type="text"
                  value={appleTitle}
                  onChange={e => setAppleTitle(e.target.value.slice(0, 60))}
                  placeholder="Votre offre exclusive…"
                  className="w-full rounded-xl px-4 py-2.5 text-sm outline-none"
                  style={{ background: "#FFFFFF", border: "1px solid #E5E5EA", color: T.text }}
                />
              </div>
              <div>
                <div className="flex items-center justify-between mb-1.5">
                  <label className="text-xs font-semibold" style={{ color: T.textTer }}>Message</label>
                  <span className="text-xs tabular-nums" style={{ color: appleBody.length > 180 ? "#FF3B30" : T.textTer }}>
                    {appleBody.length}/180
                  </span>
                </div>
                <textarea
                  value={appleBody}
                  onChange={e => setAppleBody(e.target.value.slice(0, 180))}
                  placeholder="Bonjour {firstName}, votre récompense vous attend…"
                  rows={4}
                  className="w-full rounded-xl px-4 py-2.5 text-sm outline-none resize-none"
                  style={{ background: "#FFFFFF", border: "1px solid #E5E5EA", color: T.text }}
                />
              </div>
              <p className="text-xs" style={{ color: "#AEAEB2" }}>
                Variables : {"{firstName}"} {"{points}"}
              </p>
            </div>

            {/* Preview */}
            <div className="flex justify-center">
              <WalletPushPreview pushTitle={appleTitle} pushBody={appleBody} />
            </div>
          </div>
        </CenteredBody>
        <BottomBar>
          <BtnBack onClick={() => setStep(1)} />
          <div className="flex items-center gap-2">
            <BtnSkip onClick={() => { setApplePushEnabled(false); setStep(nextAfterApple); }} />
            <BtnNext onClick={() => { setApplePushEnabled(true); setStep(nextAfterApple); }} />
          </div>
        </BottomBar>
      </FullScreenShell>
    );
  }

  // ── Step 3 — Web Push ─────────────────────────────────────────────────────

  if (step === 3) {
    return (
      <FullScreenShell onClose={onClose} campaignName={campaignName}>
        <CenteredBody>
          <div className="flex items-center gap-2 mb-4">
            <span className="rounded-full px-3 py-1 text-xs font-bold" style={{ background: "#EEF0FF", color: ACCENT }}>
              Étape 3/3
            </span>
          </div>

          <StepProgressBar current={3} />

          <div className="rounded-xl px-4 py-3 mb-6 text-sm font-medium"
            style={{ background: "#F0F9FF", border: "1px solid #BAE6FD", color: "#075985" }}>
            📲 Notification navigateur (Android Chrome, desktop) pour les clients qui ont activé les notifications
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
            {/* Form */}
            <div className="space-y-4">
              <div>
                <div className="flex items-center justify-between mb-1.5">
                  <label className="text-xs font-semibold" style={{ color: T.textTer }}>Titre</label>
                  <span className="text-xs tabular-nums" style={{ color: webTitle.length > 60 ? "#FF3B30" : T.textTer }}>
                    {webTitle.length}/60
                  </span>
                </div>
                <input
                  type="text"
                  value={webTitle}
                  onChange={e => setWebTitle(e.target.value.slice(0, 60))}
                  placeholder="Votre offre exclusive…"
                  className="w-full rounded-xl px-4 py-2.5 text-sm outline-none"
                  style={{ background: "#FFFFFF", border: "1px solid #E5E5EA", color: T.text }}
                />
              </div>
              <div>
                <div className="flex items-center justify-between mb-1.5">
                  <label className="text-xs font-semibold" style={{ color: T.textTer }}>Message</label>
                  <span className="text-xs tabular-nums" style={{ color: webBody.length > 180 ? "#FF3B30" : T.textTer }}>
                    {webBody.length}/180
                  </span>
                </div>
                <textarea
                  value={webBody}
                  onChange={e => setWebBody(e.target.value.slice(0, 180))}
                  placeholder="Bonjour {firstName}, votre récompense vous attend…"
                  rows={4}
                  className="w-full rounded-xl px-4 py-2.5 text-sm outline-none resize-none"
                  style={{ background: "#FFFFFF", border: "1px solid #E5E5EA", color: T.text }}
                />
              </div>
              <p className="text-xs" style={{ color: "#AEAEB2" }}>
                Variables : {"{firstName}"} {"{points}"}
              </p>
            </div>

            {/* Preview — web push uses bell icon */}
            <div className="flex justify-center">
              <div style={{ width: "100%", maxWidth: 320, background: "#1C1C1E", borderRadius: 40, overflow: "hidden", boxShadow: "0 8px 40px rgba(0,0,0,0.4)", padding: "40px 20px 28px" }}>
                <div style={{ display: "flex", justifyContent: "space-between", marginBottom: 20, padding: "0 4px" }}>
                  <span style={{ color: "#fff", fontSize: 13, fontWeight: 600, fontFamily: "system-ui, sans-serif" }}>9:41</span>
                  <span style={{ color: "rgba(255,255,255,0.6)", fontSize: 11, fontFamily: "system-ui, sans-serif" }}>●●● 100%</span>
                </div>
                <div style={{ textAlign: "center", marginBottom: 24 }}>
                  <p style={{ margin: 0, color: "#fff", fontSize: 60, fontWeight: 200, fontFamily: "system-ui, sans-serif", letterSpacing: -2, lineHeight: 1 }}>9:41</p>
                  <p style={{ margin: "6px 0 0", color: "rgba(255,255,255,0.55)", fontSize: 14, fontFamily: "system-ui, sans-serif" }}>
                    {new Date().toLocaleDateString("fr-FR", { weekday: "long", day: "numeric", month: "long" })}
                  </p>
                </div>
                <div style={{ background: "rgba(255,255,255,0.15)", backdropFilter: "blur(20px)", borderRadius: 16, padding: "12px 14px", border: "1px solid rgba(255,255,255,0.18)" }}>
                  <div style={{ display: "flex", alignItems: "flex-start", gap: 10 }}>
                    <div style={{ width: 36, height: 36, borderRadius: 9, background: "#34C759", display: "flex", alignItems: "center", justifyContent: "center", flexShrink: 0, fontSize: 18 }}>🔔</div>
                    <div style={{ flex: 1, minWidth: 0 }}>
                      <div style={{ display: "flex", justifyContent: "space-between" }}>
                        <p style={{ margin: 0, fontSize: 12, fontWeight: 600, color: "#fff", fontFamily: "system-ui, sans-serif" }}>Ma Boutique</p>
                        <p style={{ margin: 0, fontSize: 10, color: "rgba(255,255,255,0.45)", fontFamily: "system-ui, sans-serif" }}>À l&apos;instant</p>
                      </div>
                      <p style={{ margin: "3px 0 0", fontSize: 13, fontWeight: 600, color: "#fff", fontFamily: "system-ui, sans-serif", lineHeight: 1.3 }}>
                        {injectVars(webTitle) || <span style={{ color: "rgba(255,255,255,0.35)" }}>Titre de la notification</span>}
                      </p>
                      {webBody && <p style={{ margin: "3px 0 0", fontSize: 12, color: "rgba(255,255,255,0.72)", fontFamily: "system-ui, sans-serif", lineHeight: 1.4 }}>{injectVars(webBody)}</p>}
                    </div>
                  </div>
                </div>
                <div style={{ width: 120, height: 5, borderRadius: 3, background: "rgba(255,255,255,0.35)", margin: "24px auto 0" }} />
              </div>
            </div>
          </div>
        </CenteredBody>
        <BottomBar>
          <BtnBack onClick={() => setStep(prevOfWeb)} />
          <div className="flex items-center gap-2">
            <BtnSkip onClick={() => { setWebPushEnabled(false); setStep(4); }} />
            <BtnNext onClick={() => { setWebPushEnabled(true); setStep(4); }} label="Voir le récapitulatif →" />
          </div>
        </BottomBar>
      </FullScreenShell>
    );
  }

  // ── Step 4 — Récapitulatif ────────────────────────────────────────────────

  return (
    <FullScreenShell onClose={onClose} campaignName={campaignName}>
      <CenteredBody>
        <h2 className="text-2xl font-bold mb-1" style={{ color: T.text }}>Récapitulatif</h2>
        <p className="text-sm mb-6" style={{ color: T.textTer }}>Vérifiez avant d&apos;envoyer.</p>

        {/* Campaign name */}
        <div className="rounded-2xl p-5 mb-4" style={{ background: "#FFFFFF", border: "1px solid #E5E5EA" }}>
          <p className="text-xs font-semibold mb-1" style={{ color: T.textTer }}>Campagne</p>
          <p className="text-base font-bold" style={{ color: T.text }}>{campaignName.trim() || "Nouveau message"}</p>
        </div>

        {/* Canaux */}
        <div className="rounded-2xl p-5 mb-4 space-y-3" style={{ background: "#FFFFFF", border: "1px solid #E5E5EA" }}>
          <p className="text-xs font-semibold" style={{ color: T.textTer }}>Contenu</p>
          <div className="space-y-2">
            <div className="flex items-center gap-2 text-sm">
              {emailEnabled ? (
                <span className="text-green-500 font-bold">✅</span>
              ) : (
                <span style={{ color: T.textTer }}>⏭️</span>
              )}
              <span style={{ color: emailEnabled ? T.text : T.textTer }}>
                Email {!emailEnabled && "(ignoré)"}
              </span>
            </div>
            <div className="flex items-center gap-2 text-sm">
              {applePushEnabled ? (
                <span className="text-green-500 font-bold">✅</span>
              ) : (
                <span style={{ color: T.textTer }}>⏭️</span>
              )}
              <span style={{ color: applePushEnabled ? T.text : T.textTer }}>
                Apple Wallet push {!applePushEnabled && "(ignoré)"}
              </span>
            </div>
            <div className="flex items-center gap-2 text-sm">
              {webPushEnabled ? (
                <span className="text-green-500 font-bold">✅</span>
              ) : (
                <span style={{ color: T.textTer }}>⏭️</span>
              )}
              <span style={{ color: webPushEnabled ? T.text : T.textTer }}>
                Notification web {!webPushEnabled && "(ignorée)"}
              </span>
            </div>
          </div>
        </div>

        {/* Channel preview */}
        <div className="rounded-2xl p-5 mb-4" style={{ background: "#FFFFFF", border: "1px solid #E5E5EA" }}>
          <p className="text-xs font-semibold mb-3" style={{ color: T.textTer }}>Portée estimée</p>
          {loadingPreview ? (
            <div className="flex items-center gap-2 py-4 justify-center">
              <div className="h-5 w-5 animate-spin rounded-full border-2 border-t-transparent"
                style={{ borderColor: "#E5E5EA", borderTopColor: ACCENT }} />
              <span className="text-sm" style={{ color: T.textTer }}>Calcul en cours…</span>
            </div>
          ) : channelPreview ? (
            <div className="space-y-1.5 text-sm">
              {emailEnabled && (
                <div className="flex items-center justify-between py-1.5"
                  style={{ borderBottom: "1px solid #F2F2F7" }}>
                  <span style={{ color: T.text }}>📧 Email</span>
                  <span className="font-semibold tabular-nums" style={{ color: T.text }}>
                    {channelPreview.email} client{channelPreview.email !== 1 ? "s" : ""}
                  </span>
                </div>
              )}
              {applePushEnabled && (
                <div className="flex items-center justify-between py-1.5"
                  style={{ borderBottom: "1px solid #F2F2F7" }}>
                  <span style={{ color: T.text }}>🍎 Apple push</span>
                  <span className="font-semibold tabular-nums" style={{ color: T.text }}>
                    {channelPreview.apple} client{channelPreview.apple !== 1 ? "s" : ""}
                  </span>
                </div>
              )}
              {webPushEnabled && (
                <div className="flex items-center justify-between py-1.5"
                  style={{ borderBottom: "1px solid #F2F2F7" }}>
                  <span style={{ color: T.text }}>📲 Web push</span>
                  <span className="font-semibold tabular-nums" style={{ color: T.text }}>
                    {channelPreview.web} client{channelPreview.web !== 1 ? "s" : ""}
                  </span>
                </div>
              )}
              {channelPreview.none > 0 && (
                <div className="flex items-center justify-between py-1.5"
                  style={{ borderBottom: "1px solid #F2F2F7" }}>
                  <span style={{ color: "#FF9500" }}>⚠️ Injoignables</span>
                  <span className="font-semibold tabular-nums" style={{ color: "#FF9500" }}>
                    {channelPreview.none} client{channelPreview.none !== 1 ? "s" : ""}
                  </span>
                </div>
              )}
              <div className="flex items-center justify-between pt-2">
                <span className="font-bold" style={{ color: T.text }}>Total</span>
                <span className="font-bold tabular-nums" style={{ color: T.text }}>
                  {channelPreview.total} client{channelPreview.total !== 1 ? "s" : ""}
                </span>
              </div>
            </div>
          ) : (
            <p className="text-sm py-2 text-center" style={{ color: T.textTer }}>
              Impossible de charger l&apos;estimation.
            </p>
          )}
        </div>

        {/* Error banner */}
        {sendError && (
          <div className="flex items-center justify-between gap-3 rounded-xl px-4 py-3 mb-4"
            style={{ background: "#FFE5E5", border: "1px solid #FECACA" }}>
            <p className="text-sm font-medium" style={{ color: "#DC2626" }}>{sendError}</p>
            <button onClick={() => setSendError(null)} style={{ color: "#DC2626" }}>
              <X className="h-4 w-4" />
            </button>
          </div>
        )}
      </CenteredBody>
      <BottomBar>
        <BtnBack onClick={() => setStep(prevOfSummary)} />
        <button
          onClick={handleSend}
          disabled={!canSendFinal}
          className="flex items-center gap-2 rounded-xl px-5 py-2 text-sm font-bold text-white disabled:opacity-40"
          style={{ background: "#34C759" }}
        >
          <Send className="h-4 w-4" />
          {saving ? "Envoi…" : "Envoyer la campagne"}
        </button>
      </BottomBar>
    </FullScreenShell>
  );
}
