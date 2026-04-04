"use client";

import { useState } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { Pencil, Check, NotebookPen } from "lucide-react";

const T = {
  text: "#1C1C1E", textSec: "#48484A", textTer: "#8E8E93", textQ: "#AEAEB2",
  accent: "#5865F2", accentLight: "#EEF0FF", bg: "#F2F2F7", border: "#E5E5EA",
};

const QUICK_TAGS = [
  "Client difficile", "Très fidèle", "Allergies",
  "Fan de remises", "Préfère le matin", "Ne pas relancer",
  "Adore discuter", "Vient avec son animal", "Exigeante",
];

export function CustomerNotesClient({
  customerId,
  initialNotes,
}: {
  customerId: string;
  initialNotes: string | null;
}) {
  const [notes, setNotes]     = useState(initialNotes);
  const [editing, setEditing] = useState(false);
  const [draft, setDraft]     = useState(initialNotes ?? "");
  const [saving, setSaving]   = useState(false);

  const handleSave = async () => {
    setSaving(true);
    try {
      const res = await fetch(`/api/customers/${customerId}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ notes: draft.trim() || null }),
      });
      if (res.ok) {
        const data = await res.json();
        setNotes(data.notes ?? null);
        setEditing(false);
      }
    } finally {
      setSaving(false);
    }
  };

  const appendTag = (tag: string) => {
    setDraft((prev) => (prev.trim() ? `${prev.trim()}\n${tag}` : tag));
  };

  return (
    <div className="bento-card p-5">
      <div className="flex items-center justify-between mb-3">
        <p className="text-[10px] font-semibold uppercase tracking-widest" style={{ color: T.textQ }}>
          Notes professionnelles
        </p>
        {!editing && (
          <button
            onClick={() => { setDraft(notes ?? ""); setEditing(true); }}
            className="flex items-center gap-1 rounded-lg px-2 py-1 text-xs font-semibold transition-colors hover:bg-[#F2F2F7]"
            style={{ color: T.accent }}
          >
            <Pencil className="h-3 w-3" aria-hidden="true" />
            {notes ? "Modifier" : "Ajouter"}
          </button>
        )}
      </div>

      <AnimatePresence mode="wait" initial={false}>
        {editing ? (
          <motion.div
            key="editing"
            className="space-y-2"
            initial={{ opacity: 0, y: 4 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -4 }}
            transition={{ duration: 0.15 }}
          >
            {/* Quick tags */}
            <div className="flex flex-wrap gap-1.5">
              {QUICK_TAGS.map((tag) => (
                <button
                  key={tag}
                  type="button"
                  onClick={() => appendTag(tag)}
                  className="rounded-full px-2.5 py-0.5 text-[10px] font-medium transition-all hover:opacity-80 active:scale-95"
                  style={{ background: T.bg, color: T.textSec, border: `1px solid ${T.border}` }}
                >
                  {tag}
                </button>
              ))}
            </div>

            <textarea
              autoFocus
              value={draft}
              onChange={(e) => setDraft(e.target.value)}
              rows={3}
              placeholder="Habitudes, préférences, informations importantes…"
              className="w-full rounded-xl px-3 py-2.5 text-sm resize-none focus:outline-none"
              style={{ background: T.bg, color: T.text, border: "none" }}
            />
            <div className="flex gap-2">
              <button
                onClick={() => setEditing(false)}
                className="flex-1 rounded-xl py-2 text-xs font-semibold"
                style={{ background: T.bg, color: T.textSec }}
              >
                Annuler
              </button>
              <button
                onClick={handleSave}
                disabled={saving}
                className="flex-1 rounded-xl py-2 text-xs font-semibold text-white flex items-center justify-center gap-1.5"
                style={{ background: saving ? T.textQ : T.accent }}
              >
                {saving
                  ? <div className="h-3.5 w-3.5 rounded-full border-2 border-white border-t-transparent animate-spin" />
                  : <><Check className="h-3.5 w-3.5" aria-hidden="true" />Enregistrer</>}
              </button>
            </div>
          </motion.div>
        ) : notes ? (
          <motion.p
            key="notes"
            className="text-sm whitespace-pre-wrap"
            style={{ color: T.textSec }}
            initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}
            transition={{ duration: 0.15 }}
          >{notes}</motion.p>
        ) : (
          <motion.button
            key="empty"
            onClick={() => { setDraft(""); setEditing(true); }}
            className="flex items-center gap-2 w-full text-left"
            initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}
            transition={{ duration: 0.15 }}
          >
            <NotebookPen className="h-4 w-4 shrink-0" aria-hidden="true" style={{ color: T.textQ }} />
            <p className="text-sm" style={{ color: T.textQ }}>
              Ajouter une note visible uniquement par vous…
            </p>
          </motion.button>
        )}
      </AnimatePresence>
    </div>
  );
}
