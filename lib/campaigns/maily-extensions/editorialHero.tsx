"use client";
import { Node } from "@tiptap/core";
import { ReactNodeViewRenderer, NodeViewWrapper } from "@tiptap/react";
import type { NodeViewProps } from "@tiptap/react";
import React from "react";

// ─── Editor NodeView ──────────────────────────────────────────────────────────

function EditorialHeroView({ node, updateAttributes, selected, editor, getPos }: NodeViewProps) {
  const { overline, headline, subline, bgColor, textColor, align } = node.attrs as {
    overline: string; headline: string; subline: string;
    bgColor: string; textColor: string; align: string;
  };

  const textAlign = align as React.CSSProperties["textAlign"];

  return (
    <NodeViewWrapper>
      <div
        onPointerDown={() => editor?.commands.setNodeSelection(getPos?.() ?? 0)}
        style={{ background: bgColor, padding: "64px 48px", position: "relative", textAlign }}
      >
        {/* Overline */}
        {overline && (
          <div style={{ color: textColor, opacity: 0.55, fontSize: 11, fontWeight: 700, letterSpacing: "4px", textTransform: "uppercase", marginBottom: 16 }}>
            <input
              value={overline}
              onChange={e => updateAttributes({ overline: e.target.value })}
              placeholder="ÉTIQUETTE (optionnel)"
              style={{ background: "transparent", border: "none", outline: "none", fontSize: 11, fontWeight: 700, letterSpacing: "4px", color: textColor, opacity: 0.55, textAlign, fontFamily: "inherit", width: "100%" }}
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
          style={{ display: "block", background: "transparent", border: "none", outline: "none", fontSize: 18, color: textColor, opacity: 0.7, textAlign, width: "100%", fontFamily: "inherit" }}
        />

        {selected && (
          <div
            style={{ position: "absolute", bottom: 8, right: 8, display: "flex", gap: 6, alignItems: "center", background: "rgba(255,255,255,0.95)", borderRadius: 8, padding: "4px 8px", boxShadow: "0 2px 8px rgba(0,0,0,0.1)" }}
            contentEditable={false}
            onMouseDown={e => e.stopPropagation()}
          >
            <label style={{ fontSize: 11, color: "#48484A", fontWeight: 500 }}>Fond</label>
            <input type="color" value={bgColor} onChange={e => updateAttributes({ bgColor: e.target.value })} style={{ width: 24, height: 24, border: "none", borderRadius: 4, cursor: "pointer", padding: 0 }} />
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
  description: "Grande accroche typographique style magazine sur fond coloré.",
  searchTerms: ["hero", "editorial", "accroche", "titre", "magazine", "premium"],
  command: ({ editor, range }: { editor: any; range: any }) => {
    editor.chain().focus().deleteRange(range).insertContent({ type: "editorialHero" }).run();
  },
};
