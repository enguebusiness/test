"use client";

import { useState, useEffect } from "react";
import { Plus, Pencil, Trash2, X, Check } from "lucide-react";

interface Pet {
  id: string;
  name: string;
  breed: string | null;
  coat_type: string | null;
  notes: string | null;
  birth_date: string | null;
}

const COAT_TYPES = [
  { value: "court",      label: "Court" },
  { value: "long",       label: "Long" },
  { value: "frisé",      label: "Frisé" },
  { value: "fil_de_fer", label: "Fil de fer" },
  { value: "autre",      label: "Autre" },
];

const T = {
  text:     "#1C1C1E",
  textSec:  "#48484A",
  textTer:  "#8E8E93",
  textQ:    "#AEAEB2",
  accent:   "#5865F2",
  accentL:  "#EEF0FF",
  border:   "#E5E5EA",
  bg:       "#F2F2F7",
};

export function PetsSection({ customerId }: { customerId: string }) {
  const [pets, setPets]       = useState<Pet[]>([]);
  const [loading, setLoading] = useState(true);
  const [editing, setEditing] = useState<Pet | "new" | null>(null);

  const fetchPets = async () => {
    const res = await fetch(`/api/pets?customerId=${customerId}`);
    if (res.ok) setPets(await res.json());
    setLoading(false);
  };

  useEffect(() => { fetchPets(); }, [customerId]);

  const handleSaved = (pet: Pet) => {
    setPets(prev => {
      const idx = prev.findIndex(p => p.id === pet.id);
      if (idx >= 0) { const next = [...prev]; next[idx] = pet; return next; }
      return [...prev, pet];
    });
    setEditing(null);
  };

  const handleDeleted = (id: string) => {
    setPets(prev => prev.filter(p => p.id !== id));
    setEditing(null);
  };

  if (loading) return null;

  return (
    <div>
      <div className="flex items-center justify-between mb-3">
        <p className="text-[10px] font-semibold uppercase tracking-widest" style={{ color: T.textQ }}>
          Animaux
        </p>
        <button
          onClick={() => setEditing("new")}
          className="flex items-center gap-1 rounded-lg px-2 py-1 text-xs font-semibold transition-colors"
          style={{ background: T.accentL, color: T.accent }}
        >
          <Plus className="h-3 w-3" />
          Ajouter
        </button>
      </div>

      {pets.length === 0 && editing !== "new" && (
        <p className="text-sm" style={{ color: T.textTer }}>
          Aucun animal enregistré.
        </p>
      )}

      <div className="space-y-2">
        {pets.map(pet => (
          <div
            key={pet.id}
            className="flex items-center justify-between rounded-2xl px-4 py-3"
            style={{ background: "#FFFFFF", border: `1px solid ${T.border}` }}
          >
            <div className="min-w-0">
              <div className="flex items-center gap-2">
                <span className="text-base">🐾</span>
                <span className="text-sm font-bold" style={{ color: T.text }}>{pet.name}</span>
                {pet.breed && (
                  <span className="text-xs rounded-full px-2 py-0.5" style={{ background: T.bg, color: T.textSec }}>
                    {pet.breed}
                  </span>
                )}
                {pet.coat_type && (
                  <span className="text-xs rounded-full px-2 py-0.5" style={{ background: T.accentL, color: T.accent }}>
                    {COAT_TYPES.find(c => c.value === pet.coat_type)?.label ?? pet.coat_type}
                  </span>
                )}
              </div>
              {pet.notes && (
                <p className="mt-0.5 text-xs truncate" style={{ color: T.textTer }}>{pet.notes}</p>
              )}
            </div>
            <button
              onClick={() => setEditing(pet)}
              className="rounded-lg p-1.5 hover:bg-[#F2F2F7] transition-colors ml-2"
            >
              <Pencil className="h-3.5 w-3.5" style={{ color: T.textTer }} />
            </button>
          </div>
        ))}
      </div>

      {editing !== null && (
        <PetModal
          pet={editing === "new" ? null : editing}
          customerId={customerId}
          onClose={() => setEditing(null)}
          onSaved={handleSaved}
          onDeleted={handleDeleted}
        />
      )}
    </div>
  );
}

// ─── Pet Modal ────────────────────────────────────────────────────────────────

function PetModal({
  pet,
  customerId,
  onClose,
  onSaved,
  onDeleted,
}: {
  pet: Pet | null;
  customerId: string;
  onClose: () => void;
  onSaved: (pet: Pet) => void;
  onDeleted: (id: string) => void;
}) {
  const [name,       setName]       = useState(pet?.name ?? "");
  const [breed,      setBreed]      = useState(pet?.breed ?? "");
  const [coat_type,  setCoatType]   = useState(pet?.coat_type ?? "");
  const [notes,      setNotes]      = useState(pet?.notes ?? "");
  const [birth_date, setBirthDate]  = useState(pet?.birth_date?.slice(0, 10) ?? "");
  const [saving,     setSaving]     = useState(false);
  const [error,      setError]      = useState<string | null>(null);

  const handleSave = async () => {
    if (!name.trim()) { setError("Nom requis"); return; }
    setSaving(true);
    setError(null);
    try {
      const url    = pet ? `/api/pets/${pet.id}` : "/api/pets";
      const method = pet ? "PATCH" : "POST";
      const res = await fetch(url, {
        method,
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ customerId, name, breed: breed || null, coat_type: coat_type || null, notes: notes || null, birth_date: birth_date || null }),
      });
      if (!res.ok) { setError((await res.json()).error ?? "Erreur"); return; }
      onSaved(await res.json());
    } catch {
      setError("Erreur réseau");
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async () => {
    if (!pet) return;
    await fetch(`/api/pets/${pet.id}`, { method: "DELETE" });
    onDeleted(pet.id);
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-end justify-center sm:items-center"
      style={{ background: "rgba(0,0,0,0.4)" }}
      onClick={(e) => { if (e.target === e.currentTarget) onClose(); }}
    >
      <div
        className="w-full max-w-sm rounded-t-3xl sm:rounded-3xl overflow-hidden"
        style={{ background: "#FFFFFF" }}
      >
        <div className="flex items-center justify-between px-5 pt-5 pb-4">
          <h2 className="text-base font-black" style={{ color: T.text }}>
            {pet ? "Modifier l'animal" : "Ajouter un animal"}
          </h2>
          <button onClick={onClose} className="rounded-full p-1.5 hover:bg-[#F2F2F7]">
            <X className="h-4 w-4" style={{ color: T.textTer }} />
          </button>
        </div>

        <div className="px-5 pb-5 space-y-3">
          <div>
            <label className="block text-xs font-semibold mb-1" style={{ color: T.textTer }}>Nom *</label>
            <input
              value={name}
              onChange={e => setName(e.target.value)}
              placeholder="Ex: Luna"
              className="w-full rounded-xl px-3 py-2.5 text-sm focus:outline-none"
              style={{ background: T.bg, color: T.text, border: "none" }}
            />
          </div>

          <div>
            <label className="block text-xs font-semibold mb-1" style={{ color: T.textTer }}>Race</label>
            <input
              value={breed}
              onChange={e => setBreed(e.target.value)}
              placeholder="Ex: Golden Retriever"
              className="w-full rounded-xl px-3 py-2.5 text-sm focus:outline-none"
              style={{ background: T.bg, color: T.text, border: "none" }}
            />
          </div>

          <div>
            <label className="block text-xs font-semibold mb-1.5" style={{ color: T.textTer }}>Type de poil</label>
            <div className="flex gap-1.5 flex-wrap">
              {COAT_TYPES.map(c => (
                <button
                  key={c.value}
                  onClick={() => setCoatType(coat_type === c.value ? "" : c.value)}
                  className="rounded-full px-3 py-1 text-xs font-medium transition-all"
                  style={coat_type === c.value
                    ? { background: T.accent, color: "#FFFFFF" }
                    : { background: T.bg, color: T.textSec }}
                >
                  {c.label}
                </button>
              ))}
            </div>
          </div>

          <div>
            <label className="block text-xs font-semibold mb-1" style={{ color: T.textTer }}>Date de naissance</label>
            <input
              type="date"
              value={birth_date}
              onChange={e => setBirthDate(e.target.value)}
              className="w-full rounded-xl px-3 py-2.5 text-sm focus:outline-none"
              style={{ background: T.bg, color: T.text, border: "none" }}
            />
          </div>

          <div>
            <label className="block text-xs font-semibold mb-1" style={{ color: T.textTer }}>Notes (allergies, comportement…)</label>
            <textarea
              value={notes}
              onChange={e => setNotes(e.target.value)}
              rows={2}
              className="w-full rounded-xl px-3 py-2.5 text-sm resize-none focus:outline-none"
              style={{ background: T.bg, color: T.text, border: "none" }}
            />
          </div>

          {error && <p className="text-sm" style={{ color: "#FF3B30" }}>{error}</p>}

          <div className="flex gap-2 pt-1">
            {pet && (
              <button
                onClick={handleDelete}
                className="rounded-xl p-2.5"
                style={{ background: "#FFF5F5", color: "#FF3B30" }}
              >
                <Trash2 className="h-4 w-4" />
              </button>
            )}
            <button
              onClick={onClose}
              className="flex-1 rounded-xl py-2.5 text-sm font-semibold"
              style={{ background: T.bg, color: T.textSec }}
            >
              Annuler
            </button>
            <button
              onClick={handleSave}
              disabled={saving}
              className="flex-1 rounded-xl py-2.5 text-sm font-semibold text-white flex items-center justify-center gap-1.5"
              style={{ background: saving ? T.textQ : T.accent }}
            >
              {saving
                ? <div className="h-4 w-4 rounded-full border-2 border-white border-t-transparent animate-spin" />
                : <><Check className="h-4 w-4" />{pet ? "Enregistrer" : "Ajouter"}</>
              }
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
