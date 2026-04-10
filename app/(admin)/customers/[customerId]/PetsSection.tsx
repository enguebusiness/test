"use client";

import { useState, useEffect, useRef } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { Plus, Pencil, Trash2, X, Check, ChevronDown, ChevronUp, Camera, FolderOpen, CalendarPlus, AlertTriangle, ZoomIn, PawPrint } from "lucide-react";
import { BREEDS, COAT_TYPES } from "@/lib/pet-data";
import { listContainer, listItem } from "@/lib/motion";

interface Pet {
  id: string;
  name: string;
  breed: string | null;
  coat_type: string | null;
  notes: string | null;
  birth_date: string | null;
  photo_url: string | null;
  // Enriched by API
  last_session_at: string | null;
  last_session_notes: string | null;
  last_session_service: string | null;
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

const ALERT_KEYWORDS = ["allergie", "allergique", "sensible", "sensibilité", "nerveux", "nerveuse", "agressif", "agressive", "attention", "prudence", "morsure", "ne pas", "interdit"];

function hasAlert(notes: string | null): boolean {
  if (!notes) return false;
  const lower = notes.toLowerCase();
  return ALERT_KEYWORDS.some(kw => lower.includes(kw));
}

function petAge(birth_date: string | null): string | null {
  if (!birth_date) return null;
  const birth = new Date(birth_date);
  const now = new Date();
  const months = (now.getFullYear() - birth.getFullYear()) * 12 + (now.getMonth() - birth.getMonth());
  if (months < 0) return null;
  if (months < 12) return `${months} mois`;
  const years = Math.floor(months / 12);
  return `${years} an${years > 1 ? "s" : ""}`;
}

function daysSince(iso: string | null): number | null {
  if (!iso) return null;
  return Math.floor((Date.now() - new Date(iso).getTime()) / (24 * 60 * 60 * 1000));
}

function computeFrequency(history: AppointmentHistory[]): number | null {
  const sorted = [...history].sort((a, b) => new Date(a.starts_at).getTime() - new Date(b.starts_at).getTime());
  if (sorted.length < 2) return null;
  const deltas: number[] = [];
  for (let i = 1; i < sorted.length; i++) {
    deltas.push((new Date(sorted[i].starts_at).getTime() - new Date(sorted[i - 1].starts_at).getTime()) / (24 * 60 * 60 * 1000));
  }
  return Math.round(deltas.reduce((a, b) => a + b, 0) / deltas.length);
}

const T = {
  text:    "#1C1C1E", textSec: "#48484A", textTer: "#8E8E93", textQ: "#AEAEB2",
  accent:  "#5865F2", accentL: "#EEF0FF", border:  "#E5E5EA", bg:    "#F2F2F7",
};

// ─── Photo Lightbox ───────────────────────────────────────────────────────────

function PhotoLightbox({ src, alt, onClose }: { src: string; alt: string; onClose: () => void }) {
  useEffect(() => {
    const handler = (e: KeyboardEvent) => { if (e.key === "Escape") onClose(); };
    document.addEventListener("keydown", handler);
    return () => document.removeEventListener("keydown", handler);
  }, [onClose]);

  return (
    <motion.div
      className="fixed inset-0 z-[100] flex items-center justify-center p-4"
      style={{ background: "rgba(0,0,0,0.85)" }}
      initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}
      transition={{ duration: 0.2 }}
      onClick={onClose}
    >
      <button
        className="absolute top-4 right-4 rounded-full p-2"
        style={{ background: "rgba(255,255,255,0.15)" }}
        onClick={onClose}
        aria-label="Fermer"
      >
        <X className="h-5 w-5 text-white" />
      </button>
      <motion.img
        src={src}
        alt={alt}
        className="max-w-full max-h-[85dvh] rounded-2xl object-contain"
        initial={{ scale: 0.92, opacity: 0 }} animate={{ scale: 1, opacity: 1 }}
        transition={{ type: "spring", damping: 28, stiffness: 320 }}
        onClick={e => e.stopPropagation()}
      />
    </motion.div>
  );
}

// ─── Main component ───────────────────────────────────────────────────────────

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
  const [lightboxSrc, setLightboxSrc] = useState<{ src: string; alt: string } | null>(null);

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
      setLoadingHistory(prev => ({ ...prev, [petId]: true }));
      const res = await fetch(`/api/appointments?petId=${petId}`);
      if (res.ok) { const data = await res.json(); setPetHistory(prev => ({ ...prev, [petId]: data })); }
      setLoadingHistory(prev => ({ ...prev, [petId]: false }));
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
      <AnimatePresence>
        {lightboxSrc && (
          <PhotoLightbox key="lightbox" src={lightboxSrc.src} alt={lightboxSrc.alt} onClose={() => setLightboxSrc(null)} />
        )}
      </AnimatePresence>

      <div className="flex items-center justify-between mb-3">
        <p className="text-[10px] font-semibold uppercase tracking-widest" style={{ color: T.textQ }}>
          Animaux
        </p>
        <button
          onClick={() => setEditing("new")}
          className="flex items-center gap-1 rounded-lg px-2 py-1 text-xs font-semibold transition-colors"
          style={{ background: T.accentL, color: T.accent }}
        >
          <Plus className="h-3 w-3" aria-hidden="true" />
          Ajouter
        </button>
      </div>

      {pets.length === 0 && editing !== "new" && (
        <p className="text-sm" style={{ color: T.textTer }}>Aucun animal enregistré.</p>
      )}

      <motion.div variants={listContainer} initial="hidden" animate="show" className="space-y-2">
        {pets.map(pet => {
          const isExpanded = expandedPetId === pet.id;
          const history = petHistory[pet.id] ?? [];
          const age = petAge(pet.birth_date);
          const absentDays = daysSince(pet.last_session_at);
          const alert = hasAlert(pet.notes);
          const freq = isExpanded && history.length >= 2 ? computeFrequency(history) : null;

          return (
            <motion.div key={pet.id} variants={listItem} className="rounded-2xl overflow-hidden" style={{ border: `1px solid ${T.border}` }}>
              <div className="flex items-center justify-between px-4 py-3" style={{ background: "#FFFFFF" }}>
                <button className="flex-1 min-w-0 text-left" onClick={() => togglePetHistory(pet.id)}>
                  <div className="flex items-center gap-2">
                    {pet.photo_url ? (
                      <button
                        type="button"
                        onClick={e => { e.stopPropagation(); setLightboxSrc({ src: pet.photo_url!, alt: pet.name }); }}
                        className="relative shrink-0 group"
                        aria-label={`Voir la photo de ${pet.name}`}
                      >
                        <img
                          src={pet.photo_url}
                          alt={pet.name}
                          className="h-8 w-8 rounded-full object-cover"
                          style={{ border: "1.5px solid #E5E5EA" }}
                        />
                        <div className="absolute inset-0 rounded-full flex items-center justify-center opacity-0 group-hover:opacity-100 transition-opacity" style={{ background: "rgba(0,0,0,0.4)" }}>
                          <ZoomIn className="h-3 w-3 text-white" />
                        </div>
                      </button>
                    ) : (
                      <PawPrint className="h-4 w-4 shrink-0" style={{ color: T.textTer }} />
                    )}
                    <span className="text-sm font-bold truncate" style={{ color: T.text }}>{pet.name}</span>
                    {pet.breed && (
                      <span className="text-xs rounded-full px-2 py-0.5 shrink-0" style={{ background: T.bg, color: T.textSec }}>
                        {pet.breed}
                      </span>
                    )}
                    {pet.coat_type && (
                      <span className="text-xs rounded-full px-2 py-0.5 shrink-0" style={{ background: T.accentL, color: T.accent }}>
                        {COAT_TYPES.find(c => c.value === pet.coat_type)?.label ?? pet.coat_type}
                      </span>
                    )}
                    {alert && (
                      <span title="Contient des consignes importantes" aria-label="Consignes importantes">
                        <AlertTriangle className="h-3.5 w-3.5 shrink-0" style={{ color: "#FF9500" }} />
                      </span>
                    )}
                  </div>

                  {/* Sub-row: age + last session + frequency */}
                  <div className="mt-1 flex flex-wrap items-center gap-2 pl-10">
                    {age && (
                      <span className="text-[11px]" style={{ color: T.textQ }}>{age}</span>
                    )}
                    {absentDays !== null && (
                      <span
                        className="text-[11px] font-medium"
                        style={{ color: absentDays > 60 ? "#DC2626" : absentDays > 30 ? "#92610A" : T.textTer }}
                      >
                        {absentDays === 0 ? "Séance aujourd'hui" : `Dernière séance il y a ${absentDays}j`}
                      </span>
                    )}
                    {freq !== null && (
                      <span className="text-[11px]" style={{ color: T.textQ }}>· revient ~tous les {freq}j</span>
                    )}
                    {pet.last_session_service && !isExpanded && (
                      <span className="text-[11px] rounded-full px-1.5 py-0.5" style={{ background: T.accentL, color: T.accent }}>
                        {SERVICES[pet.last_session_service] ?? pet.last_session_service}
                      </span>
                    )}
                  </div>
                </button>

                <div className="flex items-center gap-1 ml-2 shrink-0">
                  {/* Planifier un RDV */}
                  <button
                    onClick={() => {
                      if (typeof sessionStorage !== "undefined") {
                        sessionStorage.setItem("agenda_prefill", JSON.stringify({
                          customerId,
                          customerName: "",
                          petId: pet.id,
                          petName: pet.name,
                        }));
                      }
                      window.location.href = "/admin/agenda";
                    }}
                    className="rounded-lg p-1.5 hover:bg-[#F2F2F7] transition-colors"
                    title="Planifier un RDV"
                    aria-label={`Planifier un RDV pour ${pet.name}`}
                  >
                    <CalendarPlus className="h-3.5 w-3.5" style={{ color: T.textTer }} />
                  </button>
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

              {/* Last session brief (visible when collapsed + has notes) */}
              {!isExpanded && pet.last_session_notes && (
                <div className="px-4 pb-2.5 pt-0" style={{ borderTop: `1px solid ${T.border}`, background: "#FAFAFA" }}>
                  <p className="text-[11px] pt-2" style={{ color: T.textTer }}>
                    <span className="font-semibold">Dernière séance :</span> {pet.last_session_notes}
                  </p>
                </div>
              )}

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
                  style={{ borderTop: `1px solid ${T.border}` }}
                >
                  {pet.notes
                    ? <p className="text-xs truncate flex-1 pt-2" style={{ color: alert ? "#FF9500" : T.textTer }}>{pet.notes}</p>
                    : <p className="text-xs flex-1 pt-2" style={{ color: T.textQ }}>+ Ajouter une caractéristique</p>}
                  <Pencil className="h-3 w-3 shrink-0 opacity-40 mt-2" style={{ color: T.textTer }} />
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
                        <button
                          type="button"
                          onClick={() => setLightboxSrc({ src: appt.session_photo_url!, alt: "Photo séance" })}
                          className="mt-2 relative group w-full"
                          aria-label="Voir la photo en grand"
                        >
                          <img
                            src={appt.session_photo_url}
                            alt="Photo séance"
                            className="rounded-xl object-cover w-full"
                            style={{ maxHeight: 120 }}
                          />
                          <div className="absolute inset-0 rounded-xl flex items-center justify-center opacity-0 group-hover:opacity-100 transition-opacity" style={{ background: "rgba(0,0,0,0.35)" }}>
                            <ZoomIn className="h-5 w-5 text-white" />
                          </div>
                        </button>
                      )}
                    </div>
                  ))}
                </div>
              )}
            </motion.div>
          );
        })}
      </motion.div>

      <AnimatePresence>
      {editing !== null && (
        <PetModal
          key="pet-modal"
          pet={editing === "new" ? null : editing}
          customerId={customerId}
          onClose={() => setEditing(null)}
          onSaved={handleSaved}
          onDeleted={handleDeleted}
        />
      )}
      </AnimatePresence>
    </div>
  );
}

// ─── Pet Modal ────────────────────────────────────────────────────────────────

function PetModal({
  pet, customerId, onClose, onSaved, onDeleted,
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
  const cameraInputRef = useRef<HTMLInputElement>(null);
  const galleryInputRef = useRef<HTMLInputElement>(null);

  const handlePhotoUpload = async (file: File) => {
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
    <motion.div
      className="fixed inset-0 z-50 flex items-end justify-center sm:items-center"
      style={{ background: "rgba(0,0,0,0.4)" }}
      initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}
      transition={{ duration: 0.2 }}
      onClick={(e) => { if (e.target === e.currentTarget) onClose(); }}
    >
      <motion.div
        className="w-full max-w-sm rounded-t-3xl sm:rounded-3xl overflow-hidden"
        style={{ background: "#FFFFFF" }}
        initial={{ opacity: 0, y: 40 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: 40 }}
        transition={{ type: "spring", damping: 28, stiffness: 320 }}
      >
        <div className="flex items-center justify-between px-5 pt-5 pb-4">
          <h2 className="text-base font-black" style={{ color: T.text }}>
            {pet ? "Modifier l'animal" : "Ajouter un animal"}
          </h2>
          <button onClick={onClose} className="rounded-full p-1.5 hover:bg-[#F2F2F7]">
            <X className="h-4 w-4" style={{ color: T.textTer }} />
          </button>
        </div>

        <div className="px-5 pb-5 space-y-3 overflow-y-auto" style={{ maxHeight: "calc(90dvh - 80px)" }}>
          {/* Photo — two buttons: camera + gallery */}
          <div className="flex items-center gap-4">
            <div className="relative shrink-0">
              {photo_url ? (
                <img src={photo_url} alt="Photo" className="h-16 w-16 rounded-2xl object-cover" style={{ border: "1.5px solid #E5E5EA" }} />
              ) : (
                <div className="h-16 w-16 rounded-2xl flex items-center justify-center" style={{ background: T.bg }}>
                  <PawPrint className="h-7 w-7" style={{ color: T.textTer }} />
                </div>
              )}
              {uploading && (
                <div className="absolute inset-0 rounded-2xl flex items-center justify-center" style={{ background: "rgba(0,0,0,0.4)" }}>
                  <div className="h-4 w-4 rounded-full border-2 border-white border-t-transparent animate-spin" />
                </div>
              )}
            </div>
            <div className="flex flex-col gap-1.5">
              <p className="text-xs font-semibold" style={{ color: T.textSec }}>Photo de l'animal</p>
              <div className="flex gap-1.5">
                <button
                  type="button"
                  onClick={() => cameraInputRef.current?.click()}
                  disabled={uploading}
                  className="flex items-center gap-1 rounded-lg px-2.5 py-1.5 text-xs font-medium transition-colors"
                  style={{ background: T.bg, color: T.textSec }}
                  aria-label="Prendre une photo"
                >
                  <Camera className="h-3.5 w-3.5" aria-hidden="true" />
                  Caméra
                </button>
                <button
                  type="button"
                  onClick={() => galleryInputRef.current?.click()}
                  disabled={uploading}
                  className="flex items-center gap-1 rounded-lg px-2.5 py-1.5 text-xs font-medium transition-colors"
                  style={{ background: T.bg, color: T.textSec }}
                  aria-label="Choisir depuis la galerie"
                >
                  <FolderOpen className="h-3.5 w-3.5" aria-hidden="true" />
                  Galerie
                </button>
              </div>
              {/* Camera input — forces camera on mobile */}
              <input
                ref={cameraInputRef}
                type="file"
                accept="image/*"
                capture="environment"
                className="hidden"
                onChange={e => { const f = e.target.files?.[0]; if (f) handlePhotoUpload(f); e.target.value = ""; }}
              />
              {/* Gallery input — file picker only */}
              <input
                ref={galleryInputRef}
                type="file"
                accept="image/*"
                className="hidden"
                onChange={e => { const f = e.target.files?.[0]; if (f) handlePhotoUpload(f); e.target.value = ""; }}
              />
            </div>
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
                  style={coat_type === c.value ? { background: T.accent, color: "#FFFFFF" } : { background: T.bg, color: T.textSec }}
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
            <label className="block text-xs font-semibold mb-1" style={{ color: T.textTer }}>Caractéristiques de l'animal (allergies, comportement…)</label>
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
              <button onClick={handleDelete} className="rounded-xl p-2.5" style={{ background: "#FFF5F5", color: "#FF3B30" }}>
                <Trash2 className="h-4 w-4" />
              </button>
            )}
            <button onClick={onClose} className="flex-1 rounded-xl py-2.5 text-sm font-semibold" style={{ background: T.bg, color: T.textSec }}>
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
                : <><Check className="h-4 w-4" />{pet ? "Enregistrer" : "Ajouter"}</>}
            </button>
          </div>
        </div>
      </motion.div>
    </motion.div>
  );
}
