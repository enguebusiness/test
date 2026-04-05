"use client";

import { useState, useEffect } from "react";
import Link from "next/link";
import {
  Plus, Pencil, Trash2, ChevronRight, Users, X, Check,
  ArrowRight, Loader2,
} from "lucide-react";
import {
  SEGMENT_DEFS, GROUP_META, type SegmentGroup,
  type CustomSegmentDef, type CustomCondition, type ConditionOp,
  CONDITION_META, conditionLabel, ICON_PRESETS, COLOR_PRESETS,
} from "./segment-definitions";

const T = {
  text: "#1C1C1E", textSec: "#48484A", textTer: "#8E8E93", textQ: "#AEAEB2",
  accent: "#5865F2", accentLight: "#EEF0FF", bg: "#F2F2F7", surface: "#FFFFFF",
  border: "#E5E5EA",
};

function genId() { return crypto.randomUUID(); }

function formatCustomerName(c: { first_name: string | null; last_name: string | null; email: string }): string {
  const name = [c.first_name, c.last_name].filter(Boolean).join(" ");
  return name || c.email;
}
function customerInitial(c: { first_name: string | null; last_name: string | null; email: string }): string {
  return ((c.first_name ?? c.email)[0] ?? "?").toUpperCase();
}
function relativeTime(iso: string | null): string {
  if (!iso) return "—";
  const d = Math.floor((Date.now() - new Date(iso).getTime()) / 86_400_000);
  if (d === 0) return "Aujourd'hui";
  if (d === 1) return "Hier";
  if (d < 30) return `Il y a ${d}j`;
  if (d < 365) return `Il y a ${Math.round(d / 30)}m`;
  return `Il y a ${Math.round(d / 365)}a`;
}

// ─── Customer Panel ───────────────────────────────────────────────────────────

function CustomerPanel({
  segId, color, bg, onClose,
}: {
  segId: string;
  color: string;
  bg: string;
  onClose: () => void;
}) {
  const [customers, setCustomers] = useState<{ id: string; first_name: string | null; last_name: string | null; email: string; visit_count: number; last_visit_at: string | null }[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetch(`/api/admin/segments/${encodeURIComponent(segId)}/customers`)
      .then(r => r.json())
      .then(d => { setCustomers(d.customers ?? []); setLoading(false); })
      .catch(() => setLoading(false));
  }, [segId]);

  return (
    <div
      className="mt-3 rounded-2xl overflow-hidden"
      style={{ border: `1px solid ${color}30`, background: `${bg}` }}
    >
      <div className="flex items-center justify-between px-4 py-3" style={{ borderBottom: `1px solid ${color}20` }}>
        <p className="text-xs font-bold" style={{ color: T.text }}>
          {loading ? "Chargement…" : `${customers.length} client${customers.length > 1 ? "s" : ""}`}
        </p>
        <button
          onClick={onClose}
          className="flex h-6 w-6 items-center justify-center rounded-full"
          style={{ background: T.bg }}
        >
          <X className="h-3 w-3" style={{ color: T.textTer }} />
        </button>
      </div>

      {loading ? (
        <div className="flex items-center justify-center py-6">
          <Loader2 className="h-5 w-5 animate-spin" style={{ color }} />
        </div>
      ) : customers.length === 0 ? (
        <p className="px-4 py-4 text-xs" style={{ color: T.textQ }}>Aucun client dans ce segment.</p>
      ) : (
        <div className="max-h-64 overflow-y-auto divide-y" style={{ borderColor: `${color}15` }}>
          {customers.map(c => (
            <Link
              key={c.id}
              href={`/admin/customers/${c.id}`}
              className="flex items-center gap-3 px-4 py-2.5 transition-all hover:bg-white/60 active:scale-[0.99]"
            >
              <div
                className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full text-[11px] font-bold"
                style={{ background: `${color}20`, color }}
              >
                {customerInitial(c)}
              </div>
              <div className="min-w-0 flex-1">
                <p className="truncate text-xs font-semibold" style={{ color: T.text }}>{formatCustomerName(c)}</p>
                <p className="text-[10px]" style={{ color: T.textQ }}>
                  {c.visit_count} visite{c.visit_count > 1 ? "s" : ""} · {relativeTime(c.last_visit_at)}
                </p>
              </div>
              <ArrowRight className="h-3 w-3 shrink-0" style={{ color: T.textTer }} />
            </Link>
          ))}
        </div>
      )}
    </div>
  );
}

// ─── Segment Editor ───────────────────────────────────────────────────────────

function SegmentEditor({
  initial,
  onSave,
  onClose,
  onDelete,
}: {
  initial: CustomSegmentDef | null;
  onSave: (seg: CustomSegmentDef) => Promise<void>;
  onClose: () => void;
  onDelete?: () => Promise<void>;
}) {
  const [label, setLabel] = useState(initial?.label ?? "");
  const [icon, setIcon] = useState(initial?.icon ?? "⭐");
  const [colorIdx, setColorIdx] = useState(() => {
    if (!initial) return 0;
    return COLOR_PRESETS.findIndex(p => p.color === initial.badgeColor) ?? 0;
  });
  const [conditions, setConditions] = useState<CustomCondition[]>(initial?.conditions ?? []);
  const [operator, setOperator] = useState<"and" | "or">(initial?.operator ?? "and");
  const [saving, setSaving] = useState(false);
  const [confirmDelete, setConfirmDelete] = useState(false);
  const [deleting, setDeleting] = useState(false);

  const addCondition = (op: ConditionOp) => {
    setConditions(prev => [...prev, { op, value: CONDITION_META[op].defaultValue }]);
  };

  const updateCondition = (idx: number, updated: CustomCondition) => {
    setConditions(prev => prev.map((c, i) => i === idx ? updated : c));
  };

  const removeCondition = (idx: number) => {
    setConditions(prev => prev.filter((_, i) => i !== idx));
  };

  const handleSave = async () => {
    if (!label.trim()) return;
    setSaving(true);
    const palette = COLOR_PRESETS[colorIdx] ?? COLOR_PRESETS[0];
    const seg: CustomSegmentDef = {
      id: initial?.id ?? genId(),
      label: label.trim(),
      icon,
      group: "custom",
      badgeColor: palette.color,
      badgeBg: palette.bg,
      conditions,
      operator,
    };
    await onSave(seg);
    setSaving(false);
  };

  return (
    <div className="fixed inset-0 z-50 flex items-end justify-center bg-black/40" onClick={onClose}>
      <div
        className="w-full max-w-lg rounded-t-[28px] overflow-hidden"
        style={{ background: T.surface }}
        onClick={e => e.stopPropagation()}
      >
        {/* Handle */}
        <div className="flex justify-center pt-3 pb-1">
          <div className="h-1 w-10 rounded-full" style={{ background: T.border }} />
        </div>

        <div className="px-6 pt-2 pb-8 space-y-5 overflow-y-auto max-h-[90vh]">
          <div className="flex items-center justify-between">
            <p className="text-base font-bold" style={{ color: T.text }}>
              {initial ? "Modifier le segment" : "Nouveau segment"}
            </p>
            <button onClick={onClose} className="flex h-8 w-8 items-center justify-center rounded-full" style={{ background: T.bg }}>
              <X className="h-4 w-4" style={{ color: T.textTer }} />
            </button>
          </div>

          {/* Icon + Nom */}
          <div className="flex gap-3 items-start">
            <div className="space-y-1.5">
              <p className="text-[10px] font-semibold uppercase tracking-wide" style={{ color: T.textQ }}>Icône</p>
              <div className="flex flex-wrap gap-1.5" style={{ maxWidth: 128 }}>
                {ICON_PRESETS.map(ic => (
                  <button
                    key={ic}
                    onClick={() => setIcon(ic)}
                    className="h-8 w-8 rounded-lg text-base flex items-center justify-center transition-all"
                    style={icon === ic ? { background: T.accent } : { background: T.bg }}
                  >
                    {ic}
                  </button>
                ))}
              </div>
            </div>
            <div className="flex-1 space-y-1.5">
              <p className="text-[10px] font-semibold uppercase tracking-wide" style={{ color: T.textQ }}>Nom</p>
              <input
                type="text"
                value={label}
                onChange={e => setLabel(e.target.value)}
                placeholder="Ex : Clientes VIP locales"
                className="w-full rounded-xl px-3 py-2.5 text-sm outline-none"
                style={{ background: T.bg, color: T.text }}
              />
              {/* Couleur */}
              <div className="flex gap-1.5 mt-1.5">
                {COLOR_PRESETS.map((p, i) => (
                  <button
                    key={i}
                    onClick={() => setColorIdx(i)}
                    className="h-6 w-6 rounded-full transition-all"
                    style={{
                      background: p.color,
                      outline: colorIdx === i ? `3px solid ${p.color}` : "none",
                      outlineOffset: 2,
                    }}
                  />
                ))}
              </div>
            </div>
          </div>

          {/* Conditions */}
          <div>
            <div className="flex items-center justify-between mb-2">
              <p className="text-[10px] font-semibold uppercase tracking-wide" style={{ color: T.textQ }}>Conditions</p>
              {conditions.length >= 2 && (
                <div className="flex gap-1">
                  {(["and", "or"] as const).map(op => (
                    <button
                      key={op}
                      onClick={() => setOperator(op)}
                      className="rounded-full px-2.5 py-0.5 text-[10px] font-bold uppercase"
                      style={operator === op
                        ? { background: T.accent, color: "#fff" }
                        : { background: T.bg, color: T.textTer }}
                    >
                      {op === "and" ? "ET (toutes)" : "OU (une des)"}
                    </button>
                  ))}
                </div>
              )}
            </div>

            {conditions.length === 0 && (
              <p className="text-xs mb-2" style={{ color: T.textQ }}>Aucune condition — le segment sera vide.</p>
            )}

            <div className="space-y-2">
              {conditions.map((cond, i) => (
                <div
                  key={i}
                  className="flex items-center gap-2 rounded-xl px-3 py-2"
                  style={{ background: T.bg }}
                >
                  <span className="flex-1 text-xs font-semibold" style={{ color: T.textSec }}>
                    {CONDITION_META[cond.op].label}
                  </span>
                  <input
                    type="number"
                    value={cond.value}
                    min={1}
                    onChange={e => updateCondition(i, { ...cond, value: Math.max(1, parseInt(e.target.value) || 1) })}
                    className="w-16 rounded-lg px-2 py-1 text-xs font-bold text-center outline-none"
                    style={{ background: T.surface, color: T.text, border: `1px solid ${T.border}` }}
                  />
                  <span className="text-[10px]" style={{ color: T.textQ }}>{CONDITION_META[cond.op].unit}</span>
                  <button onClick={() => removeCondition(i)} className="flex h-5 w-5 items-center justify-center rounded-full" style={{ color: "#FF3B30" }}>
                    <X className="h-3 w-3" />
                  </button>
                </div>
              ))}
            </div>

            {/* Ajouter une condition */}
            <div className="mt-2 flex flex-wrap gap-1.5">
              {(Object.keys(CONDITION_META) as ConditionOp[]).map(op => (
                <button
                  key={op}
                  onClick={() => addCondition(op)}
                  className="flex items-center gap-1 rounded-full px-2.5 py-1 text-[10px] font-semibold transition-all hover:opacity-80"
                  style={{ background: T.accentLight, color: T.accent, border: `1px dashed #C7CCFF` }}
                >
                  <Plus className="h-2.5 w-2.5" />
                  {CONDITION_META[op].label}
                </button>
              ))}
            </div>
          </div>

          {/* Prévisualisation de la description */}
          {conditions.length > 0 && (
            <div className="rounded-xl px-3 py-2.5" style={{ background: T.accentLight }}>
              <p className="text-xs" style={{ color: T.accent }}>
                {conditions.map((c, i) => (
                  <span key={i}>
                    {i > 0 && <span className="font-bold mx-1">{operator === "and" ? "ET" : "OU"}</span>}
                    {conditionLabel(c)}
                  </span>
                ))}
              </p>
            </div>
          )}

          {/* Save */}
          <button
            onClick={handleSave}
            disabled={saving || !label.trim()}
            className="flex w-full items-center justify-center gap-2 rounded-full py-4 text-sm font-bold text-white disabled:opacity-40"
            style={{ background: T.accent }}
          >
            {saving ? <Loader2 className="h-4 w-4 animate-spin" /> : <Check className="h-4 w-4" />}
            {saving ? "Enregistrement…" : "Enregistrer"}
          </button>

          {/* Supprimer */}
          {initial && onDelete && (
            !confirmDelete ? (
              <button
                onClick={() => setConfirmDelete(true)}
                className="flex w-full items-center justify-center gap-2 rounded-full py-3 text-sm font-semibold"
                style={{ background: "#FFF1F0", color: "#FF3B30" }}
              >
                <Trash2 className="h-4 w-4" /> Supprimer ce segment
              </button>
            ) : (
              <div className="flex gap-2">
                <button onClick={() => setConfirmDelete(false)} className="flex-1 rounded-full py-3 text-sm font-semibold" style={{ background: T.bg, color: T.textSec }}>Annuler</button>
                <button
                  onClick={async () => { setDeleting(true); await onDelete(); }}
                  disabled={deleting}
                  className="flex-1 rounded-full py-3 text-sm font-bold disabled:opacity-50"
                  style={{ background: "#FF3B30", color: "#fff" }}
                >
                  {deleting ? "Suppression…" : "Confirmer"}
                </button>
              </div>
            )
          )}
        </div>
      </div>
    </div>
  );
}

// ─── Main ─────────────────────────────────────────────────────────────────────

interface Props {
  counts: Record<string, number>;
  total: number;
  initialCustomSegments: CustomSegmentDef[];
}

type ViewState = { segId: string; color: string; bg: string } | null;

export function SegmentsClient({ counts, total, initialCustomSegments }: Props) {
  const [customSegs, setCustomSegs] = useState<CustomSegmentDef[]>(initialCustomSegments);
  const [viewing, setViewing] = useState<ViewState>(null);
  const [editing, setEditing] = useState<CustomSegmentDef | null | "new">(null);

  const handleSave = async (seg: CustomSegmentDef) => {
    await fetch("/api/admin/segments", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ segment: seg }),
    });
    setCustomSegs(prev => {
      const idx = prev.findIndex(s => s.id === seg.id);
      if (idx >= 0) return prev.map(s => s.id === seg.id ? seg : s);
      return [...prev, seg];
    });
    setEditing(null);
  };

  const handleDelete = async (id: string) => {
    await fetch(`/api/admin/segments?id=${encodeURIComponent(id)}`, { method: "DELETE" });
    setCustomSegs(prev => prev.filter(s => s.id !== id));
    setEditing(null);
  };

  const toggleView = (segId: string, color: string, bg: string) => {
    setViewing(prev => prev?.segId === segId ? null : { segId, color, bg });
  };

  const groups: SegmentGroup[] = ["rfm", "fidelite", "engagement"];

  return (
    <>
      <div className="max-w-2xl space-y-8">
        <div className="flex items-end justify-between">
          <div>
            <h1 className="text-2xl font-bold" style={{ color: T.text }}>Segments</h1>
            <p className="mt-1 text-sm" style={{ color: T.textTer }}>
              Groupes dynamiques · {total} client{total !== 1 ? "s" : ""} au total
            </p>
          </div>
          <button
            onClick={() => setEditing("new")}
            className="flex items-center gap-2 rounded-full px-4 py-2.5 text-sm font-bold text-white transition-all active:scale-95"
            style={{ background: T.accent }}
          >
            <Plus className="h-4 w-4" /> Nouveau segment
          </button>
        </div>

        {/* Built-in segments */}
        {groups.map(group => {
          const segs = SEGMENT_DEFS.filter(s => s.group === group);
          const meta = GROUP_META[group];
          return (
            <div key={group}>
              <div className="mb-3">
                <p className="text-xs font-bold tracking-wide uppercase" style={{ color: T.textTer }}>{meta.label}</p>
                <p className="text-xs mt-0.5" style={{ color: "#AEAEB2" }}>{meta.description}</p>
              </div>
              <div className="space-y-2">
                {segs.map(seg => {
                  const count = counts[seg.id] ?? 0;
                  const isViewing = viewing?.segId === seg.id;
                  return (
                    <div key={seg.id}>
                      <div
                        className="flex items-center justify-between rounded-2xl px-5 py-3.5"
                        style={{ background: T.surface, border: `1px solid ${isViewing ? seg.badgeColor + "40" : T.border}` }}
                      >
                        <div className="flex items-center gap-4 min-w-0">
                          <span className="text-xl shrink-0">{seg.icon}</span>
                          <div className="min-w-0">
                            <p className="text-sm font-semibold" style={{ color: T.text }}>{seg.label}</p>
                            <p className="text-xs mt-0.5" style={{ color: T.textTer }}>{seg.description}</p>
                          </div>
                        </div>
                        <div className="flex items-center gap-2 shrink-0">
                          <div className="text-right">
                            <p className="text-lg font-bold tabular-nums" style={{ color: count > 0 ? T.text : "#AEAEB2" }}>{count}</p>
                            <p className="text-[10px]" style={{ color: T.textTer }}>clients</p>
                          </div>
                          <button
                            onClick={() => toggleView(seg.id, seg.badgeColor, seg.badgeBg)}
                            className="flex items-center rounded-xl px-3 py-1.5 text-xs font-semibold transition-all hover:opacity-80"
                            style={isViewing
                              ? { background: seg.badgeColor, color: "#fff" }
                              : { background: seg.badgeBg, color: seg.badgeColor }
                            }
                          >
                            <Users className="h-3 w-3 mr-1" />
                            {isViewing ? "Masquer" : "Voir"}
                          </button>
                          <Link
                            href={`/admin/campagnes?segment=${seg.id}`}
                            className="flex items-center rounded-xl px-3 py-1.5 text-xs font-semibold transition-all hover:opacity-80"
                            style={{ background: "#EEF0FF", color: T.accent }}
                          >
                            Campagne <ChevronRight className="h-3 w-3 ml-0.5" />
                          </Link>
                        </div>
                      </div>
                      {isViewing && (
                        <CustomerPanel
                          segId={seg.id}
                          color={seg.badgeColor}
                          bg={seg.badgeBg}
                          onClose={() => setViewing(null)}
                        />
                      )}
                    </div>
                  );
                })}
              </div>
            </div>
          );
        })}

        {/* Custom segments */}
        {customSegs.length > 0 && (
          <div>
            <div className="mb-3">
              <p className="text-xs font-bold tracking-wide uppercase" style={{ color: T.textTer }}>Mes segments</p>
              <p className="text-xs mt-0.5" style={{ color: "#AEAEB2" }}>Segments personnalisés pour votre boutique</p>
            </div>
            <div className="space-y-2">
              {customSegs.map(seg => {
                const isViewing = viewing?.segId === seg.id;
                const descParts = seg.conditions.map(c => conditionLabel(c));
                const desc = descParts.join(seg.operator === "and" ? " · " : " OU ");
                return (
                  <div key={seg.id}>
                    <div
                      className="flex items-center justify-between rounded-2xl px-5 py-3.5"
                      style={{ background: T.surface, border: `1px solid ${isViewing ? seg.badgeColor + "40" : T.border}` }}
                    >
                      <div className="flex items-center gap-4 min-w-0">
                        <span className="text-xl shrink-0">{seg.icon}</span>
                        <div className="min-w-0">
                          <p className="text-sm font-semibold" style={{ color: T.text }}>{seg.label}</p>
                          {desc && <p className="text-xs mt-0.5 truncate" style={{ color: T.textTer }}>{desc}</p>}
                        </div>
                      </div>
                      <div className="flex items-center gap-2 shrink-0">
                        <button
                          onClick={() => setEditing(seg)}
                          className="flex h-8 w-8 items-center justify-center rounded-xl transition-all hover:opacity-80"
                          style={{ background: T.bg }}
                        >
                          <Pencil className="h-3.5 w-3.5" style={{ color: T.textTer }} />
                        </button>
                        <button
                          onClick={() => toggleView(seg.id, seg.badgeColor, seg.badgeBg)}
                          className="flex items-center rounded-xl px-3 py-1.5 text-xs font-semibold transition-all hover:opacity-80"
                          style={isViewing
                            ? { background: seg.badgeColor, color: "#fff" }
                            : { background: seg.badgeBg, color: seg.badgeColor }
                          }
                        >
                          <Users className="h-3 w-3 mr-1" />
                          {isViewing ? "Masquer" : "Voir"}
                        </button>
                        <Link
                          href={`/admin/campagnes?segment=${seg.id}`}
                          className="flex items-center rounded-xl px-3 py-1.5 text-xs font-semibold transition-all hover:opacity-80"
                          style={{ background: "#EEF0FF", color: T.accent }}
                        >
                          Campagne <ChevronRight className="h-3 w-3 ml-0.5" />
                        </Link>
                      </div>
                    </div>
                    {isViewing && (
                      <CustomerPanel
                        segId={seg.id}
                        color={seg.badgeColor}
                        bg={seg.badgeBg}
                        onClose={() => setViewing(null)}
                      />
                    )}
                  </div>
                );
              })}
            </div>
          </div>
        )}
      </div>

      {/* Editor modal */}
      {editing !== null && (
        <SegmentEditor
          initial={editing === "new" ? null : editing}
          onSave={handleSave}
          onClose={() => setEditing(null)}
          onDelete={editing !== "new" ? () => handleDelete((editing as CustomSegmentDef).id) : undefined}
        />
      )}
    </>
  );
}
