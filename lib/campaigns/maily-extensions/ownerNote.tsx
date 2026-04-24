"use client";
import { Node } from "@tiptap/core";
import { ReactNodeViewRenderer, NodeViewWrapper } from "@tiptap/react";
import type { NodeViewProps } from "@tiptap/react";
import React from "react";

// ─── Editor NodeView ──────────────────────────────────────────────────────────

function OwnerNoteView({ node, updateAttributes, selected, editor, getPos }: NodeViewProps) {
  const { message, ownerName, ownerRole, accentColor, bgColor } = node.attrs as {
    message: string; ownerName: string; ownerRole: string;
    accentColor: string; bgColor: string;
  };

  return (
    <NodeViewWrapper>
      <div
        onPointerDown={() => editor?.commands.setNodeSelection(getPos?.() ?? 0)}
        style={{ background: bgColor, borderLeft: `4px solid ${accentColor}`, padding: "28px 32px", position: "relative" }}
      >
        {/* Guillemets */}
        <div style={{ color: accentColor, fontSize: 56, lineHeight: 0.6, fontFamily: "Georgia, serif", marginBottom: 16, display: "block", opacity: 0.6 }}>"</div>

        {/* Message */}
        <textarea
          value={message}
          onChange={e => updateAttributes({ message: e.target.value })}
          placeholder="Écrivez votre message personnel ici..."
          rows={4}
          style={{
            background: "transparent", border: "none", outline: "none", width: "100%",
            color: "#1C1C1E", fontSize: 16, lineHeight: 1.7, fontStyle: "italic",
            resize: "none", fontFamily: "Georgia, serif",
          }}
        />

        {/* Signature */}
        <div style={{ marginTop: 20, display: "flex", alignItems: "center", gap: 12 }}>
          <div style={{ width: 40, height: 40, borderRadius: "50%", background: accentColor, display: "flex", alignItems: "center", justifyContent: "center", flexShrink: 0 }}>
            <span style={{ color: "#fff", fontWeight: 700, fontSize: 16, lineHeight: 1, userSelect: "none", pointerEvents: "none" }}>
              {ownerName ? ownerName[0].toUpperCase() : "?"}
            </span>
          </div>
          <div>
            <input
              value={ownerName}
              onChange={e => updateAttributes({ ownerName: e.target.value })}
              placeholder="Prénom de la gérante"
              style={{ display: "block", background: "transparent", border: "none", outline: "none", fontWeight: 700, fontSize: 14, color: "#1C1C1E", width: "100%", fontFamily: "inherit" }}
            />
            <input
              value={ownerRole}
              onChange={e => updateAttributes({ ownerRole: e.target.value })}
              placeholder="Rôle / boutique"
              style={{ display: "block", background: "transparent", border: "none", outline: "none", fontSize: 12, color: "#8E8E93", width: "100%", fontFamily: "inherit", marginTop: 2 }}
            />
          </div>
        </div>

        {selected && (
          <div
            style={{ position: "absolute", top: 8, right: 8, display: "flex", gap: 6, alignItems: "center", background: "rgba(255,255,255,0.95)", borderRadius: 8, padding: "4px 8px", boxShadow: "0 2px 8px rgba(0,0,0,0.1)" }}
            contentEditable={false}
            onMouseDown={e => e.stopPropagation()}
          >
            <label style={{ fontSize: 11, color: "#48484A", fontWeight: 500 }}>Accent</label>
            <input type="color" value={accentColor} onChange={e => updateAttributes({ accentColor: e.target.value })} style={{ width: 24, height: 24, border: "none", borderRadius: 4, cursor: "pointer", padding: 0 }} />
            <label style={{ fontSize: 11, color: "#48484A", fontWeight: 500 }}>Fond</label>
            <input type="color" value={bgColor} onChange={e => updateAttributes({ bgColor: e.target.value })} style={{ width: 24, height: 24, border: "none", borderRadius: 4, cursor: "pointer", padding: 0 }} />
          </div>
        )}
      </div>
    </NodeViewWrapper>
  );
}

// ─── Tiptap Node ─────────────────────────────────────────────────────────────

export const OwnerNoteExtension = Node.create({
  name: "ownerNote",
  group: "block",
  draggable: true,

  addAttributes() {
    return {
      message:     { default: "J'ai pensé à vous ce mois-ci — j'ai mis de côté quelque chose qui vous ressemble vraiment. Venez me voir !" },
      ownerName:   { default: "Julie" },
      ownerRole:   { default: "Votre gérante" },
      accentColor: { default: "#5865F2" },
      bgColor:     { default: "#F9F9FB" },
    };
  },

  parseHTML()  { return [{ tag: 'div[data-type="ownerNote"]' }]; },
  renderHTML({ HTMLAttributes }) { return ["div", { "data-type": "ownerNote", ...HTMLAttributes }]; },
  addNodeView() { return ReactNodeViewRenderer(OwnerNoteView); },
});

export const ownerNoteBlock = {
  title: "Mot de la gérante",
  description: "Message personnel signé de la propriétaire de la boutique.",
  searchTerms: ["note", "message", "gérante", "personnel", "signature", "owner"],
  command: ({ editor, range }: { editor: any; range: any }) => {
    editor.chain().focus().deleteRange(range).insertContent({ type: "ownerNote" }).run();
  },
};
