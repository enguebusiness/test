"use client";

import { useState, useEffect, useRef } from "react";
import { useSearchParams } from "next/navigation";
import { ChevronLeft, ChevronRight, Check, AlertCircle, Loader2 } from "lucide-react";

const SERVICES = [
  { value: "toilettage_complet", label: "Toilettage complet", duration: 120 },
  { value: "bain_coupe",         label: "Bain + Coupe",       duration: 90  },
  { value: "bain_seul",          label: "Bain seul",          duration: 60  },
  { value: "coupe_seule",        label: "Coupe seule",        duration: 60  },
  { value: "griffes",            label: "Coupe griffes",      duration: 20  },
  { value: "autre",              label: "Autre",              duration: 60  },
];

function addDays(d: Date, n: number) { const r = new Date(d); r.setDate(r.getDate() + n); return r; }
function toDateStr(d: Date) { return d.toISOString().slice(0, 10); }
function fmtTime(iso: string) {
  return new Date(iso).toLocaleTimeString("fr-FR", { hour: "2-digit", minute: "2-digit" });
}

function StepHeader({ stepNum, onBack }: { stepNum: number; onBack?: () => void }) {
  return (
    <div className="relative flex items-center justify-center mb-6">
      {onBack && (
        <button
          onClick={onBack}
          className="absolute left-0 rounded-xl p-2.5 transition-all hover:bg-[#F2F2F7] active:scale-90"
        >
          <ChevronLeft className="h-6 w-6" style={{ color: "#8E8E93" }} />
        </button>
      )}
      <div className="flex items-center gap-2">
        {[1, 2, 3].map((n) => (
          <div key={n} className="flex items-center gap-2">
            <div
              className="flex h-9 w-9 items-center justify-center rounded-full text-sm font-bold transition-all"
              style={
                n < stepNum
                  ? { background: "#5865F2", color: "#FFFFFF" }
                  : n === stepNum
                  ? { background: "#EEF0FF", color: "#5865F2", border: "2px solid #5865F2" }
                  : { background: "#F2F2F7", color: "#AEAEB2" }
              }
            >
              {n < stepNum ? <Check className="h-4 w-4" /> : n}
            </div>
            {n < 3 && (
              <div
                className="h-0.5 w-8"
                style={{ background: n < stepNum ? "#5865F2" : "#E5E5EA" }}
              />
            )}
          </div>
        ))}
      </div>
    </div>
  );
}

export function BookingView({ shopSlug, shopName: _shopName }: { shopSlug: string; shopName: string }) {
  const searchParams = useSearchParams();
  const refCode = useRef<string | null>(searchParams.get("ref"));

  const [step, setStep]     = useState<"service" | "datetime" | "info" | "done">("service");
  const [service, setService] = useState(SERVICES[0]);
  const [weekStart, setWeekStart] = useState(() => {
    const d = new Date(); d.setHours(0, 0, 0, 0); return d;
  });
  const [selectedDate, setSelectedDate] = useState<string | null>(null);
  const [slots,        setSlots]        = useState<string[]>([]);
  const [loadingSlots, setLoadingSlots] = useState(false);
  const [selectedSlot, setSelectedSlot] = useState<string | null>(null);

  const [firstName, setFirstName] = useState("");
  const [lastName,  setLastName]  = useState("");
  const [email,     setEmail]     = useState("");
  const [petName,   setPetName]   = useState("");
  const [saving,    setSaving]    = useState(false);
  const [error,     setError]     = useState<string | null>(null);

  const weekDays = Array.from({ length: 7 }, (_, i) => addDays(weekStart, i));

  useEffect(() => {
    if (!selectedDate) return;
    setLoadingSlots(true);
    setSlots([]);
    setSelectedSlot(null);
    fetch(`/api/book/${shopSlug}/slots?date=${selectedDate}&duration=${service.duration}`)
      .then(r => r.json())
      .then(d => setSlots(d.slots ?? []))
      .finally(() => setLoadingSlots(false));
  }, [selectedDate, service.duration, shopSlug]);

  const handleBook = async () => {
    if (!email.trim() || !selectedSlot) return;
    setSaving(true);
    setError(null);
    try {
      const res = await fetch(`/api/book/${shopSlug}`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          firstName:    firstName.trim() || null,
          lastName:     lastName.trim()  || null,
          email:        email.trim(),
          petName:      petName.trim()   || null,
          service:      service.value,
          startsAt:     selectedSlot,
          duration:     service.duration,
          notes:        null,
          referralCode: refCode.current || undefined,
        }),
      });
      if (!res.ok) { setError((await res.json()).error ?? "Erreur"); return; }
      setStep("done");
    } catch {
      setError("Erreur réseau. Réessayez.");
    } finally {
      setSaving(false);
    }
  };

  // ─── Done ───────────────────────────────────────────────────────────────────
  if (step === "done") {
    return (
      <div className="flex flex-col items-center justify-center gap-8 py-12 text-center">
        <div className="flex h-24 w-24 items-center justify-center rounded-full" style={{ background: "#F0FDF4" }}>
          <Check className="h-12 w-12" style={{ color: "#22C55E" }} />
        </div>
        <div>
          <p className="text-2xl font-black" style={{ color: "#1C1C1E" }}>Réservation confirmée !</p>
          <p className="mt-2 text-base" style={{ color: "#8E8E93" }}>
            Un email de confirmation vous a été envoyé à {email}.
          </p>
        </div>
        {selectedSlot && (
          <div className="w-full rounded-2xl px-6 py-5 text-center" style={{ background: "#EEF0FF" }}>
            <p className="text-base font-semibold capitalize" style={{ color: "#5865F2" }}>
              {new Date(selectedSlot).toLocaleDateString("fr-FR", { weekday: "long", day: "numeric", month: "long" })}
            </p>
            <p className="text-4xl font-black mt-1" style={{ color: "#1C1C1E" }}>
              {fmtTime(selectedSlot)}
            </p>
            <p className="text-sm mt-1" style={{ color: "#5865F2" }}>{service.label}</p>
          </div>
        )}
      </div>
    );
  }

  // ─── Étape 1 : Prestation ────────────────────────────────────────────────────
  if (step === "service") {
    return (
      <div className="space-y-6">
        <StepHeader stepNum={1} />
        <h2 className="text-2xl font-black" style={{ color: "#1C1C1E" }}>Quelle prestation ?</h2>
        <div className="grid grid-cols-2 gap-3">
          {SERVICES.map(s => (
            <button
              key={s.value}
              onClick={() => { setService(s); setStep("datetime"); }}
              className="rounded-2xl p-5 text-left transition-all active:scale-95"
              style={{ background: "#F8F9FA", border: "2px solid #E5E5EA" }}
            >
              <p className="text-base font-bold leading-tight" style={{ color: "#1C1C1E" }}>{s.label}</p>
              <p className="text-sm mt-1" style={{ color: "#8E8E93" }}>
                ~{s.duration >= 60 ? `${s.duration / 60}h` : `${s.duration} min`}
              </p>
            </button>
          ))}
        </div>
      </div>
    );
  }

  // ─── Étape 2 : Jour + Créneau ────────────────────────────────────────────────
  if (step === "datetime") {
    return (
      <div className="space-y-5">
        <StepHeader stepNum={2} onBack={() => setStep("service")} />
        <h2 className="text-2xl font-black" style={{ color: "#1C1C1E" }}>Jour et créneau</h2>

        {/* Navigation semaine */}
        <div className="flex items-center justify-between">
          <button
            onClick={() => setWeekStart(w => addDays(w, -7))}
            className="rounded-xl p-2.5 transition-all hover:bg-[#F2F2F7] active:scale-90"
          >
            <ChevronLeft className="h-5 w-5" style={{ color: "#8E8E93" }} />
          </button>
          <span className="text-sm font-semibold capitalize" style={{ color: "#48484A" }}>
            {weekStart.toLocaleDateString("fr-FR", { month: "long", year: "numeric" })}
          </span>
          <button
            onClick={() => setWeekStart(w => addDays(w, 7))}
            className="rounded-xl p-2.5 transition-all hover:bg-[#F2F2F7] active:scale-90"
          >
            <ChevronRight className="h-5 w-5" style={{ color: "#8E8E93" }} />
          </button>
        </div>

        {/* Jours */}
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
                  : { background: "#F8F9FA", color: "#1C1C1E" }}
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

        {/* Créneaux */}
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

            {!loadingSlots && slots.length === 0 && (
              <p className="text-center py-8 text-base" style={{ color: "#8E8E93" }}>
                Aucun créneau ce jour-là. Choisissez une autre date.
              </p>
            )}

            {!loadingSlots && slots.length > 0 && (
              <div className="grid grid-cols-3 gap-3">
                {slots.map(slot => {
                  const sel = slot === selectedSlot;
                  return (
                    <button
                      key={slot}
                      onClick={() => setSelectedSlot(sel ? null : slot)}
                      className="rounded-2xl py-4 text-lg font-black transition-all active:scale-95"
                      style={sel
                        ? { background: "#5865F2", color: "#FFFFFF", border: "2px solid #5865F2" }
                        : { background: "#F8F9FA", border: "2px solid #E5E5EA", color: "#1C1C1E" }}
                    >
                      {fmtTime(slot)}
                    </button>
                  );
                })}
              </div>
            )}
          </div>
        )}

        {selectedSlot && (
          <button
            onClick={() => setStep("info")}
            className="w-full rounded-2xl py-5 text-lg font-black text-white transition-all active:scale-95"
            style={{ background: "#5865F2" }}
          >
            Continuer →
          </button>
        )}
      </div>
    );
  }

  // ─── Étape 3 : Coordonnées ───────────────────────────────────────────────────
  return (
    <div className="space-y-5">
      <StepHeader stepNum={3} onBack={() => setStep("datetime")} />
      <h2 className="text-2xl font-black" style={{ color: "#1C1C1E" }}>Vos coordonnées</h2>

      {selectedSlot && (
        <div className="rounded-2xl px-4 py-4" style={{ background: "#EEF0FF" }}>
          <p className="text-sm font-semibold capitalize" style={{ color: "#5865F2" }}>
            {service.label} · {new Date(selectedSlot).toLocaleDateString("fr-FR", { weekday: "long", day: "numeric", month: "long" })} à {fmtTime(selectedSlot)}
          </p>
        </div>
      )}

      <div className="space-y-3">
        {[
          { value: firstName, setter: setFirstName, placeholder: "Prénom",       type: "text"  },
          { value: lastName,  setter: setLastName,  placeholder: "Nom",           type: "text"  },
          { value: email,     setter: setEmail,     placeholder: "Email *",       type: "email" },
          { value: petName,   setter: setPetName,   placeholder: "Nom du chien",  type: "text"  },
        ].map(({ value, setter, placeholder, type }) => (
          <input
            key={placeholder}
            type={type}
            value={value}
            onChange={e => setter(e.target.value)}
            placeholder={placeholder}
            className="w-full rounded-2xl px-5 py-4 text-base outline-none placeholder:text-[#AEAEB2]"
            style={{ background: "#F8F9FA", border: "1px solid #E5E5EA", color: "#1C1C1E" }}
          />
        ))}
      </div>

      {error && (
        <div className="flex items-center gap-3 rounded-2xl px-4 py-4" style={{ background: "#FFF5F5", border: "1px solid #FECACA" }}>
          <AlertCircle className="h-5 w-5 shrink-0" style={{ color: "#FF3B30" }} />
          <span className="text-base" style={{ color: "#FF3B30" }}>{error}</span>
        </div>
      )}

      <button
        onClick={handleBook}
        disabled={saving || !email.trim()}
        className="w-full rounded-2xl py-5 text-lg font-black text-white transition-all disabled:opacity-50 flex items-center justify-center gap-2 active:scale-95"
        style={{ background: "#5865F2" }}
      >
        {saving ? <Loader2 className="h-6 w-6 animate-spin" /> : "Confirmer le rendez-vous"}
      </button>

      <p className="text-center text-sm" style={{ color: "#AEAEB2" }}>
        Un email de confirmation vous sera envoyé automatiquement.
      </p>
    </div>
  );
}
