"use client";
import { Node } from "@tiptap/core";
import { ReactNodeViewRenderer, NodeViewWrapper } from "@tiptap/react";
import type { NodeViewProps } from "@tiptap/react";
import React, { useState, useRef, useCallback } from "react";

// ─── Upload helper ────────────────────────────────────────────────────────────

async function uploadImage(file: File): Promise<string | null> {
  const fd = new FormData();
  fd.append("file", file);
  try {
    const res = await fetch("/api/admin/upload-template-asset?type=banner", { method: "POST", body: fd });
    const data = await res.json() as { url?: string };
    return data.url ?? null;
  } catch { return null; }
}

// Parse rgba opacity (0–100) from either "rgba(r,g,b,a)" or "#rrggbbaa"
function parseOpacity(color: string): number {
  const rgba = color.match(/rgba?\([^)]+,\s*([\d.]+)\)/);
  if (rgba) return Math.round(parseFloat(rgba[1]) * 100);
  if (color.length === 9 && color.startsWith("#")) {
    return Math.round(parseInt(color.slice(7, 9), 16) / 255 * 100);
  }
  return 50;
}

// Extract hex color from rgba / #rrggbbaa
function parseHexColor(color: string): string {
  const rgba = color.match(/rgba?\((\d+),\s*(\d+),\s*(\d+)/);
  if (rgba) return `#${parseInt(rgba[1]).toString(16).padStart(2,"0")}${parseInt(rgba[2]).toString(16).padStart(2,"0")}${parseInt(rgba[3]).toString(16).padStart(2,"0")}`;
  if (color.startsWith("#")) return color.slice(0, 7);
  return "#000000";
}

function buildOverlay(hexColor: string, opacity: number): string {
  const hex = hexColor.replace("#", "");
  const r = parseInt(hex.slice(0,2), 16) || 0;
  const g = parseInt(hex.slice(2,4), 16) || 0;
  const b = parseInt(hex.slice(4,6), 16) || 0;
  return `rgba(${r},${g},${b},${(opacity / 100).toFixed(2)})`;
}

// ─── Ratio → paddingBottom (padding-bottom trick, plus fiable que aspectRatio) ─

const RATIO_PADDING: Record<string, string> = {
  landscape: "56.25%",   // 16:9
  square:    "100%",     // 1:1
  portrait:  "133.33%",  // 3:4
};

// ─── Editor NodeView ──────────────────────────────────────────────────────────

function ImageOverlayView({ node, updateAttributes, selected, editor, getPos }: NodeViewProps) {
  const { imageSrc, title, subtitle, overlayColor, textColor, align, buttonText, ratio = "landscape", bgFit = "cover" } = node.attrs as {
    imageSrc: string; title: string; subtitle: string;
    overlayColor: string; textColor: string; align: string; buttonText: string; ratio: string; bgFit: string;
  };

  const [uploading, setUploading] = useState(false);
  const [draggingOver, setDraggingOver] = useState(false);
  const fileRef = useRef<HTMLInputElement>(null);

  const handleFile = useCallback(async (file: File) => {
    if (!file.type.startsWith("image/")) return;
    setUploading(true);
    const url = await uploadImage(file);
    if (url) updateAttributes({ imageSrc: url });
    setUploading(false);
  }, [updateAttributes]);

  const onDrop = useCallback((e: React.DragEvent) => {
    e.preventDefault();
    e.stopPropagation();
    setDraggingOver(false);
    const file = e.dataTransfer.files?.[0];
    if (file) handleFile(file);
  }, [handleFile]);

  const overlayOpacity = parseOpacity(overlayColor);
  const overlayHex = parseHexColor(overlayColor);
  const textAlign = align as React.CSSProperties["textAlign"];

  // Barre d'outils partagée entre les deux modes
  const toolbar = selected ? (
    <div
      style={{ position: "absolute", top: 8, right: 8, left: 8, display: "flex", gap: 8, alignItems: "center", flexWrap: "wrap", background: "rgba(15,15,20,0.85)", borderRadius: 10, padding: "8px 12px", backdropFilter: "blur(8px)", zIndex: 20 }}
      contentEditable={false}
      onMouseDown={e => e.stopPropagation()}
    >
      <button
        onClick={() => fileRef.current?.click()}
        style={{ display: "flex", alignItems: "center", gap: 5, background: "rgba(255,255,255,0.15)", border: "1px solid rgba(255,255,255,0.2)", color: "#fff", borderRadius: 6, padding: "4px 10px", fontSize: 11, fontWeight: 600, cursor: "pointer" }}
      >
        {uploading ? "Chargement…" : "📁 Changer l'image"}
      </button>

      <div style={{ width: 1, height: 20, background: "rgba(255,255,255,0.15)" }} />

      {/* Ratio (masqué en mode Ajuster car la hauteur s'adapte à l'image) */}
      {bgFit === "cover" && (
        <div style={{ display: "flex", alignItems: "center", gap: 4 }}>
          {(["landscape", "square", "portrait"] as const).map(r => (
            <button key={r} onClick={() => updateAttributes({ ratio: r })}
              title={{ landscape: "Paysage 16:9", square: "Carré 1:1", portrait: "Portrait 3:4" }[r]}
              style={{ background: ratio === r ? "rgba(255,255,255,0.25)" : "transparent", border: "1px solid rgba(255,255,255,0.15)", color: "#fff", borderRadius: 5, padding: "3px 8px", fontSize: 11, cursor: "pointer" }}
            >
              {{ landscape: "⬛ Paysage", square: "🟦 Carré", portrait: "📱 Portrait" }[r]}
            </button>
          ))}
        </div>
      )}

      {/* Fit */}
      <div style={{ display: "flex", alignItems: "center", gap: 4 }}>
        {(["cover", "contain"] as const).map(f => (
          <button key={f} onClick={() => updateAttributes({ bgFit: f })}
            title={f === "cover" ? "Remplir (recadre)" : "Ajuster (photo entière, texte en dessous)"}
            style={{ background: bgFit === f ? "rgba(255,255,255,0.25)" : "transparent", border: "1px solid rgba(255,255,255,0.15)", color: "#fff", borderRadius: 5, padding: "3px 8px", fontSize: 11, cursor: "pointer" }}
          >
            {f === "cover" ? "Remplir" : "Ajuster"}
          </button>
        ))}
      </div>

      <div style={{ width: 1, height: 20, background: "rgba(255,255,255,0.15)" }} />

      <div style={{ display: "flex", alignItems: "center", gap: 5 }}>
        <label style={{ fontSize: 11, color: "rgba(255,255,255,0.7)", fontWeight: 500 }}>Couleur fond</label>
        <input type="color" value={overlayHex}
          onChange={e => updateAttributes({ overlayColor: buildOverlay(e.target.value, overlayOpacity) })}
          style={{ width: 22, height: 22, border: "none", borderRadius: 4, cursor: "pointer", padding: 0, background: "none" }}
        />
      </div>

      <div style={{ display: "flex", alignItems: "center", gap: 5 }}>
        <label style={{ fontSize: 11, color: "rgba(255,255,255,0.7)", fontWeight: 500 }}>Opacité</label>
        <input type="range" min={0} max={90} step={5} value={overlayOpacity}
          onChange={e => updateAttributes({ overlayColor: buildOverlay(overlayHex, Number(e.target.value)) })}
          style={{ width: 80, accentColor: "#5865F2" }}
        />
        <span style={{ fontSize: 11, color: "rgba(255,255,255,0.7)", width: 30 } as React.CSSProperties}>{overlayOpacity}%</span>
      </div>

      <div style={{ width: 1, height: 20, background: "rgba(255,255,255,0.15)" }} />

      <div style={{ display: "flex", alignItems: "center", gap: 5 }}>
        <label style={{ fontSize: 11, color: "rgba(255,255,255,0.7)", fontWeight: 500 }}>Texte</label>
        <input type="color" value={textColor} onChange={e => updateAttributes({ textColor: e.target.value })}
          style={{ width: 22, height: 22, border: "none", borderRadius: 4, cursor: "pointer", padding: 0 }} />
      </div>

      <div style={{ display: "flex", alignItems: "center", gap: 4 }}>
        {(["left", "center"] as const).map(a => (
          <button key={a} onClick={() => updateAttributes({ align: a })}
            style={{ background: align === a ? "rgba(255,255,255,0.25)" : "transparent", border: "1px solid rgba(255,255,255,0.15)", color: "#fff", borderRadius: 5, padding: "3px 8px", fontSize: 11, cursor: "pointer" }}
          >
            {a === "left" ? "↤" : "↔"}
          </button>
        ))}
      </div>
    </div>
  ) : null;

  const textInputs = (
    <>
      {title !== undefined && (
        <input value={title} onChange={e => updateAttributes({ title: e.target.value })}
          placeholder="Titre principal"
          style={{ background: "transparent", border: "none", outline: "none", color: textColor, fontSize: 36, fontWeight: 800, lineHeight: 1.1, width: "100%", textAlign, fontFamily: "inherit", marginBottom: 12 }}
        />
      )}
      {subtitle !== undefined && (
        <input value={subtitle} onChange={e => updateAttributes({ subtitle: e.target.value })}
          placeholder="Sous-titre (optionnel)"
          style={{ background: "transparent", border: "none", outline: "none", color: textColor, fontSize: 18, opacity: 0.85, width: "100%", textAlign, fontFamily: "inherit", marginBottom: buttonText ? 24 : 0 }}
        />
      )}
      {buttonText && (
        <div style={{ display: "inline-block", background: "#ffffff", color: "#1C1C1E", borderRadius: 999, padding: "12px 32px", fontSize: 14, fontWeight: 600, cursor: "pointer" }}>
          {buttonText}
        </div>
      )}
    </>
  );

  return (
    <NodeViewWrapper>
      <div
        style={{ position: "relative" }}
        onPointerDown={() => editor?.commands.setNodeSelection(getPos?.() ?? 0)}
        onDragOver={e => { e.preventDefault(); setDraggingOver(true); }}
        onDragLeave={() => setDraggingOver(false)}
        onDrop={onDrop}
      >

        {/* ── MODE AJUSTER : image entière dans un cadre fixe (500px) + texte en dessous ── */}
        {bgFit === "contain" ? (
          <div style={{ backgroundColor: "#1C1C1E", outline: draggingOver ? "3px dashed rgba(255,255,255,0.6)" : undefined, outlineOffset: draggingOver ? "-6px" : undefined }}>
            {/* Cadre 500px — objectFit contain garantit que toute l'image est visible sans coupure */}
            <div style={{ position: "relative", height: 500, backgroundColor: "#1C1C1E" }}>
              {imageSrc ? (
                <img src={imageSrc} alt=""
                  style={{ position: "absolute", inset: 0, width: "100%", height: "100%", objectFit: "contain", objectPosition: "center", pointerEvents: "none" }}
                />
              ) : (
                <div style={{ position: "absolute", inset: 0, display: "flex", flexDirection: "column", alignItems: "center", justifyContent: "center", gap: 8, cursor: "pointer" }}
                  onClick={() => fileRef.current?.click()}>
                  {uploading
                    ? <div style={{ width: 24, height: 24, border: "3px solid rgba(255,255,255,0.3)", borderTopColor: "#fff", borderRadius: "50%", animation: "spin 0.8s linear infinite" }} />
                    : <>
                        <svg width="40" height="40" viewBox="0 0 24 24" fill="none" stroke="rgba(255,255,255,0.6)" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round">
                          <rect x="3" y="3" width="18" height="18" rx="2" /><circle cx="8.5" cy="8.5" r="1.5" /><polyline points="21 15 16 10 5 21" />
                        </svg>
                        <p style={{ color: "rgba(255,255,255,0.7)", fontSize: 13, fontWeight: 600, margin: 0 }}>Cliquer ou glisser une image</p>
                      </>
                  }
                </div>
              )}
              {/* Drag hint */}
              {draggingOver && (
                <div style={{ position: "absolute", inset: 0, display: "flex", alignItems: "center", justifyContent: "center", zIndex: 10 }}>
                  <p style={{ color: "#fff", fontSize: 18, fontWeight: 700, background: "rgba(0,0,0,0.5)", padding: "12px 24px", borderRadius: 12, margin: 0 }}>Déposer l'image ici</p>
                </div>
              )}
            </div>
            {/* Texte dans une section colorée en dessous */}
            {(title !== undefined || subtitle !== undefined || buttonText) && (
              <div style={{ padding: "32px 40px", backgroundColor: overlayColor, display: "flex", flexDirection: "column", alignItems: align === "center" ? "center" : "flex-start" }}>
                {textInputs}
              </div>
            )}
            {toolbar}
          </div>
        ) : (

        /* ── MODE REMPLIR : image recadrée au ratio choisi + texte superposé ── */
          <div style={{
            position: "relative",
            paddingBottom: RATIO_PADDING[ratio] ?? RATIO_PADDING.landscape,
            backgroundColor: "#1C1C1E",
            overflow: "hidden",
            outline: draggingOver ? "3px dashed rgba(255,255,255,0.6)" : undefined,
            outlineOffset: draggingOver ? "-6px" : undefined,
          }}>
            <div style={{ position: "absolute", inset: 0 }}>

              {imageSrc && (
                <img src={imageSrc} alt=""
                  style={{ position: "absolute", inset: 0, width: "100%", height: "100%", objectFit: "cover", objectPosition: "center", pointerEvents: "none" }}
                />
              )}

              <div style={{ position: "absolute", inset: 0, background: overlayColor }} />

              {draggingOver && (
                <div style={{ position: "absolute", inset: 0, display: "flex", alignItems: "center", justifyContent: "center", zIndex: 10 }}>
                  <p style={{ color: "#fff", fontSize: 18, fontWeight: 700, background: "rgba(0,0,0,0.5)", padding: "12px 24px", borderRadius: 12, margin: 0 }}>Déposer l'image ici</p>
                </div>
              )}

              {!imageSrc && !draggingOver && (
                <div style={{ position: "absolute", inset: 0, display: "flex", flexDirection: "column", alignItems: "center", justifyContent: "center", gap: 8, cursor: "pointer", zIndex: 5 }}
                  onClick={() => fileRef.current?.click()}>
                  {uploading
                    ? <div style={{ width: 24, height: 24, border: "3px solid rgba(255,255,255,0.3)", borderTopColor: "#fff", borderRadius: "50%", animation: "spin 0.8s linear infinite" }} />
                    : <>
                        <svg width="40" height="40" viewBox="0 0 24 24" fill="none" stroke="rgba(255,255,255,0.6)" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round">
                          <rect x="3" y="3" width="18" height="18" rx="2" /><circle cx="8.5" cy="8.5" r="1.5" /><polyline points="21 15 16 10 5 21" />
                        </svg>
                        <p style={{ color: "rgba(255,255,255,0.7)", fontSize: 13, fontWeight: 600, margin: 0 }}>Cliquer ou glisser une image</p>
                      </>
                  }
                </div>
              )}

              <div style={{ position: "absolute", bottom: 0, left: 0, right: 0, padding: "48px 40px", display: "flex", flexDirection: "column", alignItems: align === "center" ? "center" : "flex-start", zIndex: 2 }}>
                {textInputs}
              </div>

              {toolbar}
            </div>
          </div>
        )}

        <input ref={fileRef} type="file" accept="image/*" style={{ display: "none" }}
          onChange={e => { const f = e.target.files?.[0]; if (f) handleFile(f); e.target.value = ""; }}
        />
      </div>
    </NodeViewWrapper>
  );
}

// ─── Tiptap Node ─────────────────────────────────────────────────────────────

export const ImageOverlayExtension = Node.create({
  name: "imageOverlay",
  group: "block",
  draggable: true,

  addAttributes() {
    return {
      imageSrc:     { default: "" },
      title:        { default: "La nouvelle collection est arrivée." },
      subtitle:     { default: "Découvrez-la en exclusivité cette semaine." },
      overlayColor: { default: "rgba(0,0,0,0.5)" },
      textColor:    { default: "#FFFFFF" },
      align:        { default: "center" },
      buttonText:   { default: "Venir en boutique" },
      buttonUrl:    { default: "#" },
      ratio:        { default: "landscape" },
      bgFit:        { default: "cover" },
    };
  },

  parseHTML()  { return [{ tag: 'div[data-type="imageOverlay"]' }]; },
  renderHTML({ HTMLAttributes }) { return ["div", { "data-type": "imageOverlay", ...HTMLAttributes }]; },
  addNodeView() { return ReactNodeViewRenderer(ImageOverlayView); },
});

export const imageOverlayBlock = {
  title: "Image avec texte superposé",
  description: "Photo d'ambiance avec titre par-dessus. Style lifestyle.",
  searchTerms: ["image", "overlay", "photo", "ambiance", "hero", "lifestyle"],
  command: ({ editor, range }: { editor: any; range: any }) => {
    editor.chain().focus().deleteRange(range).insertContent({ type: "imageOverlay" }).run();
  },
};
