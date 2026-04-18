"use client";
import { Node } from "@tiptap/core";
import { ReactNodeViewRenderer, NodeViewWrapper } from "@tiptap/react";
import type { NodeViewProps } from "@tiptap/react";
import React from "react";

// ─── Editor NodeView ──────────────────────────────────────────────────────────

const TIER_PRESETS: Record<string, { bg: string; accent: string; label: string }> = {
  bronze: { bg: "#78350F", accent: "#FCD34D", label: "Bronze" },
  argent: { bg: "#374151", accent: "#E5E7EB", label: "Argent" },
  or:     { bg: "#92400E", accent: "#FDE68A", label: "Or" },
  violet: { bg: "#4C1D95", accent: "#DDD6FE", label: "VIP" },
};

function LoyaltyCardView({ node, updateAttributes, selected, editor, getPos }: NodeViewProps) {
  const { tierName, tierColor, accentColor, showProgress, pointsNext } = node.attrs as {
    tierName: string; tierColor: string; accentColor: string;
    showProgress: boolean; pointsNext: number;
  };

  return (
    <NodeViewWrapper>
      <div
        onPointerDown={() => editor?.commands.setNodeSelection(getPos?.() ?? 0)}
        style={{ background: tierColor, borderRadius: 16, padding: "28px 28px", position: "relative", overflow: "hidden" }}
      >
        {/* Déco cercle fond */}
        <div style={{ position: "absolute", top: -40, right: -40, width: 160, height: 160, borderRadius: "50%", background: "rgba(255,255,255,0.06)" }} />
        <div style={{ position: "absolute", bottom: -20, left: -20, width: 80, height: 80, borderRadius: "50%", background: "rgba(255,255,255,0.04)" }} />

        {/* Header */}
        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-start", marginBottom: 20, position: "relative" }}>
          <div>
            <div style={{ color: "rgba(255,255,255,0.6)", fontSize: 11, fontWeight: 600, letterSpacing: "2px", textTransform: "uppercase", marginBottom: 4 }}>Programme Fidélité</div>
            <div style={{ color: accentColor, fontSize: 14, fontWeight: 700, letterSpacing: "1px" }}>{tierName} · {"{firstName}"}</div>
          </div>
          <div style={{ background: accentColor, color: tierColor, borderRadius: 999, padding: "4px 12px", fontSize: 11, fontWeight: 700, letterSpacing: "1px" }}>
            {tierName.toUpperCase()}
          </div>
        </div>

        {/* Points */}
        <div style={{ marginBottom: 20 }}>
          <div style={{ color: "#FFFFFF", fontSize: 42, fontWeight: 800, lineHeight: 1, marginBottom: 4 }}>
            {"{points}"} <span style={{ fontSize: 18, fontWeight: 500, opacity: 0.7 }}>pts</span>
          </div>
          <div style={{ color: "rgba(255,255,255,0.55)", fontSize: 13 }}>Votre solde fidélité</div>
        </div>

        {/* Barre */}
        {showProgress && (
          <div>
            <div style={{ height: 6, background: "rgba(255,255,255,0.15)", borderRadius: 999, overflow: "hidden", marginBottom: 8 }}>
              <div style={{ width: "60%", height: "100%", background: accentColor, borderRadius: 999 }} />
            </div>
            <div style={{ color: "rgba(255,255,255,0.5)", fontSize: 11 }}>
              Plus que {pointsNext} pts pour votre prochaine récompense
            </div>
          </div>
        )}

        {selected && (
          <div
            style={{ position: "absolute", bottom: 8, right: 8, display: "flex", gap: 6, flexWrap: "wrap", background: "rgba(255,255,255,0.95)", borderRadius: 8, padding: "6px 10px", boxShadow: "0 2px 8px rgba(0,0,0,0.15)" }}
            contentEditable={false}
            onMouseDown={e => e.stopPropagation()}
          >
            <label style={{ fontSize: 11, color: "#48484A", fontWeight: 500 }}>Palier</label>
            <select value={Object.entries(TIER_PRESETS).find(([, v]) => v.bg === tierColor)?.[0] ?? "bronze"}
              onChange={e => {
                const p = TIER_PRESETS[e.target.value];
                updateAttributes({ tierColor: p.bg, accentColor: p.accent, tierName: p.label });
              }}
              style={{ fontSize: 11, border: "1px solid #E5E5EA", borderRadius: 4, padding: "2px 4px" }}
            >
              {Object.entries(TIER_PRESETS).map(([k, v]) => <option key={k} value={k}>{v.label}</option>)}
            </select>
            <label style={{ fontSize: 11, color: "#48484A", fontWeight: 500 }}>Progression</label>
            <input type="checkbox" checked={showProgress} onChange={e => updateAttributes({ showProgress: e.target.checked })} />
          </div>
        )}
      </div>
    </NodeViewWrapper>
  );
}

// ─── Tiptap Node ─────────────────────────────────────────────────────────────

export const LoyaltyCardExtension = Node.create({
  name: "loyaltyCard",
  group: "block",
  draggable: true,

  addAttributes() {
    return {
      tierName:     { default: "Bronze" },
      tierColor:    { default: "#78350F" },
      accentColor:  { default: "#FCD34D" },
      showProgress: { default: true },
      pointsNext:   { default: 30 },
    };
  },

  parseHTML()  { return [{ tag: 'div[data-type="loyaltyCard"]' }]; },
  renderHTML({ HTMLAttributes }) { return ["div", { "data-type": "loyaltyCard", ...HTMLAttributes }]; },
  addNodeView() { return ReactNodeViewRenderer(LoyaltyCardView); },
});

export const loyaltyCardBlock = {
  title: "Carte de membre",
  description: "Carte fidélité digitale avec palier, points et progression.",
  searchTerms: ["carte", "fidélité", "membre", "points", "palier", "loyalty"],
  command: ({ editor, range }: { editor: any; range: any }) => {
    editor.chain().focus().deleteRange(range).insertContent({ type: "loyaltyCard" }).run();
  },
};
