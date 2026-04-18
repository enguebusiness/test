"use client";
import { Node } from "@tiptap/core";
import { ReactNodeViewRenderer, NodeViewWrapper } from "@tiptap/react";
import type { NodeViewProps } from "@tiptap/react";
import React, { useState } from "react";

// ─── Editor NodeView ──────────────────────────────────────────────────────────

function BigTypographyView({ node, updateAttributes, selected, editor, getPos }: NodeViewProps) {
  const { text, bgColor, textColor, fontSize } = node.attrs as {
    text: string; bgColor: string; textColor: string; fontSize: number;
  };
  const [editing, setEditing] = useState(false);

  return (
    <NodeViewWrapper>
      <div
        style={{
          background: bgColor,
          padding: "56px 40px",
          textAlign: "center",
          cursor: "text",
          position: "relative",
        }}
        onPointerDown={() => editor?.commands.setNodeSelection(getPos?.() ?? 0)}
        onClick={() => setEditing(true)}
        onBlur={() => setEditing(false)}
      >
        {editing ? (
          <textarea
            autoFocus
            value={text}
            onChange={e => updateAttributes({ text: e.target.value })}
            onBlur={() => setEditing(false)}
            style={{
              background: "transparent",
              border: "none",
              outline: "none",
              width: "100%",
              textAlign: "center",
              color: textColor,
              fontSize: `${fontSize}px`,
              fontWeight: 800,
              lineHeight: 1.1,
              resize: "none",
              fontFamily: "inherit",
              cursor: "text",
            }}
            rows={2}
          />
        ) : (
          <span
            style={{ color: textColor, fontSize: `${fontSize}px`, fontWeight: 800, lineHeight: 1.1, display: "block" }}
          >
            {text || "Votre message ici."}
          </span>
        )}

        {selected && (
          <div
            style={{
              position: "absolute", bottom: 8, right: 8,
              display: "flex", gap: 8, alignItems: "center",
              background: "rgba(255,255,255,0.9)", borderRadius: 8, padding: "4px 8px",
              boxShadow: "0 2px 8px rgba(0,0,0,0.1)",
            }}
            contentEditable={false}
            onMouseDown={e => e.stopPropagation()}
          >
            <label style={{ fontSize: 11, color: "#48484A", fontWeight: 500 }}>Fond</label>
            <input type="color" value={bgColor} onChange={e => updateAttributes({ bgColor: e.target.value })} style={{ width: 24, height: 24, border: "none", borderRadius: 4, cursor: "pointer", padding: 0 }} />
            <label style={{ fontSize: 11, color: "#48484A", fontWeight: 500 }}>Texte</label>
            <input type="color" value={textColor} onChange={e => updateAttributes({ textColor: e.target.value })} style={{ width: 24, height: 24, border: "none", borderRadius: 4, cursor: "pointer", padding: 0 }} />
            <label style={{ fontSize: 11, color: "#48484A", fontWeight: 500 }}>Taille</label>
            <select value={fontSize} onChange={e => updateAttributes({ fontSize: Number(e.target.value) })} style={{ fontSize: 11, border: "1px solid #E5E5EA", borderRadius: 4, padding: "2px 4px" }}>
              {[32, 40, 48, 56, 64, 72].map(s => <option key={s} value={s}>{s}px</option>)}
            </select>
          </div>
        )}
      </div>
    </NodeViewWrapper>
  );
}

// ─── Tiptap Node ─────────────────────────────────────────────────────────────

export const BigTypographyExtension = Node.create({
  name: "bigTypography",
  group: "block",
  draggable: true,

  addAttributes() {
    return {
      text:      { default: "Vous nous manquez." },
      bgColor:   { default: "#1C1C1E" },
      textColor: { default: "#FFFFFF" },
      fontSize:  { default: 48 },
    };
  },

  parseHTML() {
    return [{ tag: 'div[data-type="bigTypography"]' }];
  },

  renderHTML({ HTMLAttributes }) {
    return ["div", { "data-type": "bigTypography", ...HTMLAttributes }];
  },

  addNodeView() {
    return ReactNodeViewRenderer(BigTypographyView);
  },
});

// ─── Block config (menu slash) ────────────────────────────────────────────────

export const bigTypographyBlock = {
  title: "Typographie éditoriale",
  description: "Grande phrase en gras sur fond coloré.",
  searchTerms: ["typo", "editorial", "big", "gros", "titre"],
  command: ({ editor, range }: { editor: any; range: any }) => {
    editor.chain().focus().deleteRange(range).insertContent({ type: "bigTypography" }).run();
  },
};
