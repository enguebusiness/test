"use client";

import { useState, useEffect } from "react";
import { Plus, CalendarClock, X, Trash2 } from "lucide-react";

interface CalendarEntry {
  id: string;
  planned_date: string;
  title: string;
  status: "planned" | "preparing" | "ready" | "sent";
  campaign_id: string | null;
  notes: string | null;
  alert_sent_at: string | null;
}

const STATUS_CONFIG: Record<string, { label: string; bg: string; color: string }> = {
  planned:   { label: "Prévu",           bg: "#F2F2F7", color: "#8E8E93" },
  preparing: { label: "En préparation",  bg: "#FFF3E0", color: "#FF9500" },
  ready:     { label: "Prêt à envoyer",  bg: "#E8F8EE", color: "#15803D" },
  sent:      { label: "Envoyé",          bg: "#EEF0FF", color: "#5865F2" },
};

export function CampaignCalendar() {
  const [entries, setEntries]         = useState<CalendarEntry[]>([]);
  const [loading, setLoading]         = useState(true);
  const [editEntry, setEditEntry]     = useState<Partial<CalendarEntry> | null>(null);
  const [saving, setSaving]           = useState(false);
  const [confirmDelete, setConfirmDelete] = useState(false);

  const load = () => {
    fetch("/api/admin/campaign-calendar")
      .then(r => r.ok ? r.json() : [])
      .then(data => { setEntries(Array.isArray(data) ? data : []); setLoading(false); })
      .catch(() => setLoading(false));
  };

  useEffect(() => { load(); }, []);

  const openAdd = () => {
    const d = new Date();
    d.setDate(d.getDate() + 21);
    setEditEntry({ planned_date: d.toISOString().slice(0, 10), title: "", status: "planned" });
    setConfirmDelete(false);
  };

  const openEdit = (e: CalendarEntry) => {
    setEditEntry({ ...e });
    setConfirmDelete(false);
  };

  const close = () => { setEditEntry(null); setConfirmDelete(false); };

  const handleSave = async () => {
    if (!editEntry?.planned_date || !editEntry?.title?.trim()) return;
    setSaving(true);
    try {
      if (editEntry.id) {
        await fetch(`/api/admin/campaign-calendar/${editEntry.id}`, {
          method: "PATCH",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            planned_date: editEntry.planned_date,
            title: editEntry.title,
            status: editEntry.status,
            notes: editEntry.notes ?? null,
          }),
        });
      } else {
        await fetch("/api/admin/campaign-calendar", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            planned_date: editEntry.planned_date,
            title: editEntry.title,
            notes: editEntry.notes ?? null,
          }),
        });
      }
      close();
      load();
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async () => {
    if (!editEntry?.id) return;
    setSaving(true);
    try {
      await fetch(`/api/admin/campaign-calendar/${editEntry.id}`, { method: "DELETE" });
      close();
      load();
    } finally {
      setSaving(false);
    }
  };

  const today = new Date().toISOString().slice(0, 10);

  // Group by month, ascending
  const byMonth = new Map<string, CalendarEntry[]>();
  for (const e of entries) {
    const d = new Date(e.planned_date + "T12:00:00");
    const key = d.toLocaleDateString("fr-FR", { month: "long", year: "numeric" });
    if (!byMonth.has(key)) byMonth.set(key, []);
    byMonth.get(key)!.push(e);
  }

  return (
    <div className="space-y-3">
      {/* Section header */}
      <div className="flex items-center justify-between">
        <p className="text-[11px] font-bold uppercase tracking-wider" style={{ color: "#8E8E93" }}>Planning</p>
        <button
          onClick={openAdd}
          className="flex h-7 w-7 items-center justify-center rounded-xl transition-colors hover:bg-[#EEF0FF]"
          style={{ color: "#5865F2" }}
          title="Ajouter une campagne planifiée"
        >
          <Plus className="h-4 w-4" />
        </button>
      </div>

      {/* Loading */}
      {loading && (
        <div className="flex h-20 items-center justify-center">
          <span className="h-5 w-5 animate-spin rounded-full border-2 border-t-transparent" style={{ borderColor: "#E5E5EA", borderTopColor: "#5865F2" }} />
        </div>
      )}

      {/* Empty state */}
      {!loading && entries.length === 0 && (
        <button
          onClick={openAdd}
          className="w-full rounded-2xl py-7 text-center transition-colors hover:bg-[#F8F9FA]"
          style={{ border: "1px dashed #E5E5EA" }}
        >
          <CalendarClock className="h-6 w-6 mx-auto mb-2" style={{ color: "#C7C7CC" }} />
          <p className="text-sm font-medium" style={{ color: "#8E8E93" }}>Aucune campagne planifiée</p>
          <p className="text-xs mt-0.5" style={{ color: "#AEAEB2" }}>Appuyez pour ajouter une date</p>
        </button>
      )}

      {/* Timeline */}
      {!loading && entries.length > 0 && (
        <div className="space-y-4">
          {Array.from(byMonth.entries()).map(([month, group]) => (
            <div key={month}>
              <p className="text-[11px] font-bold uppercase tracking-wider capitalize mb-2" style={{ color: "#AEAEB2" }}>{month}</p>
              <div className="rounded-2xl overflow-hidden" style={{ border: "1px solid #E5E5EA" }}>
                {group.map((e, idx) => {
                  const sc = STATUS_CONFIG[e.status] ?? STATUS_CONFIG.planned;
                  const d  = new Date(e.planned_date + "T12:00:00");
                  const day = d.toLocaleDateString("fr-FR", { day: "numeric", month: "short" });
                  const isPast = e.planned_date < today && e.status !== "sent";
                  return (
                    <button
                      key={e.id}
                      onClick={() => openEdit(e)}
                      className="w-full flex items-center gap-3 px-4 py-3 text-left transition-colors hover:bg-[#FAFAFA]"
                      style={{ borderTop: idx > 0 ? "1px solid #F2F2F7" : undefined, background: "transparent" }}
                    >
                      <div className="w-10 shrink-0 text-center">
                        <p className="text-[12px] font-bold tabular-nums" style={{ color: isPast ? "#C7C7CC" : "#1C1C1E" }}>{day}</p>
                      </div>
                      <div className="min-w-0 flex-1">
                        <p className="text-sm font-semibold truncate" style={{ color: isPast ? "#AEAEB2" : "#1C1C1E" }}>{e.title}</p>
                        {e.notes && (
                          <p className="text-xs truncate mt-0.5" style={{ color: "#AEAEB2" }}>{e.notes}</p>
                        )}
                      </div>
                      <span
                        className="shrink-0 rounded-full px-2.5 py-1 text-[10px] font-semibold"
                        style={{ background: sc.bg, color: sc.color }}
                      >
                        {sc.label}
                      </span>
                    </button>
                  );
                })}
              </div>
            </div>
          ))}
        </div>
      )}

      {/* Add / Edit modal */}
      {editEntry !== null && (
        <div
          className="fixed inset-0 z-50 flex items-end justify-center bg-black/40"
          onClick={close}
        >
          <div
            className="w-full max-w-lg rounded-t-[32px] overflow-hidden"
            style={{ background: "#FFFFFF" }}
            onClick={e => e.stopPropagation()}
          >
            <div className="flex justify-center pt-3 pb-1">
              <div className="h-1 w-10 rounded-full" style={{ background: "#E5E5EA" }} />
            </div>
            <div className="px-6 pt-2 pb-8 space-y-4">
              {/* Modal header */}
              <div className="flex items-center justify-between">
                <p className="font-bold text-base" style={{ color: "#1C1C1E" }}>
                  {editEntry.id ? "Modifier" : "Nouvelle campagne planifiée"}
                </p>
                <button
                  onClick={close}
                  className="flex h-8 w-8 items-center justify-center rounded-full hover:bg-[#F2F2F7]"
                  style={{ color: "#8E8E93" }}
                >
                  <X className="h-4 w-4" />
                </button>
              </div>

              {/* Form fields */}
              <div className="space-y-3">
                <input
                  type="text"
                  value={editEntry.title ?? ""}
                  onChange={e => setEditEntry(prev => ({ ...prev!, title: e.target.value }))}
                  placeholder="Titre ex. Nouvelle collection printemps"
                  className="w-full rounded-xl px-4 py-2.5 text-sm outline-none focus:ring-2 focus:ring-[#5865F2]/30"
                  style={{ background: "#F8F9FA", border: "1px solid #E5E5EA", color: "#1C1C1E" }}
                  autoFocus
                />
                <input
                  type="date"
                  value={editEntry.planned_date ?? ""}
                  onChange={e => setEditEntry(prev => ({ ...prev!, planned_date: e.target.value }))}
                  className="w-full rounded-xl px-4 py-2.5 text-sm outline-none focus:ring-2 focus:ring-[#5865F2]/30"
                  style={{ background: "#F8F9FA", border: "1px solid #E5E5EA", color: "#1C1C1E" }}
                />

                {/* Status selector — only when editing */}
                {editEntry.id && (
                  <div className="grid grid-cols-2 gap-2">
                    {(["planned", "preparing", "ready", "sent"] as const).map(s => {
                      const sc = STATUS_CONFIG[s];
                      const isSelected = editEntry.status === s;
                      return (
                        <button
                          key={s}
                          onClick={() => setEditEntry(prev => ({ ...prev!, status: s }))}
                          className="rounded-xl px-3 py-2 text-sm font-semibold text-left transition-all"
                          style={isSelected
                            ? { background: sc.bg, color: sc.color, border: `1px solid ${sc.color}50` }
                            : { background: "#F8F9FA", color: "#8E8E93", border: "1px solid #E5E5EA" }}
                        >
                          {sc.label}
                        </button>
                      );
                    })}
                  </div>
                )}

                <textarea
                  value={editEntry.notes ?? ""}
                  onChange={e => setEditEntry(prev => ({ ...prev!, notes: e.target.value || null }))}
                  placeholder="Notes (optionnel)"
                  rows={2}
                  className="w-full rounded-xl px-4 py-2.5 text-sm outline-none resize-none focus:ring-2 focus:ring-[#5865F2]/30"
                  style={{ background: "#F8F9FA", border: "1px solid #E5E5EA", color: "#1C1C1E" }}
                />
              </div>

              {/* Save */}
              <button
                onClick={handleSave}
                disabled={saving || !editEntry.planned_date || !editEntry.title?.trim()}
                className="w-full rounded-xl py-2.5 text-sm font-semibold transition-all disabled:opacity-40"
                style={{ background: "#5865F2", color: "#FFFFFF" }}
              >
                {saving ? "Enregistrement…" : "Enregistrer"}
              </button>

              {/* Delete */}
              {editEntry.id && !confirmDelete && (
                <button
                  onClick={() => setConfirmDelete(true)}
                  className="w-full flex items-center justify-center gap-1.5 rounded-xl py-2.5 text-sm font-semibold"
                  style={{ background: "#FFF1F0", color: "#FF3B30" }}
                >
                  <Trash2 className="h-3.5 w-3.5" /> Supprimer
                </button>
              )}
              {editEntry.id && confirmDelete && (
                <div className="flex gap-2">
                  <button
                    onClick={() => setConfirmDelete(false)}
                    className="flex-1 rounded-xl py-2.5 text-sm font-semibold"
                    style={{ background: "#F2F2F7", color: "#8E8E93" }}
                  >
                    Annuler
                  </button>
                  <button
                    onClick={handleDelete}
                    disabled={saving}
                    className="flex-1 rounded-xl py-2.5 text-sm font-bold disabled:opacity-50"
                    style={{ background: "#FF3B30", color: "#FFFFFF" }}
                  >
                    {saving ? "…" : "Confirmer"}
                  </button>
                </div>
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
