"use client";
import { Node } from "@tiptap/core";
import { ReactNodeViewRenderer, NodeViewWrapper } from "@tiptap/react";
import type { NodeViewProps } from "@tiptap/react";
import React from "react";

// ─── Editor NodeView ──────────────────────────────────────────────────────────

function EditField({ label, value, onChange, style }: { label?: string; value: string; onChange: (v: string) => void; style?: React.CSSProperties }) {
  return (
    <input
      value={value}
      onChange={e => onChange(e.target.value)}
      placeholder={label}
      style={{ background: "transparent", border: "none", outline: "none", width: "100%", textAlign: "center", fontFamily: "inherit", cursor: "text", ...style }}
    />
  );
}

function EventBannerView({ node, updateAttributes, selected, editor, getPos }: NodeViewProps) {
  const { line1, line2, line3, bgColor, textColor, accentColor } = node.attrs as {
    line1: string; line2: string; line3: string;
    bgColor: string; textColor: string; accentColor: string;
  };

  return (
    <NodeViewWrapper>
      <div
        onPointerDown={() => editor?.commands.setNodeSelection(getPos?.() ?? 0)}
        style={{ background: bgColor, padding: "48px 40px", textAlign: "center", position: "relative" }}
      >
        <div style={{ color: accentColor, fontSize: 12, fontWeight: 700, letterSpacing: "4px", textTransform: "uppercase", marginBottom: 12 }}>
          <EditField value={line1} onChange={v => updateAttributes({ line1: v })} style={{ fontSize: 12, fontWeight: 700, letterSpacing: "4px", color: accentColor }} />
        </div>
        <div style={{ color: textColor, fontSize: 38, fontWeight: 800, letterSpacing: "-1px", lineHeight: 1, marginBottom: 16 }}>
          <EditField value={line2} onChange={v => updateAttributes({ line2: v })} style={{ fontSize: 38, fontWeight: 800, letterSpacing: "-1px", color: textColor }} />
        </div>
        <div style={{ color: textColor, opacity: 0.75, fontSize: 18, fontWeight: 500, letterSpacing: "2px" }}>
          <EditField value={line3} onChange={v => updateAttributes({ line3: v })} style={{ fontSize: 18, fontWeight: 500, letterSpacing: "2px", color: textColor, opacity: 0.75 }} />
        </div>

        {selected && (
          <div
            style={{ position: "absolute", bottom: 8, right: 8, display: "flex", gap: 8, alignItems: "center", background: "rgba(255,255,255,0.95)", borderRadius: 8, padding: "4px 8px", boxShadow: "0 2px 8px rgba(0,0,0,0.1)" }}
            contentEditable={false}
            onMouseDown={e => e.stopPropagation()}
          >
            {[["Fond", "bgColor", bgColor], ["Texte", "textColor", textColor], ["Accent", "accentColor", accentColor]].map(([lbl, key, val]) => (
              <React.Fragment key={key as string}>
                <label style={{ fontSize: 11, color: "#48484A", fontWeight: 500 }}>{lbl}</label>
                <input type="color" value={val as string} onChange={e => updateAttributes({ [key as string]: e.target.value })} style={{ width: 24, height: 24, border: "none", borderRadius: 4, cursor: "pointer", padding: 0 }} />
              </React.Fragment>
            ))}
          </div>
        )}
      </div>
    </NodeViewWrapper>
  );
}

// ─── Tiptap Node ─────────────────────────────────────────────────────────────

export const EventBannerExtension = Node.create({
  name: "eventBanner",
  group: "block",
  draggable: true,

  addAttributes() {
    return {
      line1:       { default: "SAMEDI 15 MARS" },
      line2:       { default: "VENTES PRIVÉES" },
      line3:       { default: "18H – 21H · SUR INVITATION" },
      bgColor:     { default: "#1C1C1E" },
      textColor:   { default: "#FFFFFF" },
      accentColor: { default: "#FBBF24" },
    };
  },

  parseHTML()  { return [{ tag: 'div[data-type="eventBanner"]' }]; },
  renderHTML({ HTMLAttributes }) { return ["div", { "data-type": "eventBanner", ...HTMLAttributes }]; },
  addNodeView() { return ReactNodeViewRenderer(EventBannerView); },
});

export const eventBannerBlock = {
  title: "Bannière événement",
  description: "Affiche de soirée, ventes privées, événement boutique.",
  searchTerms: ["event", "bannière", "soiree", "ventes", "privées"],
  command: ({ editor, range }: { editor: any; range: any }) => {
    editor.chain().focus().deleteRange(range).insertContent({ type: "eventBanner" }).run();
  },
};
