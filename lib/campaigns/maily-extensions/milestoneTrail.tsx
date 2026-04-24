"use client";
import { Node } from "@tiptap/core";
import { ReactNodeViewRenderer, NodeViewWrapper } from "@tiptap/react";
import type { NodeViewProps } from "@tiptap/react";
import React from "react";

// ─── Editor NodeView ──────────────────────────────────────────────────────────

interface Step { label: string; done: boolean }

function MilestoneTrailView({ node, updateAttributes, selected, editor, getPos }: NodeViewProps) {
  const { accentColor, bgColor, showPointsCallout } = node.attrs as {
    accentColor: string; bgColor: string; showPointsCallout: boolean;
  };
  let steps: Step[] = [];
  try { steps = JSON.parse(node.attrs.steps as string); } catch { steps = []; }
  if (!steps.length) steps = [
    { label: "1ère visite", done: true },
    { label: "5 visites", done: true },
    { label: "10 visites ← vous êtes ici", done: false },
    { label: "20 visites", done: false },
  ];

  const updateStep = (i: number, patch: Partial<Step>) => {
    const next = [...steps];
    next[i] = { ...next[i], ...patch };
    updateAttributes({ steps: JSON.stringify(next) });
  };

  const addStep = () => {
    updateAttributes({ steps: JSON.stringify([...steps, { label: "Nouvelle étape", done: false }]) });
  };

  const removeStep = (i: number) => {
    const next = steps.filter((_, j) => j !== i);
    updateAttributes({ steps: JSON.stringify(next) });
  };

  return (
    <NodeViewWrapper>
      <div
        onPointerDown={() => editor?.commands.setNodeSelection(getPos?.() ?? 0)}
        style={{ background: bgColor, padding: "32px 28px", position: "relative" }}
      >
        <div style={{ display: "flex", flexDirection: "column", gap: 0 }}>
          {steps.map((step, i) => {
            const isLast = i === steps.length - 1;
            const isCurrent = !step.done && (i === 0 || steps[i - 1].done);
            return (
              <div key={i} style={{ display: "flex", alignItems: "flex-start", gap: 16 }}>
                {/* Timeline */}
                <div style={{ display: "flex", flexDirection: "column", alignItems: "center", flexShrink: 0 }}>
                  <div style={{
                    width: 28, height: 28, borderRadius: "50%",
                    background: step.done ? accentColor : isCurrent ? "#FFFFFF" : "#F2F2F7",
                    border: isCurrent ? `3px solid ${accentColor}` : step.done ? "none" : "2px solid #E5E5EA",
                    display: "flex", alignItems: "center", justifyContent: "center",
                    fontSize: 12, color: step.done ? "#fff" : isCurrent ? accentColor : "#AEAEB2",
                    fontWeight: 700, boxShadow: isCurrent ? `0 0 0 4px ${accentColor}20` : "none",
                    flexShrink: 0,
                  }}>
                    {step.done ? "✓" : i + 1}
                  </div>
                  {!isLast && (
                    <div style={{ width: 2, height: 32, background: step.done ? accentColor : "#E5E5EA", marginTop: 2 }} />
                  )}
                </div>

                {/* Label */}
                <div style={{ paddingTop: 4, paddingBottom: isLast ? 0 : 24, flex: 1, display: "flex", alignItems: "center", gap: 8 }}>
                  <input
                    value={step.label}
                    onChange={e => updateStep(i, { label: e.target.value })}
                    style={{ background: "transparent", border: "none", outline: "none", fontSize: 14, fontWeight: isCurrent ? 700 : 500, color: step.done ? "#48484A" : isCurrent ? "#1C1C1E" : "#AEAEB2", width: "100%", fontFamily: "inherit" }}
                  />
                  {selected && (
                    <div style={{ display: "flex", gap: 6, flexShrink: 0 }}>
                      <button onClick={() => updateStep(i, { done: !step.done })} style={{ fontSize: 10, padding: "2px 6px", border: "1px solid #E5E5EA", borderRadius: 4, cursor: "pointer", background: "#fff" }}>
                        {step.done ? "Non-fait" : "Fait"}
                      </button>
                      <button onClick={() => removeStep(i)} style={{ fontSize: 10, padding: "2px 6px", border: "1px solid #FFCDD2", borderRadius: 4, cursor: "pointer", background: "#FFF0F0", color: "#D0021B" }}>×</button>
                    </div>
                  )}
                </div>
              </div>
            );
          })}
        </div>

        {/* Bandeau "points manquants" */}
        {showPointsCallout && (
          <div style={{
            marginTop: 20,
            padding: "10px 16px",
            borderRadius: 10,
            background: `${accentColor}12`,
            border: `1px solid ${accentColor}30`,
            fontSize: 13,
            fontWeight: 600,
            color: accentColor,
            textAlign: "center",
          }}>
            ✦ Plus que <span style={{ fontWeight: 800 }}>{"{pointsNext}"}</span> point(s) pour votre prochaine récompense
          </div>
        )}

        {selected && (
          <div
            style={{ display: "flex", gap: 8, marginTop: 16, alignItems: "center", flexWrap: "wrap" }}
            contentEditable={false}
            onMouseDown={e => e.stopPropagation()}
          >
            <button onClick={addStep} style={{ fontSize: 12, padding: "4px 12px", border: "1px solid #E5E5EA", borderRadius: 6, cursor: "pointer", background: "#fff", fontFamily: "inherit" }}>
              + Ajouter étape
            </button>
            <label style={{ fontSize: 11, color: "#48484A", fontWeight: 500 }}>Couleur</label>
            <input type="color" value={accentColor} onChange={e => updateAttributes({ accentColor: e.target.value })} style={{ width: 24, height: 24, border: "none", borderRadius: 4, cursor: "pointer", padding: 0 }} />
            <label style={{ fontSize: 11, color: "#48484A", fontWeight: 500 }}>Fond</label>
            <input type="color" value={bgColor} onChange={e => updateAttributes({ bgColor: e.target.value })} style={{ width: 24, height: 24, border: "none", borderRadius: 4, cursor: "pointer", padding: 0 }} />
            <div style={{ width: 1, height: 16, background: "#E5E5EA" }} />
            <label style={{ fontSize: 11, color: "#48484A", fontWeight: 500 }}>Points manquants</label>
            <button
              onClick={() => updateAttributes({ showPointsCallout: !showPointsCallout })}
              style={{
                fontSize: 11, padding: "3px 8px", border: `1px solid ${showPointsCallout ? accentColor : "#E5E5EA"}`,
                borderRadius: 5, cursor: "pointer",
                background: showPointsCallout ? `${accentColor}15` : "#fff",
                color: showPointsCallout ? accentColor : "#48484A",
                fontWeight: 600, fontFamily: "inherit",
              }}
            >
              {showPointsCallout ? "✓ Activé" : "Désactivé"}
            </button>
          </div>
        )}
      </div>
    </NodeViewWrapper>
  );
}

// ─── Tiptap Node ─────────────────────────────────────────────────────────────

export const MilestoneTrailExtension = Node.create({
  name: "milestoneTrail",
  group: "block",
  draggable: true,

  addAttributes() {
    return {
      steps: {
        default: JSON.stringify([
          { label: "1ère visite ✓", done: true },
          { label: "5 visites ✓", done: true },
          { label: "10 visites ← vous êtes ici", done: false },
          { label: "20 visites — prochaine récompense", done: false },
        ]),
      },
      accentColor:       { default: "#5865F2" },
      bgColor:           { default: "#FFFFFF" },
      showPointsCallout: { default: true },
    };
  },

  parseHTML()  { return [{ tag: 'div[data-type="milestoneTrail"]' }]; },
  renderHTML({ HTMLAttributes }) { return ["div", { "data-type": "milestoneTrail", ...HTMLAttributes }]; },
  addNodeView() { return ReactNodeViewRenderer(MilestoneTrailView); },
});

export const milestoneTrailBlock = {
  title: "Parcours de fidélité",
  description: "Timeline d'étapes avec progression et points manquants — style Starbucks.",
  searchTerms: ["milestone", "parcours", "étapes", "timeline", "progression", "fidélité", "points"],
  command: ({ editor, range }: { editor: any; range: any }) => {
    editor.chain().focus().deleteRange(range).insertContent({ type: "milestoneTrail" }).run();
  },
};
