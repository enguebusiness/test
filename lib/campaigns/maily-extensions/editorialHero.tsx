"use client";
import { Node } from "@tiptap/core";
import { ReactNodeViewRenderer, NodeViewWrapper } from "@tiptap/react";
import type { NodeViewProps } from "@tiptap/react";
import React, { useState, useRef, useCallback } from "react";

// ─── Upload helper (même endpoint que imageOverlay) ───────────────────────────

async function uploadImage(file: File): Promise<string | null> {
  const fd = new FormData();
  fd.append("file", file);
  try {
    const res = await fetch("/api/admin/upload-template-asset?type=banner", { method: "POST", body: fd });
    const data = await res.json() as { url?: string };
    return data.url ?? null;
  } catch { return null; }
}

// ─── Editor NodeView ──────────────────────────────────────────────────────────

function EditorialHeroView({ node, updateAttributes, selected, editor, getPos }: NodeViewProps) {
  const { overline, headline, subline, bgColor, bgImage, textColor, align } = node.attrs as {
    overline: string; headline: string; subline: string;
    bgColor: string; bgImage: string; textColor: string; align: string;
  };

  const [uploading, setUploading] = useState(false);
  const [draggingOver, setDraggingOver] = useState(false);
  const fileRef = useRef<HTMLInputElement>(null);

  const handleFile = useCallback(async (file: File) => {
    if (!file.type.startsWith("image/")) return;
    setUploading(true);
    const url = await uploadImage(file);
    setUploading(false);
    if (url) updateAttributes({ bgImage: url });
  }, [updateAttributes]);

  const textAlign = align as React.CSSProperties["textAlign"];

  const containerStyle: React.CSSProperties = {
    position: "relative",
    padding: "64px 48px",
    textAlign,
    backgroundSize: "cover",
    backgroundPosition: "center",
    ...(bgImage
      ? { backgroundImage: `url('${bgImage}')` }
      : { background: bgColor }),
  };

  return (
    <NodeViewWrapper>
      <div
        onPointerDown={() => editor?.commands.setNodeSelection(getPos?.() ?? 0)}
        onDragOver={e => { e.preventDefault(); setDraggingOver(true); }}
        onDragLeave={() => setDraggingOver(false)}
        onDrop={e => {
          e.preventDefault(); setDraggingOver(false);
          const file = e.dataTransfer.files[0];
          if (file) handleFile(file);
        }}
        style={{
          ...containerStyle,
          outline: draggingOver ? "2px dashed rgba(255,255,255,0.5)" : "none",
        }}
      >
        {/* Overlay sombre si photo de fond (améliore la lisibilité) */}
        {bgImage && (
          <div style={{ position: "absolute", inset: 0, background: "rgba(0,0,0,0.38)", pointerEvents: "none" }} />
        )}

        {/* Contenu */}
        <div style={{ position: "relative", zIndex: 1 }}>
          {/* Overline */}
          {overline && (
            <div style={{ color: textColor, opacity: 0.7, fontSize: 11, fontWeight: 700, letterSpacing: "4px", textTransform: "uppercase", marginBottom: 16 }}>
              <input
                value={overline}
                onChange={e => updateAttributes({ overline: e.target.value })}
                placeholder="ÉTIQUETTE (optionnel)"
                style={{ background: "transparent", border: "none", outline: "none", fontSize: 11, fontWeight: 700, letterSpacing: "4px", color: textColor, opacity: 0.7, textAlign, fontFamily: "inherit", width: "100%" }}
              />
            </div>
          )}

          {/* Headline */}
          <textarea
            value={headline}
            onChange={e => updateAttributes({ headline: e.target.value })}
            placeholder="Votre accroche principale"
            rows={2}
            style={{
              display: "block", background: "transparent", border: "none", outline: "none",
              fontSize: 44, fontWeight: 800, lineHeight: 1.1, color: textColor,
              width: "100%", textAlign, resize: "none", fontFamily: "inherit",
              marginBottom: subline ? 20 : 0,
            }}
          />

          {/* Subline */}
          <input
            value={subline}
            onChange={e => updateAttributes({ subline: e.target.value })}
            placeholder="Sous-titre (optionnel)"
            style={{ display: "block", background: "transparent", border: "none", outline: "none", fontSize: 18, color: textColor, opacity: 0.75, textAlign, width: "100%", fontFamily: "inherit" }}
          />
        </div>

        {/* Indice de glisser-déposer quand pas de photo */}
        {!bgImage && selected && (
          <div
            style={{ position: "absolute", inset: 0, display: "flex", alignItems: "center", justifyContent: "center", pointerEvents: "none" }}
          >
            <p style={{ color: "rgba(255,255,255,0.2)", fontSize: 13, fontWeight: 500 }}>
              Glisser une photo ici
            </p>
          </div>
        )}

        {uploading && (
          <div style={{ position: "absolute", inset: 0, background: "rgba(0,0,0,0.5)", display: "flex", alignItems: "center", justifyContent: "center" }}>
            <p style={{ color: "#fff", fontSize: 13 }}>Envoi…</p>
          </div>
        )}

        {/* Barre d'outils */}
        {selected && (
          <div
            style={{ position: "absolute", bottom: 8, right: 8, display: "flex", gap: 6, alignItems: "center", background: "rgba(255,255,255,0.95)", borderRadius: 8, padding: "4px 8px", boxShadow: "0 2px 8px rgba(0,0,0,0.12)", flexWrap: "wrap", maxWidth: 380 }}
            contentEditable={false}
            onMouseDown={e => e.stopPropagation()}
          >
            {/* Upload photo */}
            <input
              ref={fileRef}
              type="file"
              accept="image/*"
              style={{ display: "none" }}
              onChange={e => { const f = e.target.files?.[0]; if (f) handleFile(f); e.target.value = ""; }}
            />
            <button
              onClick={() => fileRef.current?.click()}
              style={{ fontSize: 11, padding: "3px 8px", border: "1px solid #5865F2", borderRadius: 5, cursor: "pointer", background: "#EEF0FF", color: "#5865F2", fontWeight: 600, fontFamily: "inherit" }}
            >
              {bgImage ? "Changer la photo" : "📷 Ajouter photo"}
            </button>
            {bgImage && (
              <button
                onClick={() => updateAttributes({ bgImage: "" })}
                style={{ fontSize: 11, padding: "3px 8px", border: "1px solid #FECACA", borderRadius: 5, cursor: "pointer", background: "#FFF0F0", color: "#D0021B", fontFamily: "inherit" }}
              >
                Supprimer
              </button>
            )}

            <div style={{ width: 1, height: 16, background: "#E5E5EA" }} />

            {!bgImage && (
              <>
                <label style={{ fontSize: 11, color: "#48484A", fontWeight: 500 }}>Fond</label>
                <input type="color" value={bgColor} onChange={e => updateAttributes({ bgColor: e.target.value })} style={{ width: 24, height: 24, border: "none", borderRadius: 4, cursor: "pointer", padding: 0 }} />
              </>
            )}
            <label style={{ fontSize: 11, color: "#48484A", fontWeight: 500 }}>Texte</label>
            <input type="color" value={textColor} onChange={e => updateAttributes({ textColor: e.target.value })} style={{ width: 24, height: 24, border: "none", borderRadius: 4, cursor: "pointer", padding: 0 }} />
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

export const EditorialHeroExtension = Node.create({
  name: "editorialHero",
  group: "block",
  draggable: true,

  addAttributes() {
    return {
      overline:  { default: "PROGRAMME FIDÉLITÉ" },
      headline:  { default: "On pense à vous." },
      subline:   { default: "" },
      bgColor:   { default: "#0A0A0A" },
      bgImage:   { default: "" },
      textColor: { default: "#FFFFFF" },
      align:     { default: "left" },
    };
  },

  parseHTML()  { return [{ tag: 'div[data-type="editorialHero"]' }]; },
  renderHTML({ HTMLAttributes }) { return ["div", { "data-type": "editorialHero", ...HTMLAttributes }]; },
  addNodeView() { return ReactNodeViewRenderer(EditorialHeroView); },
});

export const editorialHeroBlock = {
  title: "Hero éditorial",
  description: "Grande accroche typographique style magazine — fond coloré ou photo de boutique.",
  searchTerms: ["hero", "editorial", "accroche", "titre", "magazine", "premium", "photo"],
  command: ({ editor, range }: { editor: any; range: any }) => {
    editor.chain().focus().deleteRange(range).insertContent({ type: "editorialHero" }).run();
  },
};
