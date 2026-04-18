"use client";
import { Node } from "@tiptap/core";
import { ReactNodeViewRenderer, NodeViewWrapper } from "@tiptap/react";
import type { NodeViewProps } from "@tiptap/react";
import React from "react";

// ─── Editor NodeView ──────────────────────────────────────────────────────────

function RewardUnlockedView({ node, updateAttributes, selected, editor, getPos }: NodeViewProps) {
  const { icon, headline, subline, bgColor, accentColor, buttonText } = node.attrs as {
    icon: string; headline: string; subline: string;
    bgColor: string; accentColor: string; buttonText: string;
  };

  return (
    <NodeViewWrapper>
      <div
        onPointerDown={() => editor?.commands.setNodeSelection(getPos?.() ?? 0)}
        style={{ background: bgColor, padding: "40px 32px", textAlign: "center", position: "relative" }}
      >
        {/* Badge animé */}
        <div style={{ display: "inline-flex", alignItems: "center", justifyContent: "center", width: 72, height: 72, borderRadius: "50%", background: accentColor, fontSize: 32, marginBottom: 20, boxShadow: `0 8px 24px ${accentColor}40` }}>
          <input
            value={icon}
            onChange={e => updateAttributes({ icon: e.target.value })}
            style={{ background: "transparent", border: "none", outline: "none", fontSize: 32, textAlign: "center", width: 40, cursor: "text" }}
          />
        </div>

        {/* Overline */}
        <div style={{ color: "#8E8E93", fontSize: 11, fontWeight: 700, letterSpacing: "3px", textTransform: "uppercase", marginBottom: 12 }}>
          Vous avez débloqué
        </div>

        {/* Récompense */}
        <div style={{ fontSize: 28, fontWeight: 800, color: "#1C1C1E", marginBottom: 8, lineHeight: 1.2 }}>
          <input
            value={headline}
            onChange={e => updateAttributes({ headline: e.target.value })}
            placeholder="Votre récompense"
            style={{ background: "transparent", border: "none", outline: "none", fontSize: 28, fontWeight: 800, textAlign: "center", width: "100%", fontFamily: "inherit", color: "#1C1C1E" }}
          />
        </div>

        {/* Subline ({firstName}, {shopName}) */}
        <div style={{ color: "#8E8E93", fontSize: 14, marginBottom: 28 }}>
          <input
            value={subline}
            onChange={e => updateAttributes({ subline: e.target.value })}
            placeholder="Sous-titre ou conditions"
            style={{ background: "transparent", border: "none", outline: "none", fontSize: 14, textAlign: "center", width: "100%", fontFamily: "inherit", color: "#8E8E93" }}
          />
        </div>

        {/* Bouton */}
        <div style={{ display: "inline-block", background: accentColor, color: "#fff", borderRadius: 999, padding: "14px 40px", fontSize: 14, fontWeight: 600, cursor: "pointer" }}>
          <input
            value={buttonText}
            onChange={e => updateAttributes({ buttonText: e.target.value })}
            style={{ background: "transparent", border: "none", outline: "none", color: "#fff", fontSize: 14, fontWeight: 600, textAlign: "center", fontFamily: "inherit", cursor: "text" }}
          />
        </div>

        {selected && (
          <div
            style={{ position: "absolute", top: 8, right: 8, display: "flex", gap: 6, alignItems: "center", background: "rgba(255,255,255,0.95)", borderRadius: 8, padding: "4px 8px", boxShadow: "0 2px 8px rgba(0,0,0,0.1)" }}
            contentEditable={false}
            onMouseDown={e => e.stopPropagation()}
          >
            <label style={{ fontSize: 11, color: "#48484A", fontWeight: 500 }}>Fond</label>
            <input type="color" value={bgColor} onChange={e => updateAttributes({ bgColor: e.target.value })} style={{ width: 24, height: 24, border: "none", borderRadius: 4, cursor: "pointer", padding: 0 }} />
            <label style={{ fontSize: 11, color: "#48484A", fontWeight: 500 }}>Accent</label>
            <input type="color" value={accentColor} onChange={e => updateAttributes({ accentColor: e.target.value })} style={{ width: 24, height: 24, border: "none", borderRadius: 4, cursor: "pointer", padding: 0 }} />
          </div>
        )}
      </div>
    </NodeViewWrapper>
  );
}

// ─── Tiptap Node ─────────────────────────────────────────────────────────────

export const RewardUnlockedExtension = Node.create({
  name: "rewardUnlocked",
  group: "block",
  draggable: true,

  addAttributes() {
    return {
      icon:        { default: "🎁" },
      headline:    { default: "{reward}" },
      subline:     { default: "À présenter en caisse chez {shopName}" },
      bgColor:     { default: "#FFFBEB" },
      accentColor: { default: "#D97706" },
      buttonText:  { default: "Je viens le récupérer" },
      buttonUrl:   { default: "#" },
    };
  },

  parseHTML()  { return [{ tag: 'div[data-type="rewardUnlocked"]' }]; },
  renderHTML({ HTMLAttributes }) { return ["div", { "data-type": "rewardUnlocked", ...HTMLAttributes }]; },
  addNodeView() { return ReactNodeViewRenderer(RewardUnlockedView); },
});

export const rewardUnlockedBlock = {
  title: "Récompense débloquée",
  description: "Annonce d'une récompense fidélité gagnée. Style achievement.",
  searchTerms: ["récompense", "reward", "débloquer", "gagné", "cadeau", "fidélité"],
  command: ({ editor, range }: { editor: any; range: any }) => {
    editor.chain().focus().deleteRange(range).insertContent({ type: "rewardUnlocked" }).run();
  },
};
