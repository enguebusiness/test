"use client";
import { Node } from "@tiptap/core";
import { ReactNodeViewRenderer, NodeViewWrapper } from "@tiptap/react";
import type { NodeViewProps } from "@tiptap/react";
import React from "react";

// ─── Editor NodeView ──────────────────────────────────────────────────────────

function ImageOverlayView({ node, updateAttributes, selected }: NodeViewProps) {
  const { imageSrc, title, subtitle, overlayColor, textColor, align, buttonText } = node.attrs as {
    imageSrc: string; title: string; subtitle: string;
    overlayColor: string; textColor: string; align: string; buttonText: string;
  };

  const justifyContent = align === "center" ? "center" : "flex-start";

  return (
    <NodeViewWrapper>
      <div
        style={{
          position: "relative",
          minHeight: 280,
          backgroundImage: imageSrc ? `url(${imageSrc})` : undefined,
          backgroundSize: "cover",
          backgroundPosition: "center",
          backgroundColor: imageSrc ? undefined : "#374151",
          borderRadius: 0,
          overflow: "hidden",
          display: "flex",
          alignItems: "flex-end",
        }}
      >
        {/* Overlay */}
        <div style={{ position: "absolute", inset: 0, background: overlayColor }} />

        {/* Content */}
        <div style={{ position: "relative", padding: "48px 40px", display: "flex", flexDirection: "column", alignItems: justifyContent as any, width: "100%" }}>
          {title && (
            <input
              value={title}
              onChange={e => updateAttributes({ title: e.target.value })}
              placeholder="Titre principal"
              style={{ background: "transparent", border: "none", outline: "none", color: textColor, fontSize: 36, fontWeight: 800, lineHeight: 1.1, width: "100%", textAlign: align as any, fontFamily: "inherit", marginBottom: 12 }}
            />
          )}
          {subtitle !== undefined && (
            <input
              value={subtitle}
              onChange={e => updateAttributes({ subtitle: e.target.value })}
              placeholder="Sous-titre (optionnel)"
              style={{ background: "transparent", border: "none", outline: "none", color: textColor, fontSize: 18, opacity: 0.85, width: "100%", textAlign: align as any, fontFamily: "inherit", marginBottom: buttonText ? 24 : 0 }}
            />
          )}
          {buttonText && (
            <div style={{ display: "inline-block", background: "#ffffff", color: "#1C1C1E", borderRadius: 999, padding: "12px 32px", fontSize: 14, fontWeight: 600, cursor: "pointer" }}>
              {buttonText}
            </div>
          )}
          {!imageSrc && (
            <p style={{ color: "rgba(255,255,255,0.5)", fontSize: 12, marginTop: 16, textAlign: "center", width: "100%" }}>
              ↑ Uploadez une image via le bloc image standard, puis copiez son URL ici
            </p>
          )}
        </div>

        {selected && (
          <div
            style={{ position: "absolute", top: 8, right: 8, display: "flex", gap: 6, alignItems: "center", background: "rgba(255,255,255,0.95)", borderRadius: 8, padding: "6px 10px", boxShadow: "0 2px 8px rgba(0,0,0,0.15)", flexWrap: "wrap", maxWidth: 320 }}
            contentEditable={false}
            onMouseDown={e => e.stopPropagation()}
          >
            <label style={{ fontSize: 11, color: "#48484A", fontWeight: 500 }}>Image URL</label>
            <input
              value={imageSrc}
              onChange={e => updateAttributes({ imageSrc: e.target.value })}
              placeholder="https://..."
              style={{ fontSize: 11, border: "1px solid #E5E5EA", borderRadius: 4, padding: "2px 6px", width: 160 }}
            />
            <label style={{ fontSize: 11, color: "#48484A", fontWeight: 500 }}>Overlay</label>
            <input type="color" value={overlayColor.replace(/[^#0-9a-fA-F]/g, "").slice(0,7) || "#000000"} onChange={e => updateAttributes({ overlayColor: e.target.value + "99" })} style={{ width: 24, height: 24, border: "none", borderRadius: 4, cursor: "pointer", padding: 0 }} />
            <label style={{ fontSize: 11, color: "#48484A", fontWeight: 500 }}>Aligner</label>
            <select value={align} onChange={e => updateAttributes({ align: e.target.value })} style={{ fontSize: 11, border: "1px solid #E5E5EA", borderRadius: 4, padding: "2px 4px" }}>
              <option value="left">Gauche</option>
              <option value="center">Centre</option>
            </select>
          </div>
        )}
      </div>
    </NodeViewWrapper>
  );
}

// ─── Tiptap Node ─────────────────────────────────────────────────────────────

export const ImageOverlayExtension = Node.create({
  name: "imageOverlay",
  group: "block",
  atom: true,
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
