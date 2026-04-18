"use client";

import { useState, useEffect, useCallback } from "react";
import type { JSONContent } from "@tiptap/core";
import { Copy, Pencil, Trash2, Plus } from "lucide-react";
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

const CATEGORY_COLORS: Record<string, { bg: string; color: string; accent: string }> = {
  saisonnier: { bg: "#FFF0F5", color: "#D0021B",  accent: "#F9A8C9" },
  actualite:  { bg: "#ECFDF5", color: "#15803D",  accent: "#86EFAC" },
  promo:      { bg: "#FFF9E6", color: "#92610A",  accent: "#FCD34D" },
  custom:     { bg: T.accentLight, color: T.accent, accent: "#A5B4FC" },
};

interface EmailTemplate {
  id: string;
  name: string;
  category: string;
  subject: string;
  preheader?: string;
  content_json: JSONContent;
  is_global: boolean;
  created_at: string;
}

interface Props {
  onSelect?: (template: EmailTemplate) => void;
}

function formatDate(iso: string) {
  if (!iso) return "";
  const d = new Date(iso);
  return d.toLocaleDateString("fr-FR", { day: "numeric", month: "short", year: "numeric" });
}

/** Mini email thumbnail — skeleton visuel */
function EmailThumbnail({ category, size = "md" }: { category: string; size?: "sm" | "md" }) {
  const cat = CATEGORY_COLORS[category] ?? CATEGORY_COLORS.custom;
  const isSmall = size === "sm";
  return (
    <div
      className="w-full h-full rounded-lg overflow-hidden bg-white"
      style={{ border: `1px solid ${T.border}` }}
    >
      {/* Colored top bar */}
      <div style={{ height: isSmall ? 6 : 10, background: cat.accent }} />
      {/* Body skeleton */}
      <div style={{ padding: isSmall ? "4px 6px" : "8px 10px", display: "flex", flexDirection: "column", gap: isSmall ? 3 : 5 }}>
        <div style={{ height: isSmall ? 5 : 8, borderRadius: 3, background: "#E5E5EA", width: "70%" }} />
        <div style={{ height: isSmall ? 3 : 5, borderRadius: 3, background: "#F2F2F7", width: "90%" }} />
        <div style={{ height: isSmall ? 3 : 5, borderRadius: 3, background: "#F2F2F7", width: "75%" }} />
        {!isSmall && <div style={{ height: 5, borderRadius: 3, background: "#F2F2F7", width: "60%" }} />}
        <div style={{
          height: isSmall ? 7 : 12,
          borderRadius: isSmall ? 3 : 6,
          background: cat.accent,
          width: isSmall ? "50%" : "55%",
          marginTop: isSmall ? 2 : 4,
          alignSelf: "center",
          opacity: 0.7,
        }} />
        {!isSmall && (
          <>
            <div style={{ height: 4, borderRadius: 3, background: "#F2F2F7", width: "80%", marginTop: 2 }} />
            <div style={{ height: 4, borderRadius: 3, background: "#F2F2F7", width: "55%" }} />
          </>
        )}
      </div>
    </div>
  );
}

export function TemplateLibrary({ onSelect }: Props) {
  const [templates, setTemplates]       = useState<EmailTemplate[]>([]);
  const [loading, setLoading]           = useState(true);
  const [editing, setEditing]           = useState<EmailTemplate | null>(null);
  const [creating, setCreating]         = useState(false);
  const [editContent, setEditContent]   = useState<JSONContent | null>(null);
  const [editName, setEditName]         = useState("");
  const [editSubject, setEditSubject]   = useState("");
  const [editCategory, setEditCategory] = useState("custom");
  const [saving, setSaving]             = useState(false);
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

  const closeEditor = () => { setEditing(null); setCreating(false); setEditContent(null); };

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

  const duplicateTemplate = async (t: EmailTemplate) => {
    await fetch("/api/admin/email-templates", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ name: `${t.name} (copie)`, subject: t.subject, category: "custom", content_json: t.content_json }),
    });
    await load();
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
            <label className="text-xs font-medium block mb-1" style={{ color: T.textTer }}>Sujet de l&apos;email</label>
            <input
              value={editSubject}
              onChange={(e) => setEditSubject(e.target.value)}
              disabled={isReadOnly}
              placeholder="Ex : Bonne fête des Mères"
              className="w-full rounded-xl border px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-[#5865F2]"
              style={{ borderColor: T.border }}
            />
          </div>
          <p className="text-xs" style={{ color: T.textQ }}>
            Utilisez <code className="bg-[#F2F2F7] px-1 rounded">@</code> dans l&apos;éditeur pour insérer des variables (prénom, nom de la boutique, etc.)
          </p>
        </div>

        <MailyEditor
          key={editing?.id ?? "new"}
          contentJson={editContent ?? editing?.content_json}
          editable={!isReadOnly}
          onChange={(json) => setEditContent(json)}
        />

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
  const isMyTemplates = activeCategory === "custom";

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
            <Plus className="h-3.5 w-3.5" />
            Nouveau
          </button>
        )}
      </div>

      {/* Filtres */}
      <div className="flex flex-wrap gap-2">
        <button
          onClick={() => setActiveCategory(null)}
          className="rounded-full px-4 py-1.5 text-sm font-semibold transition-colors"
          style={!activeCategory
            ? { background: T.text, color: "#fff" }
            : { background: T.bg, color: T.textSec }
          }
        >
          Tous
        </button>
        {categories.map((c) => (
          <button
            key={c}
            onClick={() => setActiveCategory(c === activeCategory ? null : c)}
            className="rounded-full px-4 py-1.5 text-sm font-semibold transition-colors"
            style={activeCategory === c
              ? { background: T.text, color: "#fff" }
              : { background: T.bg, color: T.textSec }
            }
          >
            {CATEGORY_LABELS[c]}
          </button>
        ))}
      </div>

      {loading ? (
        <div className="text-sm text-center py-12" style={{ color: T.textTer }}>Chargement…</div>
      ) : filtered.length === 0 ? (
        <div className="rounded-2xl py-16 text-center" style={{ background: "#FAFAFA", border: `1px dashed ${T.border}` }}>
          <p className="text-sm font-semibold mb-1" style={{ color: T.text }}>Aucun modèle dans cette catégorie</p>
          {isMyTemplates && !onSelect && (
            <button onClick={openCreate} className="mt-3 text-sm font-semibold" style={{ color: T.accent }}>
              + Créer mon premier modèle
            </button>
          )}
        </div>
      ) : isMyTemplates ? (
        // ── Mes modèles : vue liste style Klaviyo ─────────────────────────────
        <div className="rounded-2xl overflow-hidden" style={{ border: `1px solid ${T.border}` }}>
          {filtered.map((t, idx) => {
            const cat = CATEGORY_COLORS[t.category] ?? CATEGORY_COLORS.custom;
            return (
              <div
                key={t.id}
                className="group flex items-center gap-4 px-4 py-3 transition-colors hover:bg-[#FAFAFA]"
                style={{ borderTop: idx > 0 ? `1px solid ${T.border}` : undefined }}
              >
                {/* Thumbnail */}
                <div className="shrink-0" style={{ width: 72, height: 52 }}>
                  <EmailThumbnail category={t.category} size="sm" />
                </div>

                {/* Name + subject */}
                <div className="flex-1 min-w-0">
                  <p className="text-sm font-semibold" style={{ color: T.text }}>{t.name}</p>
                  {t.subject && (
                    <p className="text-xs mt-0.5 truncate" style={{ color: T.textTer }}>
                      {t.subject}
                    </p>
                  )}
                </div>

                {/* Date */}
                <p className="text-xs shrink-0 hidden sm:block" style={{ color: T.textQ }}>
                  {formatDate(t.created_at)}
                </p>

                {/* Category badge */}
                <span
                  className="shrink-0 rounded-full px-2.5 py-0.5 text-[11px] font-semibold hidden sm:inline-block"
                  style={cat}
                >
                  {CATEGORY_LABELS[t.category] ?? t.category}
                </span>

                {/* Actions */}
                <div className="flex items-center gap-1 shrink-0 opacity-0 group-hover:opacity-100 transition-opacity">
                  {onSelect ? (
                    <>
                      <button
                        onClick={() => onSelect(t)}
                        className="rounded-lg px-3 py-1.5 text-xs font-semibold transition-colors"
                        style={{ background: T.accent, color: "#fff" }}
                      >
                        Utiliser
                      </button>
                      <button
                        onClick={() => openEdit(t)}
                        className="rounded-lg p-1.5 transition-colors hover:bg-[#F2F2F7]"
                        style={{ color: T.textTer }}
                        title="Aperçu"
                      >
                        <Pencil className="h-3.5 w-3.5" />
                      </button>
                    </>
                  ) : (
                    <>
                      <button
                        onClick={() => openEdit(t)}
                        className="rounded-lg px-3 py-1.5 text-xs font-semibold transition-colors hover:bg-[#F2F2F7]"
                        style={{ color: T.textSec }}
                      >
                        Modifier
                      </button>
                      <button
                        onClick={() => duplicateTemplate(t)}
                        className="rounded-lg p-1.5 transition-colors hover:bg-[#F2F2F7]"
                        style={{ color: T.textTer }}
                        title="Dupliquer"
                      >
                        <Copy className="h-3.5 w-3.5" />
                      </button>
                      {!t.is_global && (
                        <button
                          onClick={() => deleteTemplate(t.id)}
                          className="rounded-lg p-1.5 transition-colors hover:bg-[#FFF0F0]"
                          style={{ color: "#AEAEB2" }}
                          title="Supprimer"
                        >
                          <Trash2 className="h-3.5 w-3.5" />
                        </button>
                      )}
                    </>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      ) : (
        // ── Grille cartes avec aperçu ─────────────────────────────────────────
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
          {filtered.map((t) => {
            const cat = CATEGORY_COLORS[t.category] ?? CATEGORY_COLORS.custom;
            return (
              <div
                key={t.id}
                className="group bg-white rounded-2xl overflow-hidden flex flex-col transition-all hover:shadow-md"
                style={{ border: `1px solid ${T.border}` }}
              >
                {/* Preview zone */}
                <div
                  className="relative overflow-hidden"
                  style={{ height: 160, background: "#F7F7F9", padding: "12px 12px 0" }}
                >
                  <EmailThumbnail category={t.category} size="md" />

                  {/* Hover overlay */}
                  <div
                    className="absolute inset-0 flex items-center justify-center gap-2 opacity-0 group-hover:opacity-100 transition-opacity"
                    style={{ background: "rgba(15,15,20,0.45)" }}
                  >
                    {onSelect ? (
                      <>
                        <button
                          onClick={() => onSelect(t)}
                          className="rounded-xl px-4 py-2 text-xs font-bold transition-colors"
                          style={{ background: "#fff", color: T.accent }}
                        >
                          Utiliser
                        </button>
                        <button
                          onClick={() => openEdit(t)}
                          className="rounded-xl px-4 py-2 text-xs font-bold transition-colors"
                          style={{ background: "rgba(255,255,255,0.15)", color: "#fff", border: "1px solid rgba(255,255,255,0.3)" }}
                        >
                          Aperçu
                        </button>
                      </>
                    ) : (
                      <>
                        <button
                          onClick={() => openEdit(t)}
                          className="rounded-xl px-4 py-2 text-xs font-bold transition-colors"
                          style={{ background: "#fff", color: T.accent }}
                        >
                          {t.is_global ? "Voir / Copier" : "Modifier"}
                        </button>
                        {!t.is_global && (
                          <button
                            onClick={() => duplicateTemplate(t)}
                            className="rounded-xl p-2 transition-colors"
                            style={{ background: "rgba(255,255,255,0.15)", color: "#fff", border: "1px solid rgba(255,255,255,0.3)" }}
                            title="Dupliquer"
                          >
                            <Copy className="h-3.5 w-3.5" />
                          </button>
                        )}
                      </>
                    )}
                  </div>
                </div>

                {/* Info */}
                <div className="p-3 flex-1 flex flex-col gap-1.5">
                  <div className="flex items-start gap-2">
                    <p className="text-sm font-semibold leading-snug flex-1" style={{ color: T.text }}>
                      {t.name}
                    </p>
                    <div className="flex items-center gap-1 shrink-0">
                      <span className="rounded-full px-2 py-0.5 text-[10px] font-semibold" style={cat}>
                        {CATEGORY_LABELS[t.category] ?? t.category}
                      </span>
                      {t.is_global && (
                        <span className="rounded-full px-2 py-0.5 text-[10px] font-medium" style={{ background: T.bg, color: T.textQ }}>
                          Hooklab
                        </span>
                      )}
                    </div>
                  </div>
                  {t.subject && (
                    <p className="text-xs leading-relaxed" style={{ color: T.textTer }}>
                      {t.subject}
                    </p>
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
