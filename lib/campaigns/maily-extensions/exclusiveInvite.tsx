"use client";
import { Node } from "@tiptap/core";
import { ReactNodeViewRenderer, NodeViewWrapper } from "@tiptap/react";
import type { NodeViewProps } from "@tiptap/react";
import React from "react";

// ─── Editor NodeView ──────────────────────────────────────────────────────────

function ExclusiveInviteView({ node, updateAttributes, selected, editor, getPos }: NodeViewProps) {
  const { eventDate, eventTime, eventTitle, eventDescription, location, bgColor, accentColor, textColor } = node.attrs as {
    eventDate: string; eventTime: string; eventTitle: string;
    eventDescription: string; location: string;
    bgColor: string; accentColor: string; textColor: string;
  };

  return (
    <NodeViewWrapper>
      <div
        onPointerDown={() => editor?.commands.setNodeSelection(getPos?.() ?? 0)}
        style={{ background: bgColor, padding: "0", position: "relative", overflow: "hidden" }}
      >
        {/* Bande accent haut */}
        <div style={{ background: accentColor, height: 6 }} />

        <div style={{ padding: "40px 36px", textAlign: "center" }}>
          {/* Label */}
          <div style={{ display: "inline-block", border: `1px solid ${accentColor}`, color: accentColor, borderRadius: 999, padding: "4px 16px", fontSize: 11, fontWeight: 700, letterSpacing: "3px", textTransform: "uppercase", marginBottom: 28 }}>
            Invitation privée
          </div>

          {/* Titre événement */}
          <input
            value={eventTitle}
            onChange={e => updateAttributes({ eventTitle: e.target.value })}
            placeholder="Nom de l'événement"
            style={{ display: "block", background: "transparent", border: "none", outline: "none", fontSize: 30, fontWeight: 800, color: textColor, textAlign: "center", width: "100%", marginBottom: 8, fontFamily: "inherit", letterSpacing: "-0.5px" }}
          />

          {/* Description */}
          <textarea
            value={eventDescription}
            onChange={e => updateAttributes({ eventDescription: e.target.value })}
            placeholder="Courte description de l'événement..."
            rows={2}
            style={{ display: "block", background: "transparent", border: "none", outline: "none", fontSize: 15, color: "#8E8E93", textAlign: "center", width: "100%", marginBottom: 32, resize: "none", fontFamily: "inherit" }}
          />

          {/* Date / Heure / Lieu */}
          <div style={{ display: "flex", justifyContent: "center", gap: 32, marginBottom: 32, flexWrap: "wrap" }}>
            {[
              { emoji: "📅", field: "eventDate", val: eventDate, placeholder: "Samedi 15 mars" },
              { emoji: "🕕", field: "eventTime", val: eventTime, placeholder: "18h – 21h" },
              { emoji: "📍", field: "location",  val: location,  placeholder: "Boutique" },
            ].map(({ emoji, field, val, placeholder }) => (
              <div key={field} style={{ textAlign: "center" }}>
                <div style={{ fontSize: 20, marginBottom: 4 }}>{emoji}</div>
                <input
                  value={val}
                  onChange={e => updateAttributes({ [field]: e.target.value })}
                  placeholder={placeholder}
                  style={{ background: "transparent", border: "none", outline: "none", fontSize: 13, fontWeight: 700, color: textColor, textAlign: "center", fontFamily: "inherit" }}
                />
              </div>
            ))}
          </div>

          {/* Bouton RSVP */}
          <div style={{ display: "inline-block", background: accentColor, color: "#fff", borderRadius: 999, padding: "14px 40px", fontSize: 14, fontWeight: 600 }}>
            Je réserve ma place
          </div>

          <div style={{ marginTop: 16, fontSize: 12, color: "#AEAEB2" }}>
            Places limitées · Réservé à nos client(e)s fidèles
          </div>
        </div>

        {selected && (
          <div
            style={{ position: "absolute", top: 14, right: 8, display: "flex", gap: 6, alignItems: "center", background: "rgba(255,255,255,0.95)", borderRadius: 8, padding: "4px 8px", boxShadow: "0 2px 8px rgba(0,0,0,0.1)" }}
            contentEditable={false}
            onMouseDown={e => e.stopPropagation()}
          >
            {[["Fond", "bgColor", bgColor], ["Accent", "accentColor", accentColor], ["Texte", "textColor", textColor]].map(([lbl, key, val]) => (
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

export const ExclusiveInviteExtension = Node.create({
  name: "exclusiveInvite",
  group: "block",
  draggable: true,

  addAttributes() {
    return {
      eventTitle:       { default: "Soirée Ventes Privées" },
      eventDescription: { default: "Une sélection exclusive réservée à nos client(e)s les plus fidèles." },
      eventDate:        { default: "Samedi 15 mars" },
      eventTime:        { default: "18h – 21h" },
      location:         { default: "{storeAddress}" },
      bgColor:          { default: "#FFFFFF" },
      accentColor:      { default: "#1C1C1E" },
      textColor:        { default: "#1C1C1E" },
      buttonUrl:        { default: "#" },
    };
  },

  parseHTML()  { return [{ tag: 'div[data-type="exclusiveInvite"]' }]; },
  renderHTML({ HTMLAttributes }) { return ["div", { "data-type": "exclusiveInvite", ...HTMLAttributes }]; },
  addNodeView() { return ReactNodeViewRenderer(ExclusiveInviteView); },
});

export const exclusiveInviteBlock = {
  title: "Invitation privée",
  description: "Carton d'invitation pour ventes privées, soirées, événements.",
  searchTerms: ["invitation", "event", "soirée", "ventes privées", "exclusif", "invite"],
  command: ({ editor, range }: { editor: any; range: any }) => {
    editor.chain().focus().deleteRange(range).insertContent({ type: "exclusiveInvite" }).run();
  },
};
