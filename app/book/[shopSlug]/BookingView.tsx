"use client";

import { useState, useEffect, useRef } from "react";
import { useSearchParams } from "next/navigation";
import { ChevronLeft, ChevronRight, Check, AlertCircle, Loader2, Lock } from "lucide-react";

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
function fmtDateLong(iso: string) {
  return new Date(iso).toLocaleDateString("fr-FR", { weekday: "long", day: "numeric", month: "long" });
}

type Step = "service" | "datetime" | "lookup" | "info" | "done";

interface LookupResult {
  found: true;
  firstName: string | null;
  lastName: string | null;
  email: string;
  phone: string | null;
  petName: string | null;
  maskedEmail: string;
  maskedPhone: string | null;
}

function StepHeader({ stepNum, onBack, steps = 3 }: { stepNum: number; onBack?: () => void; steps?: number }) {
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
        {Array.from({ length: steps }, (_, i) => i + 1).map((n) => (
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
            {n < steps && (
              <div
                className="h-0.5 w-6"
                style={{ background: n < stepNum ? "#5865F2" : "#E5E5EA" }}
              />
            )}
          </div>
        ))}
      </div>
    </div>
  );
}

function SlotSummary({ slot, service }: { slot: string; service: { label: string } }) {
  return (
    <div className="rounded-2xl px-4 py-4" style={{ background: "#EEF0FF" }}>
      <p className="text-sm font-semibold capitalize" style={{ color: "#5865F2" }}>
        {service.label} · {fmtDateLong(slot)} à {fmtTime(slot)}
      </p>
    </div>
  );
}

export function BookingView({
  shopSlug,
  shopName,
  shopStripePublishableKey,
  bookingPrices,
}: {
  shopSlug: string;
  shopName: string;
  shopStripePublishableKey?: string | null;
  bookingPrices?: Array<{ service: string; price_cents: number; require_payment: boolean }>;
}) {
  const searchParams = useSearchParams();
  const refCode = useRef<string | null>(searchParams.get("ref"));

  const [step, setStep]     = useState<Step>("service");
  const [service, setService] = useState(SERVICES[0]);
  const [weekStart, setWeekStart] = useState(() => {
    const d = new Date(); d.setHours(0, 0, 0, 0); return d;
  });
  const [selectedDate, setSelectedDate]   = useState<string | null>(null);
  const [slots,        setSlots]          = useState<string[]>([]);
  const [occupied,     setOccupied]       = useState<Array<{ starts_at: string; ends_at: string }>>([]);
  const [loadingSlots, setLoadingSlots]   = useState(false);
  const [selectedSlot, setSelectedSlot]   = useState<string | null>(null);

  const [firstName, setFirstName] = useState("");
  const [lastName,  setLastName]  = useState("");
  const [email,     setEmail]     = useState("");
  const [phone,     setPhone]     = useState("");
  const [petName,   setPetName]   = useState("");
  const [saving,    setSaving]    = useState(false);
  const [error,     setError]     = useState<string | null>(null);

  // Lookup "retour client"
  const [lookupInput,   setLookupInput]   = useState("");
  const [lookupLoading, setLookupLoading] = useState(false);
  const [lookupResult,  setLookupResult]  = useState<LookupResult | null>(null);

  const weekDays = Array.from({ length: 7 }, (_, i) => addDays(weekStart, i));

  // Determine if current service requires payment
  const servicePrice = bookingPrices?.find(p => p.service === service.value);
  const requiresPayment = !!(shopStripePublishableKey && servicePrice?.require_payment && servicePrice.price_cents > 0);
  const priceEuros = servicePrice ? (servicePrice.price_cents / 100).toFixed(2).replace(".", ",") : null;

  useEffect(() => {
    if (!selectedDate) return;
    setLoadingSlots(true);
    setSlots([]);
    setOccupied([]);
    setSelectedSlot(null);
    fetch(`/api/book/${shopSlug}/slots?date=${selectedDate}&duration=${service.duration}`)
      .then(r => r.json())
      .then(d => { setSlots(d.slots ?? []); setOccupied(d.occupied ?? []); })
      .finally(() => setLoadingSlots(false));
  }, [selectedDate, service.duration, shopSlug]);

  const handleLookup = async () => {
    const q = lookupInput.trim();
    if (!q) return;
    setLookupLoading(true);
    setLookupResult(null);
    try {
      const param = q.includes("@") ? `email=${encodeURIComponent(q)}` : `phone=${encodeURIComponent(q)}`;
      const res = await fetch(`/api/book/${shopSlug}/lookup?${param}`);
      const data = await res.json();
      if (data.found) {
        setLookupResult(data as LookupResult);
      } else {
        // Rien trouvé → passer directement au formulaire
        setStep("info");
      }
    } catch {
      setStep("info");
    } finally {
      setLookupLoading(false);
    }
  };

  const confirmLookup = (result: LookupResult) => {
    setFirstName(result.firstName ?? "");
    setLastName(result.lastName ?? "");
    setEmail(result.email);
    setPhone(result.phone ?? "");
    setPetName(result.petName ?? "");
    setStep("info");
  };

  const handleBook = async () => {
    if (!email.trim() || !selectedSlot) return;
    setSaving(true);
    setError(null);
    try {
      if (requiresPayment && servicePrice) {
        // Redirect to Stripe Checkout
        const res = await fetch(`/api/book/${shopSlug}/checkout`, {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            firstName:    firstName.trim() || null,
            lastName:     lastName.trim()  || null,
            email:        email.trim(),
            phone:        phone.trim()     || null,
            petName:      petName.trim()   || null,
            service:      service.value,
            startsAt:     selectedSlot,
            duration:     service.duration,
            referralCode: refCode.current || undefined,
          }),
        });
        const data = await res.json();
        if (!res.ok) { setError(data.error ?? "Erreur"); return; }
        window.location.href = data.url;
      } else {
        // Booking sans paiement
        const res = await fetch(`/api/book/${shopSlug}`, {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            firstName:    firstName.trim() || null,
            lastName:     lastName.trim()  || null,
            email:        email.trim(),
            phone:        phone.trim()     || null,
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
      }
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
          <p className="mt-1 text-sm" style={{ color: "#AEAEB2" }}>
            Vous pouvez modifier votre créneau depuis cet email si besoin.
          </p>
        </div>
        {selectedSlot && (
          <div className="w-full rounded-2xl px-6 py-5 text-center" style={{ background: "#EEF0FF" }}>
            <p className="text-base font-semibold capitalize" style={{ color: "#5865F2" }}>
              {fmtDateLong(selectedSlot)}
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
        <StepHeader stepNum={1} steps={requiresPayment ? 4 : 3} />
        <h2 className="text-2xl font-black" style={{ color: "#1C1C1E" }}>Quelle prestation ?</h2>
        <p className="text-sm" style={{ color: "#8E8E93" }}>chez {shopName}</p>
        <div className="grid grid-cols-2 gap-3">
          {SERVICES.map(s => {
            const sp = bookingPrices?.find(p => p.service === s.value);
            return (
              <button
                key={s.value}
                onClick={() => { setService(s); setStep("datetime"); }}
                className="rounded-2xl p-5 text-left transition-all active:scale-95"
                style={{ background: "#F8F9FA", border: "2px solid #E5E5EA" }}
              >
                <p className="text-base font-bold leading-tight" style={{ color: "#1C1C1E" }}>{s.label}</p>
                <p className="text-sm mt-1" style={{ color: "#8E8E93" }}>
                  ~{s.duration >= 60 ? `${Math.round(s.duration / 60 * 10) / 10}h` : `${s.duration} min`}
                </p>
                {sp?.price_cents ? (
                  <p className="text-sm font-bold mt-2" style={{ color: "#5865F2" }}>
                    {(sp.price_cents / 100).toFixed(2).replace(".", ",")} €
                    {sp.require_payment && <span className="ml-1 text-[10px] font-normal">· paiement en ligne</span>}
                  </p>
                ) : null}
              </button>
            );
          })}
        </div>
      </div>
    );
  }

  // ─── Étape 2 : Jour + Créneau ────────────────────────────────────────────────
  if (step === "datetime") {
    const allSlotTimes: Array<{ iso: string; available: boolean }> = [];
    const allIsos = new Set([...slots, ...occupied.map(o => o.starts_at)]);
    allIsos.forEach(iso => {
      allSlotTimes.push({ iso, available: slots.includes(iso) });
    });
    allSlotTimes.sort((a, b) => a.iso.localeCompare(b.iso));

    return (
      <div className="space-y-5">
        <StepHeader stepNum={2} onBack={() => setStep("service")} steps={requiresPayment ? 4 : 3} />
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

            {!loadingSlots && allSlotTimes.length === 0 && (
              <p className="text-center py-8 text-base" style={{ color: "#8E8E93" }}>
                Aucun créneau ce jour-là. Choisissez une autre date.
              </p>
            )}

            {!loadingSlots && allSlotTimes.length > 0 && (() => {
              // Group by hour
              const byHour: Record<number, typeof allSlotTimes> = {};
              for (const s of allSlotTimes) {
                const h = new Date(s.iso).getHours();
                if (!byHour[h]) byHour[h] = [];
                byHour[h].push(s);
              }
              const hours = Object.keys(byHour).map(Number).sort((a, b) => a - b);
              return (
                <div className="space-y-3">
                  {hours.map(h => (
                    <div key={h} className="flex gap-3 items-start">
                      <div className="w-10 shrink-0 pt-3 text-right">
                        <span className="text-[11px] font-bold" style={{ color: "#C7C7CC" }}>{String(h).padStart(2, "0")}h</span>
                      </div>
                      <div className="flex-1 flex flex-wrap gap-2">
                        {byHour[h].map(({ iso, available }) => {
                          const sel = iso === selectedSlot;
                          const mins = String(new Date(iso).getMinutes()).padStart(2, "0");
                          if (!available) {
                            return (
                              <div
                                key={iso}
                                className="rounded-xl px-4 py-2.5 text-sm font-bold"
                                style={{ background: "#F2F2F7", color: "#C7C7CC" }}
                                title="Créneau déjà pris"
                              >
                                {String(h).padStart(2, "0")}:{mins}
                              </div>
                            );
                          }
                          return (
                            <button
                              key={iso}
                              onClick={() => setSelectedSlot(sel ? null : iso)}
                              className="rounded-xl px-4 py-2.5 text-sm font-bold transition-all active:scale-95"
                              style={sel
                                ? { background: "#5865F2", color: "#FFFFFF" }
                                : { background: "#EEF0FF", color: "#5865F2", border: "1.5px solid #C7CCFF" }}
                            >
                              {String(h).padStart(2, "0")}:{mins}
                            </button>
                          );
                        })}
                      </div>
                    </div>
                  ))}
                  <div className="flex items-center gap-4 mt-1 pl-13 justify-end">
                    <div className="flex items-center gap-1.5">
                      <div className="h-3 w-3 rounded-md" style={{ background: "#F2F2F7" }} />
                      <span className="text-xs" style={{ color: "#AEAEB2" }}>Pris</span>
                    </div>
                    <div className="flex items-center gap-1.5">
                      <div className="h-3 w-3 rounded-md" style={{ background: "#EEF0FF", border: "1px solid #C7CCFF" }} />
                      <span className="text-xs" style={{ color: "#AEAEB2" }}>Libre</span>
                    </div>
                  </div>
                </div>
              );
            })()}
          </div>
        )}

        {selectedSlot && (
          <button
            onClick={() => setStep("lookup")}
            className="w-full rounded-2xl py-5 text-lg font-black text-white transition-all active:scale-95"
            style={{ background: "#5865F2" }}
          >
            Continuer →
          </button>
        )}
      </div>
    );
  }

  // ─── Étape 2.5 : Lookup retour client ───────────────────────────────────────
  if (step === "lookup") {
    return (
      <div className="space-y-5">
        <StepHeader stepNum={3} onBack={() => setStep("datetime")} steps={requiresPayment ? 4 : 3} />
        <h2 className="text-2xl font-black" style={{ color: "#1C1C1E" }}>Déjà client(e) ?</h2>
        <p className="text-sm" style={{ color: "#8E8E93" }}>
          Retrouvez vos infos automatiquement en saisissant votre email ou téléphone.
        </p>

        {selectedSlot && <SlotSummary slot={selectedSlot} service={service} />}

        {!lookupResult && (
          <>
            <input
              type="text"
              value={lookupInput}
              onChange={e => setLookupInput(e.target.value)}
              onKeyDown={e => e.key === "Enter" && handleLookup()}
              placeholder="Email ou téléphone"
              autoFocus
              className="w-full rounded-2xl px-5 py-4 text-base outline-none placeholder:text-[#AEAEB2]"
              style={{ background: "#F8F9FA", border: "1px solid #E5E5EA", color: "#1C1C1E" }}
            />
            <button
              onClick={handleLookup}
              disabled={lookupLoading || !lookupInput.trim()}
              className="w-full rounded-2xl py-5 text-lg font-black text-white transition-all disabled:opacity-50 flex items-center justify-center gap-2 active:scale-95"
              style={{ background: "#5865F2" }}
            >
              {lookupLoading ? <Loader2 className="h-6 w-6 animate-spin" /> : "Retrouver mes infos →"}
            </button>
          </>
        )}

        {lookupResult && (
          <div className="space-y-4">
            <div className="rounded-2xl px-5 py-5 space-y-1" style={{ background: "#F0FDF4", border: "1px solid #BBF7D0" }}>
              <p className="text-base font-black" style={{ color: "#1C1C1E" }}>
                Bonjour {lookupResult.firstName ?? "vous"} 👋
              </p>
              {lookupResult.maskedEmail && (
                <p className="text-sm" style={{ color: "#48484A" }}>{lookupResult.maskedEmail}</p>
              )}
              {lookupResult.maskedPhone && (
                <p className="text-sm" style={{ color: "#48484A" }}>{lookupResult.maskedPhone}</p>
              )}
              {lookupResult.petName && (
                <p className="text-sm" style={{ color: "#48484A" }}>🐾 {lookupResult.petName}</p>
              )}
            </div>
            <button
              onClick={() => confirmLookup(lookupResult)}
              className="w-full rounded-2xl py-5 text-lg font-black text-white transition-all active:scale-95"
              style={{ background: "#5865F2" }}
            >
              Oui, c&apos;est moi →
            </button>
            <button
              onClick={() => { setLookupResult(null); setLookupInput(""); setStep("info"); }}
              className="w-full rounded-2xl py-4 text-base font-semibold transition-all active:scale-95"
              style={{ background: "#F2F2F7", color: "#48484A" }}
            >
              Ce n&apos;est pas moi
            </button>
          </div>
        )}

        {!lookupResult && (
          <button
            onClick={() => setStep("info")}
            className="w-full text-sm font-semibold py-2 transition-all active:scale-95"
            style={{ color: "#AEAEB2" }}
          >
            Passer cette étape →
          </button>
        )}
      </div>
    );
  }

  // ─── Étape 3 : Coordonnées ───────────────────────────────────────────────────
  return (
    <div className="space-y-5">
      <StepHeader stepNum={3} onBack={() => setStep("lookup")} steps={requiresPayment ? 4 : 3} />
      <h2 className="text-2xl font-black" style={{ color: "#1C1C1E" }}>Vos coordonnées</h2>

      {selectedSlot && <SlotSummary slot={selectedSlot} service={service} />}

      <div className="space-y-3">
        {[
          { value: firstName, setter: setFirstName, placeholder: "Prénom",       type: "text"  },
          { value: lastName,  setter: setLastName,  placeholder: "Nom",           type: "text"  },
          { value: email,     setter: setEmail,     placeholder: "Email *",       type: "email" },
          { value: phone,     setter: setPhone,     placeholder: "Téléphone",     type: "tel"   },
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
        {saving ? (
          <Loader2 className="h-6 w-6 animate-spin" />
        ) : requiresPayment ? (
          <><Lock className="h-5 w-5" /> Payer {priceEuros} € et confirmer</>
        ) : (
          "Confirmer le rendez-vous"
        )}
      </button>

      <p className="text-center text-sm" style={{ color: "#AEAEB2" }}>
        {requiresPayment
          ? "Paiement sécurisé via Stripe. Vous recevrez un email de confirmation."
          : "Un email de confirmation vous sera envoyé automatiquement."}
      </p>
    </div>
  );
}
