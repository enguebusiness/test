"use client";

import { useState, useEffect } from "react";
import { ChevronLeft, ChevronRight, Check, AlertCircle, Loader2 } from "lucide-react";

function addDays(d: Date, n: number) { const r = new Date(d); r.setDate(r.getDate() + n); return r; }
function toDateStr(d: Date) { return d.toISOString().slice(0, 10); }
function fmtTime(iso: string) {
  return new Date(iso).toLocaleTimeString("fr-FR", { hour: "2-digit", minute: "2-digit" });
}
function fmtDateLong(iso: string) {
  return new Date(iso).toLocaleDateString("fr-FR", { weekday: "long", day: "numeric", month: "long" });
}

interface AppointmentInfo {
  appointmentId: string;
  service: string | null;
  starts_at: string;
  ends_at: string;
  firstName: string | null;
  lastName: string | null;
  petName: string | null;
  shopName: string;
  shopSlug: string;
}

const SERVICES: Record<string, string> = {
  toilettage_complet: "Toilettage complet",
  bain_coupe: "Bain + Coupe",
  bain_seul: "Bain seul",
  coupe_seule: "Coupe seule",
  griffes: "Coupe griffes",
  autre: "Prestation",
};

export function ModifyView({ shopSlug, token }: { shopSlug: string; token: string }) {
  const [loading, setLoading] = useState(true);
  const [appt, setAppt] = useState<AppointmentInfo | null>(null);
  const [initError, setInitError] = useState<string | null>(null);

  const [weekStart, setWeekStart] = useState(() => {
    const d = new Date(); d.setHours(0, 0, 0, 0); return d;
  });
  const [selectedDate, setSelectedDate] = useState<string | null>(null);
  const [slots,        setSlots]        = useState<string[]>([]);
  const [occupied,     setOccupied]     = useState<Array<{ starts_at: string; ends_at: string }>>([]);
  const [loadingSlots, setLoadingSlots] = useState(false);
  const [selectedSlot, setSelectedSlot] = useState<string | null>(null);

  const [saving,  setSaving]  = useState(false);
  const [error,   setError]   = useState<string | null>(null);
  const [success, setSuccess] = useState(false);
  const [newSlot, setNewSlot] = useState<string | null>(null);

  // Load appointment info
  useEffect(() => {
    fetch(`/api/book/${shopSlug}/modify?token=${encodeURIComponent(token)}`)
      .then(r => r.json())
      .then(data => {
        if (data.error) { setInitError(data.error); return; }
        setAppt(data);
      })
      .catch(() => setInitError("Impossible de charger le rendez-vous."))
      .finally(() => setLoading(false));
  }, [shopSlug, token]);

  // Compute duration from appt
  const durationMin = appt
    ? Math.round((new Date(appt.ends_at).getTime() - new Date(appt.starts_at).getTime()) / 60000)
    : 60;

  // Load slots when date changes
  useEffect(() => {
    if (!selectedDate || !appt) return;
    setLoadingSlots(true);
    setSlots([]);
    setOccupied([]);
    setSelectedSlot(null);
    fetch(`/api/book/${shopSlug}/slots?date=${selectedDate}&duration=${durationMin}`)
      .then(r => r.json())
      .then(d => { setSlots(d.slots ?? []); setOccupied(d.occupied ?? []); })
      .finally(() => setLoadingSlots(false));
  }, [selectedDate, durationMin, shopSlug, appt]);

  const weekDays = Array.from({ length: 7 }, (_, i) => addDays(weekStart, i));

  const handleConfirm = async () => {
    if (!selectedSlot) return;
    setSaving(true);
    setError(null);
    try {
      const res = await fetch(`/api/book/${shopSlug}/modify`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ token, newStartsAt: selectedSlot, duration: durationMin }),
      });
      const data = await res.json();
      if (!res.ok) { setError(data.error ?? "Erreur"); return; }
      setNewSlot(selectedSlot);
      setSuccess(true);
    } catch {
      setError("Erreur réseau. Réessayez.");
    } finally {
      setSaving(false);
    }
  };

  // ─── Loading ────────────────────────────────────────────────────────────────
  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center" style={{ background: "#F8F9FA" }}>
        <Loader2 className="h-10 w-10 animate-spin" style={{ color: "#5865F2" }} />
      </div>
    );
  }

  // ─── Error loading ───────────────────────────────────────────────────────────
  if (initError || !appt) {
    return (
      <div className="min-h-screen flex items-center justify-center px-4" style={{ background: "#F8F9FA" }}>
        <div className="w-full max-w-sm text-center space-y-4">
          <div className="flex h-20 w-20 items-center justify-center rounded-full mx-auto" style={{ background: "#FFF5F5" }}>
            <AlertCircle className="h-10 w-10" style={{ color: "#FF3B30" }} />
          </div>
          <p className="text-xl font-black" style={{ color: "#1C1C1E" }}>Lien invalide</p>
          <p className="text-base" style={{ color: "#8E8E93" }}>{initError ?? "Ce lien de modification est introuvable ou a expiré."}</p>
        </div>
      </div>
    );
  }

  // ─── Success ─────────────────────────────────────────────────────────────────
  if (success && newSlot) {
    return (
      <div className="min-h-screen flex items-center justify-center px-4" style={{ background: "#F8F9FA" }}>
        <div className="w-full max-w-sm text-center space-y-6">
          <div className="flex h-24 w-24 items-center justify-center rounded-full mx-auto" style={{ background: "#F0FDF4" }}>
            <Check className="h-12 w-12" style={{ color: "#22C55E" }} />
          </div>
          <div>
            <p className="text-2xl font-black" style={{ color: "#1C1C1E" }}>Créneau modifié !</p>
            <p className="mt-2 text-base" style={{ color: "#8E8E93" }}>
              Votre rendez-vous a été déplacé. Un email de confirmation vous a été envoyé.
            </p>
          </div>
          <div className="rounded-2xl px-6 py-5 text-center" style={{ background: "#EEF0FF" }}>
            <p className="text-base font-semibold capitalize" style={{ color: "#5865F2" }}>
              {fmtDateLong(newSlot)}
            </p>
            <p className="text-4xl font-black mt-1" style={{ color: "#1C1C1E" }}>
              {fmtTime(newSlot)}
            </p>
            {appt.service && (
              <p className="text-sm mt-1" style={{ color: "#5865F2" }}>
                {SERVICES[appt.service] ?? appt.service}
              </p>
            )}
          </div>
        </div>
      </div>
    );
  }

  // ─── Build slot list ──────────────────────────────────────────────────────────
  const allSlotTimes: Array<{ iso: string; available: boolean }> = [];
  const allIsos = new Set([...slots, ...occupied.map(o => o.starts_at)]);
  allIsos.forEach(iso => allSlotTimes.push({ iso, available: slots.includes(iso) }));
  allSlotTimes.sort((a, b) => a.iso.localeCompare(b.iso));

  const serviceLabel = appt.service ? (SERVICES[appt.service] ?? appt.service) : null;

  // ─── Main UI ──────────────────────────────────────────────────────────────────
  return (
    <div className="min-h-screen" style={{ background: "#F8F9FA" }}>
      <div className="mx-auto w-full max-w-sm px-4 py-8 space-y-6">

        {/* Header */}
        <div>
          <p className="text-sm font-semibold" style={{ color: "#8E8E93" }}>{appt.shopName}</p>
          <h1 className="text-2xl font-black mt-1" style={{ color: "#1C1C1E" }}>Modifier mon créneau</h1>
        </div>

        {/* Current appointment */}
        <div className="rounded-2xl px-5 py-4 space-y-1" style={{ background: "#FFFFFF", border: "1px solid #E5E5EA" }}>
          <p className="text-xs font-bold uppercase tracking-widest" style={{ color: "#AEAEB2" }}>Créneau actuel</p>
          <p className="text-base font-bold capitalize" style={{ color: "#1C1C1E" }}>
            {fmtDateLong(appt.starts_at)} à {fmtTime(appt.starts_at)}
          </p>
          {serviceLabel && (
            <p className="text-sm" style={{ color: "#48484A" }}>
              {serviceLabel}{appt.petName ? ` · ${appt.petName}` : ""}
            </p>
          )}
        </div>

        {/* Week navigation */}
        <div className="flex items-center justify-between">
          <button
            onClick={() => setWeekStart(w => addDays(w, -7))}
            className="rounded-xl p-2.5 transition-all hover:bg-white active:scale-90"
          >
            <ChevronLeft className="h-5 w-5" style={{ color: "#8E8E93" }} />
          </button>
          <span className="text-sm font-semibold capitalize" style={{ color: "#48484A" }}>
            {weekStart.toLocaleDateString("fr-FR", { month: "long", year: "numeric" })}
          </span>
          <button
            onClick={() => setWeekStart(w => addDays(w, 7))}
            className="rounded-xl p-2.5 transition-all hover:bg-white active:scale-90"
          >
            <ChevronRight className="h-5 w-5" style={{ color: "#8E8E93" }} />
          </button>
        </div>

        {/* Days */}
        <div className="grid grid-cols-7 gap-1.5">
          {weekDays.map((day, i) => {
            const str  = toDateStr(day);
            const past = day < new Date(new Date().setHours(0, 0, 0, 0));
            const sel  = str === selectedDate;
            return (
              <button
                key={i}
                disabled={past}
                onClick={() => setSelectedDate(str)}
                className="flex flex-col items-center rounded-2xl py-3.5 transition-all disabled:opacity-30 active:scale-95"
                style={sel
                  ? { background: "#5865F2", color: "#FFFFFF" }
                  : { background: "#FFFFFF", color: "#1C1C1E" }}
              >
                <span
                  className="text-[10px] font-semibold uppercase"
                  style={{ color: sel ? "rgba(255,255,255,0.7)" : "#8E8E93" }}
                >
                  {["L", "M", "M", "J", "V", "S", "D"][i]}
                </span>
                <span className="text-lg font-black mt-0.5">{day.getDate()}</span>
              </button>
            );
          })}
        </div>

        {/* Slots */}
        {selectedDate && (
          <div>
            <p className="text-sm font-semibold mb-3 capitalize" style={{ color: "#48484A" }}>
              {new Date(selectedDate + "T12:00:00").toLocaleDateString("fr-FR", { weekday: "long", day: "numeric", month: "long" })}
            </p>

            {loadingSlots && (
              <div className="flex justify-center py-10">
                <Loader2 className="h-8 w-8 animate-spin" style={{ color: "#5865F2" }} />
              </div>
            )}

            {!loadingSlots && allSlotTimes.length === 0 && (
              <p className="text-center py-8 text-base" style={{ color: "#8E8E93" }}>
                Aucun créneau ce jour-là. Choisissez une autre date.
              </p>
            )}

            {!loadingSlots && allSlotTimes.length > 0 && (
              <>
                <div className="grid grid-cols-3 gap-3">
                  {allSlotTimes.map(({ iso, available }) => {
                    const sel = iso === selectedSlot;
                    if (!available) {
                      return (
                        <div
                          key={iso}
                          className="rounded-2xl py-4 text-lg font-black text-center"
                          style={{ background: "#F2F2F7", color: "#AEAEB2", border: "2px solid #F2F2F7" }}
                          title="Créneau déjà pris"
                        >
                          {fmtTime(iso)}
                        </div>
                      );
                    }
                    return (
                      <button
                        key={iso}
                        onClick={() => setSelectedSlot(sel ? null : iso)}
                        className="rounded-2xl py-4 text-lg font-black transition-all active:scale-95"
                        style={sel
                          ? { background: "#5865F2", color: "#FFFFFF", border: "2px solid #5865F2" }
                          : { background: "#FFFFFF", border: "2px solid #E5E5EA", color: "#1C1C1E" }}
                      >
                        {fmtTime(iso)}
                      </button>
                    );
                  })}
                </div>
                <div className="flex items-center gap-4 mt-3 justify-center">
                  <div className="flex items-center gap-1.5">
                    <div className="h-3 w-3 rounded-sm" style={{ background: "#F2F2F7", border: "1px solid #E5E5EA" }} />
                    <span className="text-xs" style={{ color: "#AEAEB2" }}>Déjà pris</span>
                  </div>
                  <div className="flex items-center gap-1.5">
                    <div className="h-3 w-3 rounded-sm" style={{ background: "#FFFFFF", border: "1px solid #C7CCFF" }} />
                    <span className="text-xs" style={{ color: "#AEAEB2" }}>Disponible</span>
                  </div>
                </div>
              </>
            )}
          </div>
        )}

        {/* Error */}
        {error && (
          <div className="flex items-center gap-3 rounded-2xl px-4 py-4" style={{ background: "#FFF5F5", border: "1px solid #FECACA" }}>
            <AlertCircle className="h-5 w-5 shrink-0" style={{ color: "#FF3B30" }} />
            <span className="text-base" style={{ color: "#FF3B30" }}>{error}</span>
          </div>
        )}

        {/* Confirm button */}
        {selectedSlot && (
          <button
            onClick={handleConfirm}
            disabled={saving}
            className="w-full rounded-2xl py-5 text-lg font-black text-white transition-all disabled:opacity-50 flex items-center justify-center gap-2 active:scale-95"
            style={{ background: "#5865F2" }}
          >
            {saving
              ? <Loader2 className="h-6 w-6 animate-spin" />
              : `Confirmer — ${fmtDateLong(selectedSlot)} à ${fmtTime(selectedSlot)}`}
          </button>
        )}

        <p className="text-center text-xs" style={{ color: "#AEAEB2" }}>
          Modification possible jusqu&apos;à 2h avant le rendez-vous.
        </p>
      </div>
    </div>
  );
}
