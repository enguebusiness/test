"use client";

import { useState, useEffect } from "react";
import Link from "next/link";
import {
  Plus, Pencil, Trash2, ChevronRight, X, Check,
  ArrowRight, Loader2, Users2, Megaphone,
} from "lucide-react";
import {
  SEGMENT_DEFS, GROUP_META, type SegmentGroup,
  type CustomSegmentDef, type CustomCondition, type ConditionOp,
  CONDITION_META, conditionLabel, ICON_PRESETS, COLOR_PRESETS,
} from "./segment-definitions";

const T = {
  text: "#1C1C1E", textSec: "#48484A", textTer: "#8E8E93", textQ: "#AEAEB2",
  accent: "#5865F2", accentLight: "#EEF0FF",
  bg: "#F2F2F7", surface: "#FFFFFF", border: "#E5E5EA",
};

function genId() { return crypto.randomUUID(); }

function fmt(c: { first_name: string | null; last_name: string | null; email: string }) {
  return [c.first_name, c.last_name].filter(Boolean).join(" ") || c.email;
}
function initial(c: { first_name: string | null; email: string }) {
  return ((c.first_name ?? c.email)[0] ?? "?").toUpperCase();
}
function ago(iso: string | null) {
  if (!iso) return "—";
  const d = Math.floor((Date.now() - new Date(iso).getTime()) / 86_400_000);
  if (d === 0) return "Aujourd'hui";
  if (d === 1) return "Hier";
  if (d < 30) return `Il y a ${d}j`;
  return `Il y a ${Math.round(d / 30)}m`;
}

// ─── Customer Panel ───────────────────────────────────────────────────────────

function CustomerPanel({ segId, color, onClose }: { segId: string; color: string; onClose: () => void }) {
  const [customers, setCustomers] = useState<{ id: string; first_name: string | null; last_name: string | null; email: string; visit_count: number; last_visit_at: string | null }[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetch(`/api/admin/segments/${encodeURIComponent(segId)}/customers`)
      .then(r => r.json())
      .then(d => { setCustomers(d.customers ?? []); setLoading(false); })
      .catch(() => setLoading(false));
  }, [segId]);

  return (
    <div className="mx-1 mb-1 rounded-2xl overflow-hidden" style={{ background: T.bg, border: `1px solid ${T.border}` }}>
      {/* Header */}
      <div className="flex items-center justify-between px-4 py-2.5" style={{ borderBottom: `1px solid ${T.border}` }}>
        <p className="text-xs font-semibold" style={{ color: T.textSec }}>
          {loading ? "Chargement…" : `${customers.length} client${customers.length !== 1 ? "s" : ""} dans ce segment`}
        </p>
        <button onClick={onClose} className="flex h-6 w-6 items-center justify-center rounded-full transition-colors hover:bg-white">
          <X className="h-3 w-3" style={{ color: T.textTer }} />
        </button>
      </div>

      {loading ? (
        <div className="flex items-center justify-center py-6">
          <Loader2 className="h-4 w-4 animate-spin" style={{ color: T.accent }} />
        </div>
      ) : customers.length === 0 ? (
        <div className="px-4 py-5 text-center">
          <p className="text-xs" style={{ color: T.textQ }}>Aucun client ne correspond à ces conditions.</p>
        </div>
      ) : (
        <div className="max-h-56 overflow-y-auto">
          {customers.map((c, i) => (
            <Link
              key={c.id}
              href={`/admin/customers/${c.id}`}
              className="flex items-center gap-3 px-4 py-2.5 transition-all hover:bg-white active:scale-[0.99]"
              style={i > 0 ? { borderTop: `1px solid ${T.border}` } : undefined}
            >
              <div
                className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full text-[11px] font-bold"
                style={{ background: `${color}18`, color }}
              >
                {initial(c)}
              </div>
              <div className="min-w-0 flex-1">
                <p className="truncate text-xs font-semibold" style={{ color: T.text }}>{fmt(c)}</p>
                <p className="text-[10px]" style={{ color: T.textQ }}>{c.visit_count} visite{c.visit_count !== 1 ? "s" : ""} · {ago(c.last_visit_at)}</p>
              </div>
              <ArrowRight className="h-3 w-3 shrink-0" style={{ color: T.textQ }} />
            </Link>
          ))}
        </div>
      )}
    </div>
  );
}

// ─── Segment Editor (bottom sheet) ───────────────────────────────────────────

function SegmentEditor({ initial: init, onSave, onClose, onDelete }: {
  initial: CustomSegmentDef | null;
  onSave: (seg: CustomSegmentDef) => Promise<void>;
  onClose: () => void;
  onDelete?: () => Promise<void>;
}) {
  const [label, setLabel] = useState(init?.label ?? "");
  const [icon, setIcon] = useState(init?.icon ?? "⭐");
  const [colorIdx, setColorIdx] = useState(() => Math.max(0, COLOR_PRESETS.findIndex(p => p.color === init?.badgeColor)));
  const [conditions, setConditions] = useState<CustomCondition[]>(init?.conditions ?? []);
  const [operator, setOperator] = useState<"and" | "or">(init?.operator ?? "and");
  const [saving, setSaving] = useState(false);
  const [confirmDelete, setConfirmDelete] = useState(false);
  const [deleting, setDeleting] = useState(false);

  const addCondition = (op: ConditionOp) =>
    setConditions(prev => [...prev, { op, value: CONDITION_META[op].defaultValue }]);
  const updateCondition = (idx: number, c: CustomCondition) =>
    setConditions(prev => prev.map((x, i) => i === idx ? c : x));
  const removeCondition = (idx: number) =>
    setConditions(prev => prev.filter((_, i) => i !== idx));

  const handleSave = async () => {
    if (!label.trim()) return;
    setSaving(true);
    const pal = COLOR_PRESETS[colorIdx] ?? COLOR_PRESETS[0];
    await onSave({ id: init?.id ?? genId(), label: label.trim(), icon, group: "custom", badgeColor: pal.color, badgeBg: pal.bg, conditions, operator });
    setSaving(false);
  };

  return (
    <div className="fixed inset-0 z-50 flex items-end justify-center bg-black/40 backdrop-blur-sm" onClick={onClose}>
      <div
        className="w-full max-w-lg overflow-hidden"
        style={{ background: T.surface, borderRadius: "28px 28px 0 0" }}
        onClick={e => e.stopPropagation()}
      >
        {/* Handle */}
        <div className="flex justify-center pt-3 pb-0">
          <div className="h-1 w-10 rounded-full" style={{ background: T.border }} />
        </div>

        <div className="space-y-5 overflow-y-auto px-6 pb-10 pt-4" style={{ maxHeight: "88dvh" }}>
          {/* Title */}
          <div className="flex items-center justify-between">
            <p className="text-base font-bold" style={{ color: T.text }}>{init ? "Modifier le segment" : "Nouveau segment"}</p>
            <button onClick={onClose} className="flex h-8 w-8 items-center justify-center rounded-full" style={{ background: T.bg }}>
              <X className="h-4 w-4" style={{ color: T.textTer }} />
            </button>
          </div>

          {/* Icon + Nom */}
          <div className="flex gap-4 items-start">
            {/* Icône */}
            <div>
              <p className="mb-2 text-[10px] font-bold uppercase tracking-wide" style={{ color: T.textQ }}>Icône</p>
              <div className="grid grid-cols-5 gap-1.5">
                {ICON_PRESETS.map(ic => (
                  <button key={ic} onClick={() => setIcon(ic)}
                    className="h-9 w-9 rounded-xl text-lg flex items-center justify-center transition-all"
                    style={icon === ic ? { background: T.accent, boxShadow: `0 2px 8px ${T.accent}40` } : { background: T.bg }}
                  >
                    {ic}
                  </button>
                ))}
              </div>
            </div>
            {/* Nom + couleur */}
            <div className="flex-1">
              <p className="mb-2 text-[10px] font-bold uppercase tracking-wide" style={{ color: T.textQ }}>Nom</p>
              <input
                type="text"
                value={label}
                onChange={e => setLabel(e.target.value)}
                placeholder="Ex : Clientes VIP locales"
                className="w-full rounded-xl px-3.5 py-2.5 text-sm outline-none"
                style={{ background: T.bg, color: T.text }}
              />
              <div className="mt-3">
                <p className="mb-2 text-[10px] font-bold uppercase tracking-wide" style={{ color: T.textQ }}>Couleur</p>
                <div className="flex gap-2">
                  {COLOR_PRESETS.map((p, i) => (
                    <button key={i} onClick={() => setColorIdx(i)}
                      className="h-7 w-7 rounded-full transition-all"
                      style={{ background: p.color, outline: colorIdx === i ? `3px solid ${p.color}` : "none", outlineOffset: 2 }}
                    />
                  ))}
                </div>
              </div>
            </div>
          </div>

          {/* Conditions */}
          <div>
            <div className="mb-3 flex items-center justify-between">
              <p className="text-[10px] font-bold uppercase tracking-wide" style={{ color: T.textQ }}>Conditions</p>
              {conditions.length >= 2 && (
                <div className="flex gap-1 rounded-xl p-0.5" style={{ background: T.bg }}>
                  {(["and", "or"] as const).map(op => (
                    <button key={op} onClick={() => setOperator(op)}
                      className="rounded-lg px-3 py-1 text-[10px] font-bold uppercase transition-all"
                      style={operator === op
                        ? { background: T.surface, color: T.text, boxShadow: "0 1px 3px rgba(0,0,0,0.10)" }
                        : { color: T.textTer }
                      }
                    >
                      {op === "and" ? "Toutes" : "L'une d'elles"}
                    </button>
                  ))}
                </div>
              )}
            </div>

            {conditions.length === 0 && (
              <p className="mb-3 text-xs" style={{ color: T.textQ }}>Ajoutez au moins une condition.</p>
            )}

            <div className="space-y-2">
              {conditions.map((cond, i) => (
                <div key={i} className="flex items-center gap-2 rounded-xl px-3 py-2.5" style={{ background: T.bg }}>
                  <span className="flex-1 text-xs font-semibold" style={{ color: T.textSec }}>{CONDITION_META[cond.op].label}</span>
                  <input
                    type="number"
                    value={cond.value}
                    min={1}
                    onChange={e => updateCondition(i, { ...cond, value: Math.max(1, parseInt(e.target.value) || 1) })}
                    className="w-16 rounded-lg px-2 py-1 text-xs font-bold text-center outline-none"
                    style={{ background: T.surface, color: T.text, border: `1px solid ${T.border}` }}
                  />
                  <span className="text-[10px] w-10 shrink-0" style={{ color: T.textQ }}>{CONDITION_META[cond.op].unit}</span>
                  <button onClick={() => removeCondition(i)} className="flex h-6 w-6 items-center justify-center rounded-full transition-colors hover:bg-red-50">
                    <X className="h-3 w-3" style={{ color: "#FF3B30" }} />
                  </button>
                </div>
              ))}
            </div>

            {/* Ajouter condition */}
            <div className="mt-3 flex flex-wrap gap-1.5">
              {(Object.keys(CONDITION_META) as ConditionOp[]).map(op => (
                <button key={op} onClick={() => addCondition(op)}
                  className="flex items-center gap-1 rounded-full px-2.5 py-1 text-[10px] font-semibold transition-all hover:opacity-80"
                  style={{ background: T.accentLight, color: T.accent }}
                >
                  <Plus className="h-2.5 w-2.5" />{CONDITION_META[op].label}
                </button>
              ))}
            </div>
          </div>

          {/* Prévisualisation */}
          {conditions.length > 0 && (
            <div className="rounded-xl px-4 py-3" style={{ background: T.accentLight, border: `1px solid #C7CCFF` }}>
              <p className="text-[10px] font-bold uppercase tracking-wide mb-1.5" style={{ color: T.accent }}>Résumé</p>
              <p className="text-xs" style={{ color: T.accent }}>
                {conditions.map((c, i) => (
                  <span key={i}>
                    {i > 0 && <strong className="mx-1">{operator === "and" ? "ET" : "OU"}</strong>}
                    {conditionLabel(c)}
                  </span>
                ))}
              </p>
            </div>
          )}

          {/* Save */}
          <button onClick={handleSave} disabled={saving || !label.trim()}
            className="flex w-full items-center justify-center gap-2 rounded-2xl py-4 text-sm font-bold text-white disabled:opacity-40 transition-all active:scale-[0.98]"
            style={{ background: T.accent }}
          >
            {saving ? <Loader2 className="h-4 w-4 animate-spin" /> : <Check className="h-4 w-4" />}
            {saving ? "Enregistrement…" : "Enregistrer"}
          </button>

          {/* Supprimer */}
          {init && onDelete && (
            !confirmDelete ? (
              <button onClick={() => setConfirmDelete(true)}
                className="flex w-full items-center justify-center gap-2 rounded-2xl py-3 text-sm font-semibold transition-all active:scale-[0.98]"
                style={{ color: "#FF3B30" }}
              >
                <Trash2 className="h-4 w-4" /> Supprimer ce segment
              </button>
            ) : (
              <div className="flex gap-2">
                <button onClick={() => setConfirmDelete(false)}
                  className="flex-1 rounded-2xl py-3 text-sm font-semibold"
                  style={{ background: T.bg, color: T.textSec }}
                >Annuler</button>
                <button onClick={async () => { setDeleting(true); await onDelete?.(); }}
                  disabled={deleting}
                  className="flex-1 rounded-2xl py-3 text-sm font-bold disabled:opacity-50"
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

// ─── Segment Row ──────────────────────────────────────────────────────────────

function SegmentRow({
  id, icon, label, description, count,
  badgeColor, badgeBg,
  isViewing, onView, onEdit,
  campaignHref,
}: {
  id: string; icon: string; label: string; description: string;
  count: number; badgeColor: string; badgeBg: string;
  isViewing: boolean;
  onView: () => void;
  onEdit?: () => void;
  campaignHref: string;
}) {
  return (
    <div
      className="overflow-hidden rounded-2xl transition-all"
      style={{ background: T.surface, border: `1px solid ${isViewing ? badgeColor + "50" : T.border}` }}
    >
      <div className="flex items-center gap-4 px-5 py-4">
        {/* Icône */}
        <div
          className="flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl text-xl"
          style={{ background: badgeBg }}
        >
          {icon}
        </div>

        {/* Infos */}
        <div className="min-w-0 flex-1">
          <p className="text-sm font-semibold leading-tight" style={{ color: T.text }}>{label}</p>
          <p className="mt-0.5 text-[11px] leading-tight" style={{ color: T.textTer }}>{description}</p>
        </div>

        {/* Compteur */}
        <div className="text-right shrink-0">
          <p
            className="text-2xl font-black tabular-nums leading-none"
            style={{ color: count > 0 ? T.text : T.textQ }}
          >{count}</p>
          <p className="text-[10px]" style={{ color: T.textTer }}>clients</p>
        </div>

        {/* Actions */}
        <div className="flex items-center gap-1.5 shrink-0">
          {onEdit && (
            <button
              onClick={onEdit}
              className="flex h-8 w-8 items-center justify-center rounded-xl transition-colors hover:bg-[#F2F2F7]"
              title="Modifier"
            >
              <Pencil className="h-3.5 w-3.5" style={{ color: T.textTer }} />
            </button>
          )}
          <button
            onClick={onView}
            className="flex items-center gap-1.5 rounded-xl px-3 py-1.5 text-xs font-semibold transition-all hover:opacity-80"
            style={isViewing
              ? { background: badgeColor, color: "#fff" }
              : { background: badgeBg, color: badgeColor }
            }
          >
            <Users2 className="h-3 w-3" />
            {isViewing ? "Masquer" : "Voir"}
          </button>
          <Link
            href={campaignHref}
            className="flex items-center gap-1 rounded-xl px-3 py-1.5 text-xs font-semibold transition-all hover:opacity-80"
            style={{ background: T.accentLight, color: T.accent }}
          >
            <Megaphone className="h-3 w-3" />
            Écrire
          </Link>
        </div>
      </div>

      {/* Customer panel */}
      {isViewing && (
        <CustomerPanel segId={id} color={badgeColor} onClose={onView} />
      )}
    </div>
  );
}

// ─── Main ─────────────────────────────────────────────────────────────────────

interface Props {
  counts: Record<string, number>;
  total: number;
  initialCustomSegments: CustomSegmentDef[];
}

export function SegmentsClient({ counts, total, initialCustomSegments }: Props) {
  const [customSegs, setCustomSegs] = useState<CustomSegmentDef[]>(initialCustomSegments);
  const [viewing, setViewing] = useState<string | null>(null);
  const [editing, setEditing] = useState<CustomSegmentDef | null | "new">(null);

  const handleSave = async (seg: CustomSegmentDef) => {
    await fetch("/api/admin/segments", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ segment: seg }),
    });
    setCustomSegs(prev => {
      const idx = prev.findIndex(s => s.id === seg.id);
      return idx >= 0 ? prev.map(s => s.id === seg.id ? seg : s) : [...prev, seg];
    });
    setEditing(null);
  };

  const handleDelete = async (id: string) => {
    await fetch(`/api/admin/segments?id=${encodeURIComponent(id)}`, { method: "DELETE" });
    setCustomSegs(prev => prev.filter(s => s.id !== id));
    setEditing(null);
  };

  const toggleView = (id: string) => setViewing(prev => prev === id ? null : id);
  const groups: SegmentGroup[] = ["rfm", "fidelite", "engagement"];

  return (
    <>
      <div className="max-w-2xl space-y-8">
        {/* Header */}
        <div className="flex items-end justify-between">
          <div>
            <h1 className="text-2xl font-bold" style={{ color: T.text }}>Segments</h1>
            <p className="mt-1 text-sm" style={{ color: T.textTer }}>
              {total} client{total !== 1 ? "s" : ""} au total · groupes dynamiques
            </p>
          </div>
          <button
            onClick={() => setEditing("new")}
            className="flex items-center gap-2 rounded-2xl px-4 py-2.5 text-sm font-bold text-white transition-all active:scale-95 hover:opacity-90"
            style={{ background: T.accent }}
          >
            <Plus className="h-4 w-4" /> Nouveau
          </button>
        </div>

        {/* Built-in segments */}
        {groups.map(group => (
          <div key={group}>
            <div className="mb-3 flex items-center gap-2">
              <p className="text-[11px] font-bold uppercase tracking-widest" style={{ color: T.textTer }}>{GROUP_META[group].label}</p>
            </div>
            <div className="space-y-2">
              {SEGMENT_DEFS.filter(s => s.group === group).map(seg => (
                <SegmentRow
                  key={seg.id}
                  id={seg.id}
                  icon={seg.icon}
                  label={seg.label}
                  description={seg.description}
                  count={counts[seg.id] ?? 0}
                  badgeColor={seg.badgeColor}
                  badgeBg={seg.badgeBg}
                  isViewing={viewing === seg.id}
                  onView={() => toggleView(seg.id)}
                  campaignHref={`/admin/campagnes?segment=${seg.id}`}
                />
              ))}
            </div>
          </div>
        ))}

        {/* Custom segments */}
        {customSegs.length > 0 && (
          <div>
            <div className="mb-3">
              <p className="text-[11px] font-bold uppercase tracking-widest" style={{ color: T.textTer }}>Mes segments</p>
            </div>
            <div className="space-y-2">
              {customSegs.map(seg => (
                <SegmentRow
                  key={seg.id}
                  id={seg.id}
                  icon={seg.icon}
                  label={seg.label}
                  description={seg.conditions.map(c => conditionLabel(c)).join(seg.operator === "and" ? " · " : " OU ")}
                  count={0}
                  badgeColor={seg.badgeColor}
                  badgeBg={seg.badgeBg}
                  isViewing={viewing === seg.id}
                  onView={() => toggleView(seg.id)}
                  onEdit={() => setEditing(seg)}
                  campaignHref={`/admin/campagnes?segment=custom_segment:${seg.id}`}
                />
              ))}
            </div>
          </div>
        )}

        {customSegs.length === 0 && (
          <div className="rounded-2xl py-8 text-center" style={{ border: `1px dashed ${T.border}` }}>
            <p className="text-sm font-semibold" style={{ color: T.textSec }}>Aucun segment personnalisé</p>
            <p className="mt-1 text-xs" style={{ color: T.textTer }}>Créez des segments avec vos propres conditions</p>
            <button
              onClick={() => setEditing("new")}
              className="mt-4 rounded-xl px-4 py-2 text-xs font-semibold transition-all hover:opacity-80"
              style={{ background: T.accentLight, color: T.accent }}
            >
              + Créer un segment
            </button>
          </div>
        )}
      </div>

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
