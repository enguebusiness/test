"use client";

import { useState, useEffect, useRef } from "react";
import { Plus, Pencil, Trash2, X, Check, ChevronDown, ChevronUp, Camera } from "lucide-react";
import { BREEDS, COAT_TYPES } from "@/lib/pet-data";

interface Pet {
  id: string;
  name: string;
  breed: string | null;
  coat_type: string | null;
  notes: string | null;
  birth_date: string | null;
  photo_url: string | null;
}

interface AppointmentHistory {
  id: string;
  starts_at: string;
  service: string | null;
  session_notes: string | null;
  session_photo_url: string | null;
  price_cents: number | null;
  status: string;
}

const SERVICES: Record<string, string> = {
  toilettage_complet: "Toilettage complet", bain_coupe: "Bain + Coupe",
  bain_seul: "Bain seul", coupe_seule: "Coupe seule",
  griffes: "Griffes", autre: "Autre",
};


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
  const [pets, setPets]         = useState<Pet[]>([]);
  const [loading, setLoading]   = useState(true);
  const [editing, setEditing]   = useState<Pet | "new" | null>(null);
  const [expandedPetId, setExpandedPetId] = useState<string | null>(null);
  const [petHistory, setPetHistory] = useState<Record<string, AppointmentHistory[]>>({});
  const [loadingHistory, setLoadingHistory] = useState<Record<string, boolean>>({});
  const [editingNotesId, setEditingNotesId] = useState<string | null>(null);
  const [editingNotesValue, setEditingNotesValue] = useState("");
  const [savingNotesId, setSavingNotesId] = useState<string | null>(null);

  const handleSaveNotes = async (petId: string) => {
    setSavingNotesId(petId);
    try {
      const res = await fetch(`/api/pets/${petId}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ notes: editingNotesValue.trim() || null }),
      });
      if (res.ok) {
        const updated = await res.json();
        setPets(prev => prev.map(p => p.id === petId ? { ...p, notes: updated.notes } : p));
        setEditingNotesId(null);
      }
    } finally {
      setSavingNotesId(null);
    }
  };

  const fetchPets = async () => {
    const res = await fetch(`/api/pets?customerId=${customerId}`);
    if (res.ok) setPets(await res.json());
    setLoading(false);
  };

  const togglePetHistory = async (petId: string) => {
    if (expandedPetId === petId) { setExpandedPetId(null); return; }
    setExpandedPetId(petId);
    if (!petHistory[petId]) {
      setLoadingHistory((prev) => ({ ...prev, [petId]: true }));
      const res = await fetch(`/api/appointments?petId=${petId}`);
      if (res.ok) { const data = await res.json(); setPetHistory((prev) => ({ ...prev, [petId]: data })); }
      setLoadingHistory((prev) => ({ ...prev, [petId]: false }));
    }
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
        {pets.map(pet => {
          const isExpanded = expandedPetId === pet.id;
          const history = petHistory[pet.id] ?? [];
          return (
            <div key={pet.id} className="rounded-2xl overflow-hidden" style={{ border: `1px solid ${T.border}` }}>
              <div className="flex items-center justify-between px-4 py-3" style={{ background: "#FFFFFF" }}>
                <button className="flex-1 min-w-0 text-left" onClick={() => togglePetHistory(pet.id)}>
                  <div className="flex items-center gap-2">
                    {pet.photo_url ? (
                      <img src={pet.photo_url} alt={pet.name}
                        className="h-8 w-8 rounded-full object-cover shrink-0"
                        style={{ border: "1.5px solid #E5E5EA" }} />
                    ) : (
                      <span className="text-base">🐾</span>
                    )}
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
                </button>
                <div className="flex items-center gap-1 ml-2 shrink-0">
                  <button onClick={() => togglePetHistory(pet.id)} className="rounded-lg p-1.5 hover:bg-[#F2F2F7] transition-colors">
                    {isExpanded
                      ? <ChevronUp className="h-3.5 w-3.5" style={{ color: T.accent }} />
                      : <ChevronDown className="h-3.5 w-3.5" style={{ color: T.textTer }} />}
                  </button>
                  <button onClick={() => setEditing(pet)} className="rounded-lg p-1.5 hover:bg-[#F2F2F7] transition-colors">
                    <Pencil className="h-3.5 w-3.5" style={{ color: T.textTer }} />
                  </button>
                </div>
              </div>

              {/* Notes inline */}
              {editingNotesId === pet.id ? (
                <div className="px-4 pb-3 flex items-start gap-2" style={{ borderTop: `1px solid ${T.border}` }}>
                  <textarea
                    autoFocus
                    value={editingNotesValue}
                    onChange={e => setEditingNotesValue(e.target.value)}
                    rows={2}
                    placeholder="Allergies, comportement, sensibilités…"
                    className="flex-1 rounded-xl px-3 py-2 text-xs resize-none focus:outline-none mt-3"
                    style={{ background: T.bg, color: T.text, border: "none" }}
                  />
                  <div className="flex flex-col gap-1 mt-3 shrink-0">
                    <button
                      onClick={() => handleSaveNotes(pet.id)}
                      disabled={savingNotesId === pet.id}
                      className="rounded-lg p-1.5 transition-colors"
                      style={{ background: T.accentL, color: T.accent }}
                    >
                      {savingNotesId === pet.id
                        ? <span className="h-3.5 w-3.5 animate-spin rounded-full border-2 border-t-transparent block" style={{ borderColor: T.accent, borderTopColor: "transparent" }} />
                        : <Check className="h-3.5 w-3.5" />}
                    </button>
                    <button onClick={() => setEditingNotesId(null)} className="rounded-lg p-1.5 hover:bg-[#F2F2F7] transition-colors">
                      <X className="h-3.5 w-3.5" style={{ color: T.textTer }} />
                    </button>
                  </div>
                </div>
              ) : (
                <button
                  onClick={() => { setEditingNotesId(pet.id); setEditingNotesValue(pet.notes ?? ""); }}
                  className="w-full text-left px-4 pb-3 flex items-center gap-1.5"
                >
                  {pet.notes
                    ? <p className="text-xs truncate flex-1" style={{ color: T.textTer }}>{pet.notes}</p>
                    : <p className="text-xs flex-1" style={{ color: T.textQ }}>+ Ajouter une note professionnelle</p>}
                  <Pencil className="h-3 w-3 shrink-0 opacity-40" style={{ color: T.textTer }} />
                </button>
              )}

              {/* Historique de soins */}
              {isExpanded && (
                <div style={{ borderTop: `1px solid ${T.border}`, background: T.bg }}>
                  {loadingHistory[pet.id] && (
                    <div className="flex items-center justify-center py-4">
                      <span className="h-5 w-5 animate-spin rounded-full border-2 border-t-transparent" style={{ borderColor: T.border, borderTopColor: T.accent }} />
                    </div>
                  )}
                  {!loadingHistory[pet.id] && history.length === 0 && (
                    <p className="px-4 py-3 text-xs" style={{ color: T.textQ }}>Aucune séance enregistrée.</p>
                  )}
                  {!loadingHistory[pet.id] && history.map((appt, i) => (
                    <div key={appt.id} className="px-4 py-3" style={i > 0 ? { borderTop: `1px solid ${T.border}` } : undefined}>
                      <div className="flex items-center justify-between mb-1">
                        <span className="text-xs font-semibold" style={{ color: T.text }}>
                          {new Date(appt.starts_at).toLocaleDateString("fr-FR", { day: "numeric", month: "short", year: "numeric" })}
                        </span>
                        <div className="flex items-center gap-2">
                          {appt.price_cents && (
                            <span className="text-[10px] font-bold" style={{ color: "#34C759" }}>
                              {(appt.price_cents / 100).toLocaleString("fr-FR", { style: "currency", currency: "EUR" })}
                            </span>
                          )}
                          {appt.service && (
                            <span className="text-[10px] rounded-full px-2 py-0.5" style={{ background: T.accentL, color: T.accent }}>
                              {SERVICES[appt.service] ?? appt.service}
                            </span>
                          )}
                        </div>
                      </div>
                      {appt.session_notes && (
                        <p className="text-xs mt-0.5" style={{ color: T.textSec }}>{appt.session_notes}</p>
                      )}
                      {appt.session_photo_url && (
                        <img src={appt.session_photo_url} alt="Photo séance"
                          className="mt-2 rounded-xl object-cover w-full" style={{ maxHeight: 120 }} />
                      )}
                    </div>
                  ))}
                </div>
              )}
            </div>
          );
        })}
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
  const [photo_url,  setPhotoUrl]   = useState<string | null>(pet?.photo_url ?? null);
  const [uploading,  setUploading]  = useState(false);
  const [saving,     setSaving]     = useState(false);
  const [error,      setError]      = useState<string | null>(null);
  const photoInputRef = useRef<HTMLInputElement>(null);

  const handlePhotoChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setUploading(true);
    try {
      const fd = new FormData();
      fd.append("file", file);
      const res = await fetch("/api/admin/upload", { method: "POST", body: fd });
      if (res.ok) {
        const { url } = await res.json();
        setPhotoUrl(url);
      }
    } finally {
      setUploading(false);
    }
  };

  const breedSuggestions = BREEDS.includes(breed)
    ? []
    : breed.trim()
      ? BREEDS.filter(b => b.toLowerCase().includes(breed.toLowerCase())).slice(0, 10)
      : BREEDS.slice(0, 10);

  const handleSave = async () => {
    if (!name.trim()) { setError("Nom requis"); return; }
    if (!pet && !breed.trim()) { setError("Race requise"); return; }
    if (!pet && !coat_type) { setError("Type de poil requis"); return; }
    setSaving(true);
    setError(null);
    try {
      const url    = pet ? `/api/pets/${pet.id}` : "/api/pets";
      const method = pet ? "PATCH" : "POST";
      const res = await fetch(url, {
        method,
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ customerId, name, breed: breed || null, coat_type: coat_type || null, notes: notes || null, birth_date: birth_date || null, photo_url: photo_url || null }),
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
          {/* Photo */}
          <div className="flex items-center gap-4">
            <button type="button" onClick={() => photoInputRef.current?.click()}
              className="relative shrink-0 group"
              disabled={uploading}>
              {photo_url ? (
                <img src={photo_url} alt="Photo"
                  className="h-16 w-16 rounded-2xl object-cover"
                  style={{ border: "1.5px solid #E5E5EA" }} />
              ) : (
                <div className="h-16 w-16 rounded-2xl flex items-center justify-center text-2xl"
                  style={{ background: "#F2F2F7" }}>
                  🐾
                </div>
              )}
              <div className="absolute inset-0 rounded-2xl flex items-center justify-center opacity-0 group-hover:opacity-100 transition-opacity"
                style={{ background: "rgba(0,0,0,0.35)" }}>
                {uploading
                  ? <div className="h-4 w-4 rounded-full border-2 border-white border-t-transparent animate-spin" />
                  : <Camera className="h-4 w-4 text-white" />}
              </div>
            </button>
            <div>
              <p className="text-xs font-semibold" style={{ color: T.textSec }}>Photo de l'animal</p>
              <p className="text-[10px] mt-0.5" style={{ color: T.textQ }}>JPEG, PNG, WebP — max 10 Mo</p>
            </div>
            <input ref={photoInputRef} type="file" accept="image/*" className="hidden" onChange={handlePhotoChange} />
          </div>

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
            <label className="block text-xs font-semibold mb-1" style={{ color: T.textTer }}>
              Race{!pet && <span style={{ color: "#FF3B30" }}> *</span>}
            </label>
            <input
              value={breed}
              onChange={e => setBreed(e.target.value)}
              placeholder="Labrador, Golden…"
              className="w-full rounded-xl px-3 py-2.5 text-sm focus:outline-none"
              style={{ background: T.bg, color: T.text, border: breed ? `1.5px solid ${T.accent}` : "none" }}
            />
            {breedSuggestions.length > 0 && (
              <div className="mt-1.5 flex flex-wrap gap-1.5">
                {breedSuggestions.map(b => (
                  <button key={b} type="button" onClick={() => setBreed(b)}
                    className="rounded-full px-3 py-1 text-xs font-medium transition-all"
                    style={{ background: T.bg, color: T.textSec }}>
                    {b}
                  </button>
                ))}
              </div>
            )}
          </div>

          <div>
            <label className="block text-xs font-semibold mb-1.5" style={{ color: T.textTer }}>
              Type de poil{!pet && <span style={{ color: "#FF3B30" }}> *</span>}
            </label>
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
