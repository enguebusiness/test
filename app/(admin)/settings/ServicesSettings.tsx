"use client";

import { useState } from "react";
import { Pencil, Trash2, Check, X, ChevronUp, ChevronDown, Plus, Clock } from "lucide-react";

const T = {
  text:        "#1C1C1E",
  textTer:     "#8E8E93",
  accent:      "#5865F2",
  accentLight: "#EEF0FF",
  border:      "#E5E5EA",
  bg:          "#FFFFFF",
  bgOff:       "#F2F2F7",
};

interface Service {
  id:          string | null;
  name:        string;
  duration_min: number;
  active:      number;
  sort_order:  number;
}

function formatDuration(min: number): string {
  if (min < 60) return `${min} min`;
  const h = Math.floor(min / 60);
  const m = min % 60;
  return m === 0 ? `${h} h` : `${h} h ${m}`;
}

const DURATION_OPTIONS = [15, 30, 45, 60, 75, 90, 105, 120];

export function ServicesSettings({
  initialServices,
  isDefault,
}: {
  initialServices: Service[];
  isDefault: boolean;
}) {
  const [services, setServices]         = useState<Service[]>(initialServices);
  const [editingId, setEditingId]       = useState<string | null>(null);
  const [editName, setEditName]         = useState("");
  const [editDuration, setEditDuration] = useState(60);
  const [showAddForm, setShowAddForm]   = useState(false);
  const [newName, setNewName]           = useState("");
  const [newDuration, setNewDuration]   = useState(60);
  const [saving, setSaving]             = useState(false);
  const [error, setError]               = useState<string | null>(null);

  // ── helpers ──────────────────────────────────────────────────────────────────

  async function apiFetch(method: string, body: object) {
    const res = await fetch("/api/admin/grooming-services", {
      method,
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(body),
    });
    if (!res.ok) {
      const data = await res.json().catch(() => ({}));
      throw new Error(data.error ?? "Erreur réseau");
    }
    return res.json();
  }

  // ── add ───────────────────────────────────────────────────────────────────────

  async function handleAdd() {
    if (!newName.trim()) return;
    setSaving(true);
    setError(null);
    try {
      const created = await apiFetch("POST", {
        name: newName.trim(),
        duration_min: newDuration,
        sort_order: services.length,
      });
      setServices(prev => [...prev, created]);
      setNewName("");
      setNewDuration(60);
      setShowAddForm(false);
    } catch (e: any) {
      setError(e.message);
    } finally {
      setSaving(false);
    }
  }

  // ── edit ──────────────────────────────────────────────────────────────────────

  function startEdit(s: Service) {
    setEditingId(s.id);
    setEditName(s.name);
    setEditDuration(s.duration_min);
  }

  async function saveEdit(s: Service) {
    if (!editName.trim()) return;
    setSaving(true);
    setError(null);
    try {
      await apiFetch("PATCH", { id: s.id, name: editName.trim(), duration_min: editDuration });
      setServices(prev =>
        prev.map(x => x.id === s.id ? { ...x, name: editName.trim(), duration_min: editDuration } : x)
      );
      setEditingId(null);
    } catch (e: any) {
      setError(e.message);
    } finally {
      setSaving(false);
    }
  }

  // ── toggle active ─────────────────────────────────────────────────────────────

  async function toggleActive(s: Service) {
    if (!s.id) return;
    const newActive = s.active === 1 ? 0 : 1;
    setSaving(true);
    setError(null);
    try {
      await apiFetch("PATCH", { id: s.id, active: newActive });
      setServices(prev => prev.map(x => x.id === s.id ? { ...x, active: newActive } : x));
    } catch (e: any) {
      setError(e.message);
    } finally {
      setSaving(false);
    }
  }

  // ── delete ────────────────────────────────────────────────────────────────────

  async function handleDelete(s: Service) {
    if (!s.id) return;
    if (!confirm(`Supprimer « ${s.name} » ?`)) return;
    setSaving(true);
    setError(null);
    try {
      await apiFetch("DELETE", { id: s.id });
      setServices(prev => prev.filter(x => x.id !== s.id));
    } catch (e: any) {
      setError(e.message);
    } finally {
      setSaving(false);
    }
  }

  // ── reorder ───────────────────────────────────────────────────────────────────

  async function move(index: number, dir: -1 | 1) {
    const next = index + dir;
    if (next < 0 || next >= services.length) return;
    const updated = [...services];
    [updated[index], updated[next]] = [updated[next], updated[index]];
    const reordered = updated.map((s, i) => ({ ...s, sort_order: i }));
    setServices(reordered);
    // persist new order for items that have an id
    const a = reordered[index];
    const b = reordered[next];
    try {
      if (a.id) await apiFetch("PATCH", { id: a.id, sort_order: a.sort_order });
      if (b.id) await apiFetch("PATCH", { id: b.id, sort_order: b.sort_order });
    } catch (e: any) {
      setError(e.message);
    }
  }

  // ── render ────────────────────────────────────────────────────────────────────

  return (
    <div className="space-y-4">
      {isDefault && (
        <div
          className="rounded-2xl px-4 py-3 text-xs"
          style={{ background: T.accentLight, color: T.accent }}
        >
          Prestations par défaut — ajoutez ou modifiez pour personnaliser votre liste.
        </div>
      )}

      {error && (
        <div
          className="rounded-2xl px-4 py-3 text-xs"
          style={{ background: "#FFF5F5", color: "#DC2626" }}
        >
          {error}
        </div>
      )}

      <div className="bento-card divide-y overflow-hidden" style={{ borderColor: T.border }}>
        {services.length === 0 && (
          <p className="px-4 py-6 text-center text-sm" style={{ color: T.textTer }}>
            Aucune prestation configurée.
          </p>
        )}

        {services.map((s, i) => (
          <div
            key={s.id ?? `default-${i}`}
            className="flex items-center gap-3 px-4 py-3"
            style={{ opacity: s.active === 0 ? 0.5 : 1 }}
          >
            {/* up/down arrows */}
            <div className="flex flex-col gap-0.5 shrink-0">
              <button
                onClick={() => move(i, -1)}
                disabled={i === 0 || saving}
                className="flex h-5 w-5 items-center justify-center rounded-md transition-colors hover:bg-[#F2F2F7] disabled:opacity-30"
              >
                <ChevronUp className="h-3.5 w-3.5" style={{ color: T.textTer }} />
              </button>
              <button
                onClick={() => move(i, 1)}
                disabled={i === services.length - 1 || saving}
                className="flex h-5 w-5 items-center justify-center rounded-md transition-colors hover:bg-[#F2F2F7] disabled:opacity-30"
              >
                <ChevronDown className="h-3.5 w-3.5" style={{ color: T.textTer }} />
              </button>
            </div>

            {/* name / inline edit */}
            {editingId === s.id ? (
              <div className="flex flex-1 items-center gap-2 min-w-0">
                <input
                  autoFocus
                  value={editName}
                  onChange={e => setEditName(e.target.value)}
                  onKeyDown={e => { if (e.key === "Enter") saveEdit(s); if (e.key === "Escape") setEditingId(null); }}
                  className="flex-1 min-w-0 rounded-xl border px-3 py-1.5 text-sm outline-none focus:ring-2 focus:ring-[#5865F2]/30"
                  style={{ borderColor: T.accent, color: T.text }}
                />
                <select
                  value={editDuration}
                  onChange={e => setEditDuration(Number(e.target.value))}
                  className="rounded-xl border px-2 py-1.5 text-sm outline-none"
                  style={{ borderColor: T.border, color: T.text }}
                >
                  {DURATION_OPTIONS.map(d => (
                    <option key={d} value={d}>{formatDuration(d)}</option>
                  ))}
                </select>
                <button
                  onClick={() => saveEdit(s)}
                  disabled={saving}
                  className="flex h-7 w-7 items-center justify-center rounded-xl"
                  style={{ background: T.accentLight, color: T.accent }}
                >
                  <Check className="h-3.5 w-3.5" />
                </button>
                <button
                  onClick={() => setEditingId(null)}
                  className="flex h-7 w-7 items-center justify-center rounded-xl hover:bg-[#F2F2F7]"
                  style={{ color: T.textTer }}
                >
                  <X className="h-3.5 w-3.5" />
                </button>
              </div>
            ) : (
              <div className="flex flex-1 items-center gap-2 min-w-0">
                <div className="flex-1 min-w-0">
                  <p className="truncate text-sm font-medium" style={{ color: T.text }}>{s.name}</p>
                  <p className="flex items-center gap-1 text-xs mt-0.5" style={{ color: T.textTer }}>
                    <Clock className="h-3 w-3" />
                    {formatDuration(s.duration_min)}
                  </p>
                </div>

                {/* toggle active */}
                {s.id && (
                  <button
                    onClick={() => toggleActive(s)}
                    disabled={saving}
                    className="shrink-0 flex h-6 w-10 items-center rounded-full transition-colors"
                    style={{
                      background: s.active === 1 ? T.accent : "#D1D1D6",
                      justifyContent: s.active === 1 ? "flex-end" : "flex-start",
                      padding: "2px",
                    }}
                    aria-label={s.active === 1 ? "Désactiver" : "Activer"}
                  >
                    <span className="h-5 w-5 rounded-full bg-white shadow-sm block" />
                  </button>
                )}

                {/* edit */}
                {s.id && (
                  <button
                    onClick={() => startEdit(s)}
                    className="flex h-7 w-7 items-center justify-center rounded-xl transition-colors hover:bg-[#F2F2F7]"
                    style={{ color: T.textTer }}
                  >
                    <Pencil className="h-3.5 w-3.5" />
                  </button>
                )}

                {/* delete */}
                {s.id && (
                  <button
                    onClick={() => handleDelete(s)}
                    disabled={saving}
                    className="flex h-7 w-7 items-center justify-center rounded-xl transition-colors hover:bg-[#FFF5F5]"
                    style={{ color: "#FF3B30" }}
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                  </button>
                )}
              </div>
            )}
          </div>
        ))}
      </div>

      {/* add form */}
      {showAddForm ? (
        <div
          className="bento-card space-y-3 p-4"
          style={{ border: `1px solid ${T.border}` }}
        >
          <p className="text-sm font-semibold" style={{ color: T.text }}>Nouvelle prestation</p>
          <input
            autoFocus
            placeholder="Nom de la prestation"
            value={newName}
            onChange={e => setNewName(e.target.value)}
            onKeyDown={e => { if (e.key === "Enter") handleAdd(); if (e.key === "Escape") setShowAddForm(false); }}
            className="w-full rounded-xl border px-3 py-2 text-sm outline-none focus:ring-2 focus:ring-[#5865F2]/30"
            style={{ borderColor: T.border, color: T.text }}
          />
          <div className="flex items-center gap-2">
            <Clock className="h-4 w-4 shrink-0" style={{ color: T.textTer }} />
            <select
              value={newDuration}
              onChange={e => setNewDuration(Number(e.target.value))}
              className="flex-1 rounded-xl border px-3 py-2 text-sm outline-none"
              style={{ borderColor: T.border, color: T.text }}
            >
              {DURATION_OPTIONS.map(d => (
                <option key={d} value={d}>{formatDuration(d)}</option>
              ))}
            </select>
          </div>
          <div className="flex gap-2">
            <button
              onClick={handleAdd}
              disabled={saving || !newName.trim()}
              className="flex-1 rounded-2xl py-2.5 text-sm font-semibold transition-opacity disabled:opacity-50"
              style={{ background: T.accent, color: "#FFFFFF" }}
            >
              {saving ? "Ajout…" : "Ajouter"}
            </button>
            <button
              onClick={() => { setShowAddForm(false); setNewName(""); setNewDuration(60); }}
              className="rounded-2xl px-4 py-2.5 text-sm font-semibold"
              style={{ background: T.bgOff, color: T.textTer }}
            >
              Annuler
            </button>
          </div>
        </div>
      ) : (
        <button
          onClick={() => setShowAddForm(true)}
          className="flex w-full items-center justify-center gap-2 rounded-2xl py-3 text-sm font-semibold transition-colors hover:opacity-80"
          style={{ background: T.accentLight, color: T.accent }}
        >
          <Plus className="h-4 w-4" />
          Ajouter une prestation
        </button>
      )}
    </div>
  );
}
