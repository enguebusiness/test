"use client";

import { useState, useEffect, useCallback } from "react";
import type { JSONContent } from "@tiptap/core";
import { MailyEditor } from "./MailyEditor";

const T = {
  text: "#1C1C1E", textSec: "#48484A", textTer: "#8E8E93", textQ: "#AEAEB2",
  accent: "#5865F2", accentLight: "#EEF0FF", border: "#E5E5EA", bg: "#F2F2F7",
};

const CATEGORY_LABELS: Record<string, string> = {
  saisonnier: "Saisonnier",
  actualite:  "Actualité",
  promo:      "Promo",
  custom:     "Mes modèles",
};

const CATEGORY_COLORS: Record<string, { bg: string; color: string }> = {
  saisonnier: { bg: "#FFF0F5", color: "#D0021B" },
  actualite:  { bg: "#ECFDF5", color: "#15803D" },
  promo:      { bg: "#FFF9E6", color: "#92610A" },
  custom:     { bg: T.accentLight, color: T.accent },
};

interface EmailTemplate {
  id: string;
  name: string;
  category: string;
  subject: string;
  content_json: JSONContent;
  is_global: boolean;
  created_at: string;
}

interface Props {
  /** Si défini, la bibliothèque est en mode sélection — pas d'édition, juste choisir */
  onSelect?: (template: EmailTemplate) => void;
}

export function TemplateLibrary({ onSelect }: Props) {
  const [templates, setTemplates]     = useState<EmailTemplate[]>([]);
  const [loading, setLoading]         = useState(true);
  const [editing, setEditing]         = useState<EmailTemplate | null>(null);
  const [creating, setCreating]       = useState(false);
  const [editContent, setEditContent] = useState<JSONContent | null>(null);
  const [editName, setEditName]       = useState("");
  const [editSubject, setEditSubject] = useState("");
  const [editCategory, setEditCategory] = useState("custom");
  const [saving, setSaving]           = useState(false);
  const [activeCategory, setActiveCategory] = useState<string | null>(null);

  const load = useCallback(async () => {
    setLoading(true);
    const res = await fetch("/api/admin/email-templates");
    if (res.ok) setTemplates(await res.json());
    setLoading(false);
  }, []);

  useEffect(() => { load(); }, [load]);

  const categories = ["saisonnier", "actualite", "promo", "custom"];
  const filtered = activeCategory
    ? templates.filter((t) => t.category === activeCategory)
    : templates;

  const openEdit = (t: EmailTemplate) => {
    setEditing(t);
    setEditContent(t.content_json);
    setEditName(t.name);
    setEditSubject(t.subject);
    setEditCategory(t.category);
  };

  const openCreate = () => {
    setCreating(true);
    setEditing(null);
    setEditContent(null);
    setEditName("Nouveau modèle");
    setEditSubject("");
    setEditCategory("custom");
  };

  const closeEditor = () => {
    setEditing(null);
    setCreating(false);
    setEditContent(null);
  };

  const saveEdit = async () => {
    if (!editContent) return;
    setSaving(true);
    if (creating) {
      await fetch("/api/admin/email-templates", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ name: editName, subject: editSubject, category: editCategory, content_json: editContent }),
      });
    } else if (editing && !editing.is_global) {
      await fetch(`/api/admin/email-templates/${editing.id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ name: editName, subject: editSubject, category: editCategory, content_json: editContent }),
      });
    }
    setSaving(false);
    await load();
    closeEditor();
  };

  const saveAsNew = async () => {
    if (!editContent) return;
    setSaving(true);
    await fetch("/api/admin/email-templates", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ name: `${editName} (copie)`, subject: editSubject, category: "custom", content_json: editContent }),
    });
    setSaving(false);
    await load();
    closeEditor();
  };

  const deleteTemplate = async (id: string) => {
    if (!confirm("Supprimer ce modèle ?")) return;
    await fetch(`/api/admin/email-templates/${id}`, { method: "DELETE" });
    await load();
  };

  // ── Vue éditeur ──────────────────────────────────────────────────────────────
  if (editing || creating) {
    const isReadOnly = editing?.is_global ?? false;
    return (
      <div className="space-y-4">
        {/* Header */}
        <div className="flex items-center gap-3">
          <button onClick={closeEditor} className="text-sm font-medium px-3 py-1.5 rounded-xl hover:bg-[#F2F2F7] transition-colors" style={{ color: T.textSec }}>
            ← Retour
          </button>
          {isReadOnly && (
            <span className="rounded-full px-2.5 py-1 text-[11px] font-semibold" style={{ background: T.accentLight, color: T.accent }}>
              Modèle Hooklab — lecture seule
            </span>
          )}
        </div>

        {/* Métadonnées */}
        <div className="bg-white rounded-2xl border p-4 space-y-3" style={{ borderColor: T.border }}>
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="text-xs font-medium block mb-1" style={{ color: T.textTer }}>Nom du modèle</label>
              <input
                value={editName}
                onChange={(e) => setEditName(e.target.value)}
                disabled={isReadOnly}
                className="w-full rounded-xl border px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-[#5865F2]"
                style={{ borderColor: T.border }}
              />
            </div>
            <div>
              <label className="text-xs font-medium block mb-1" style={{ color: T.textTer }}>Catégorie</label>
              <select
                value={editCategory}
                onChange={(e) => setEditCategory(e.target.value)}
                disabled={isReadOnly}
                className="w-full rounded-xl border px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-[#5865F2]"
                style={{ borderColor: T.border }}
              >
                {categories.map((c) => (
                  <option key={c} value={c}>{CATEGORY_LABELS[c] ?? c}</option>
                ))}
              </select>
            </div>
          </div>
          <div>
            <label className="text-xs font-medium block mb-1" style={{ color: T.textTer }}>Sujet de l'email</label>
            <input
              value={editSubject}
              onChange={(e) => setEditSubject(e.target.value)}
              disabled={isReadOnly}
              placeholder="Ex: Bonne fête des Mères 💐"
              className="w-full rounded-xl border px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-[#5865F2]"
              style={{ borderColor: T.border }}
            />
          </div>
          <p className="text-xs" style={{ color: T.textQ }}>
            Utilisez <code className="bg-[#F2F2F7] px-1 rounded">@</code> dans l&apos;éditeur pour insérer des variables (prénom, nom de la boutique, etc.)
          </p>
        </div>

        {/* Éditeur Maily — key force le remount si on change de template */}
        <MailyEditor
          key={editing?.id ?? "new"}
          contentJson={editContent ?? editing?.content_json}
          editable={!isReadOnly}
          onChange={(json) => setEditContent(json)}
        />

        {/* Actions */}
        <div className="flex items-center gap-2 justify-end pb-4">
          {onSelect && (
            <button
              onClick={() => {
                const t = editing ?? { id: "", name: editName, category: editCategory, subject: editSubject, content_json: editContent!, is_global: false, created_at: "" };
                onSelect(t as EmailTemplate);
              }}
              className="px-4 py-2 rounded-xl text-sm font-semibold transition-colors"
              style={{ background: T.accent, color: "#fff" }}
            >
              Utiliser ce modèle
            </button>
          )}
          <button
            onClick={saveAsNew}
            disabled={saving || isReadOnly || !editContent}
            className="px-4 py-2 rounded-xl text-sm font-medium border transition-colors hover:bg-[#F2F2F7] disabled:opacity-50"
            style={{ borderColor: T.border, color: T.textSec }}
          >
            Sauvegarder comme nouveau modèle
          </button>
          {!isReadOnly && (
            <button
              onClick={saveEdit}
              disabled={saving || !editContent}
              className="px-4 py-2 rounded-xl text-sm font-semibold transition-colors disabled:opacity-50"
              style={{ background: T.accent, color: "#fff" }}
            >
              {saving ? "Enregistrement…" : creating ? "Créer le modèle" : "Enregistrer"}
            </button>
          )}
        </div>
      </div>
    );
  }

  // ── Vue bibliothèque ─────────────────────────────────────────────────────────
  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold" style={{ color: T.text }}>Modèles email</h1>
          <p className="text-sm mt-0.5" style={{ color: T.textTer }}>
            {onSelect ? "Choisissez un modèle de départ" : "Votre bibliothèque de templates"}
          </p>
        </div>
        {!onSelect && (
          <button
            onClick={openCreate}
            className="flex items-center gap-1.5 rounded-xl px-4 py-2 text-sm font-semibold transition-colors"
            style={{ background: T.accent, color: "#fff" }}
          >
            + Nouveau modèle
          </button>
        )}
      </div>

      {/* Filtres par catégorie */}
      <div className="flex flex-wrap gap-2">
        <button
          onClick={() => setActiveCategory(null)}
          className="rounded-full px-3 py-1.5 text-xs font-semibold transition-colors"
          style={!activeCategory
            ? { background: T.accent, color: "#fff" }
            : { background: T.bg, color: T.textSec }
          }
        >
          Tous
        </button>
        {categories.map((c) => (
          <button
            key={c}
            onClick={() => setActiveCategory(c === activeCategory ? null : c)}
            className="rounded-full px-3 py-1.5 text-xs font-semibold transition-colors"
            style={activeCategory === c
              ? { background: T.accent, color: "#fff" }
              : { background: T.bg, color: T.textSec }
            }
          >
            {CATEGORY_LABELS[c]}
          </button>
        ))}
      </div>

      {/* Grille */}
      {loading ? (
        <div className="text-sm text-center py-12" style={{ color: T.textTer }}>Chargement…</div>
      ) : filtered.length === 0 ? (
        <div className="text-sm text-center py-12" style={{ color: T.textTer }}>Aucun modèle dans cette catégorie.</div>
      ) : (
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          {filtered.map((t) => {
            const cat = CATEGORY_COLORS[t.category] ?? CATEGORY_COLORS.custom;
            return (
              <div
                key={t.id}
                className="bg-white rounded-2xl border p-4 flex flex-col gap-3 transition-shadow hover:shadow-sm"
                style={{ borderColor: T.border }}
              >
                <div className="flex items-start justify-between gap-2">
                  <div className="min-w-0 flex-1">
                    <p className="text-sm font-semibold truncate" style={{ color: T.text }}>{t.name}</p>
                    {t.subject && (
                      <p className="text-xs mt-0.5 truncate" style={{ color: T.textTer }}>Sujet : {t.subject}</p>
                    )}
                  </div>
                  <div className="flex items-center gap-1 shrink-0">
                    <span className="rounded-full px-2 py-0.5 text-[11px] font-semibold" style={cat}>
                      {CATEGORY_LABELS[t.category] ?? t.category}
                    </span>
                    {t.is_global && (
                      <span className="rounded-full px-2 py-0.5 text-[11px] font-medium" style={{ background: T.bg, color: T.textTer }}>
                        Hooklab
                      </span>
                    )}
                  </div>
                </div>

                <div className="flex items-center gap-2 mt-auto">
                  {onSelect ? (
                    <>
                      <button
                        onClick={() => onSelect(t)}
                        className="flex-1 rounded-xl py-2 text-xs font-semibold transition-colors"
                        style={{ background: T.accent, color: "#fff" }}
                      >
                        Utiliser
                      </button>
                      <button
                        onClick={() => openEdit(t)}
                        className="rounded-xl px-3 py-2 text-xs font-medium border transition-colors hover:bg-[#F2F2F7]"
                        style={{ borderColor: T.border, color: T.textSec }}
                      >
                        Aperçu
                      </button>
                    </>
                  ) : (
                    <>
                      <button
                        onClick={() => openEdit(t)}
                        className="flex-1 rounded-xl py-2 text-xs font-semibold transition-colors"
                        style={{ background: T.accentLight, color: T.accent }}
                      >
                        {t.is_global ? "Voir / Copier" : "Modifier"}
                      </button>
                      {!t.is_global && (
                        <button
                          onClick={() => deleteTemplate(t.id)}
                          className="rounded-xl px-3 py-2 text-xs font-medium border transition-colors hover:bg-[#FFF0F0]"
                          style={{ borderColor: T.border, color: "#D0021B" }}
                        >
                          ✕
                        </button>
                      )}
                    </>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
