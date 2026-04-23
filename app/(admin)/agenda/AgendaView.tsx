"use client";

import { useState, useCallback, useEffect } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { motion, AnimatePresence } from "framer-motion";
import { ChevronLeft, ChevronRight, Plus, X, Check, Trash2, AlertCircle, LayoutGrid, CalendarDays, ArrowLeft, Link2, AlertTriangle, ExternalLink, PawPrint, Sparkles } from "lucide-react";
import { BREEDS, COAT_TYPES } from "@/lib/pet-data";
import { normalizePhoneFR } from "@/lib/sms/normalize-phone";

// ─── Constants ────────────────────────────────────────────────────────────────

const HOUR_PX   = 64;   // pixels per hour
const GRID_START = 7;   // 07:00
const GRID_END   = 20;  // 20:00
const SNAP_MIN   = 15;  // snap to 15-minute slots
const HOURS = Array.from({ length: GRID_END - GRID_START + 1 }, (_, i) => i + GRID_START);
const TOTAL_PX = (GRID_END - GRID_START) * HOUR_PX;

const DAY_NAMES = ["Lun", "Mar", "Mer", "Jeu", "Ven", "Sam", "Dim"];

const SERVICES = [
  { value: "toilettage_complet", label: "Toilettage complet" },
  { value: "bain_coupe",         label: "Bain + Coupe"        },
  { value: "bain_seul",          label: "Bain seul"           },
  { value: "coupe_seule",        label: "Coupe seule"         },
  { value: "griffes",            label: "Coupe griffes"       },
  { value: "autre",              label: "Autre"               },
];

const DURATIONS = [
  { min: 30,  label: "30 min" },
  { min: 45,  label: "45 min" },
  { min: 60,  label: "1 h"    },
  { min: 90,  label: "1 h 30" },
  { min: 120, label: "2 h"    },
];

const STATUS_STYLE: Record<string, { border: string; bg: string; text: string; label: string }> = {
  scheduled: { border: "#5865F2", bg: "#EEF0FF", text: "#5865F2", label: "Prévu"      },
  confirmed:  { border: "#22C55E", bg: "#F0FDF4", text: "#16A34A", label: "Confirmé"  },
  done:       { border: "#AEAEB2", bg: "#F2F2F7", text: "#8E8E93", label: "Terminé"   },
  cancelled:  { border: "#FF3B30", bg: "#FFF5F5", text: "#FF3B30", label: "Annulé"    },
  no_show:    { border: "#FF9500", bg: "#FFF8F0", text: "#E07800", label: "Absent"    },
};

// ─── Types ────────────────────────────────────────────────────────────────────

interface Pet      { id: string; name: string; breed: string | null; coat_type: string | null; notes: string | null; last_session_at?: string | null; last_session_notes?: string | null; last_session_service?: string | null }
interface Customer { id: string; first_name: string | null; last_name: string | null; email: string }

interface Appointment {
  id:          string;
  customer_id: string | null;
  pet_id:      string | null;
  service:     string | null;
  starts_at:   string;
  ends_at:     string;
  status:      string;
  notes:       string | null;
  added_by:    string | null;
  customer?:   Customer | null;
  pet?:        Pet | null;
}

const VENDOR_PALETTE = ["#5865F2","#22C55E","#FF9500","#AF52DE","#FF3B30","#0EA5E9","#F59E0B","#10B981"];
function vendorColor(name: string | null | undefined): string | null {
  if (!name) return null;
  let h = 0;
  for (let i = 0; i < name.length; i++) h = name.charCodeAt(i) + ((h << 5) - h);
  return VENDOR_PALETTE[Math.abs(h) % VENDOR_PALETTE.length];
}

// ─── Helpers ──────────────────────────────────────────────────────────────────

function startOfWeek(date: Date): Date {
  const d = new Date(date);
  const day = d.getDay(); // 0=Sun
  const diff = day === 0 ? -6 : 1 - day; // Monday-first
  d.setDate(d.getDate() + diff);
  d.setHours(0, 0, 0, 0);
  return d;
}

function addDays(date: Date, n: number): Date {
  const d = new Date(date);
  d.setDate(d.getDate() + n);
  return d;
}

function startOfMonth(date: Date): Date {
  return new Date(date.getFullYear(), date.getMonth(), 1, 0, 0, 0, 0);
}

function addMonths(date: Date, n: number): Date {
  const d = new Date(date);
  d.setMonth(d.getMonth() + n);
  d.setDate(1);
  d.setHours(0, 0, 0, 0);
  return d;
}

/** Returns the Monday of the first grid row for the given month */
function monthGridStart(month: Date): Date {
  const first = startOfMonth(month);
  const day = first.getDay(); // 0=Sun
  const diff = day === 0 ? -6 : 1 - day;
  return addDays(first, diff);
}

/** Returns all 42 days (6 rows × 7 cols) for the month grid */
function monthGridDays(month: Date): Date[] {
  const start = monthGridStart(month);
  return Array.from({ length: 42 }, (_, i) => addDays(start, i));
}

function isSameDay(a: Date, b: Date) {
  return a.getFullYear() === b.getFullYear() &&
    a.getMonth() === b.getMonth() &&
    a.getDate() === b.getDate();
}

function minutesToTime(totalMin: number): string {
  const h = Math.floor(totalMin / 60);
  const m = totalMin % 60;
  return `${String(h).padStart(2, "0")}:${String(m).padStart(2, "0")}`;
}

function parisHMin(iso: string): number {
  const d = new Date(iso);
  const s = d.toLocaleTimeString("en-US", { timeZone: "Europe/Paris", hour: "2-digit", minute: "2-digit", hour12: false });
  const [h, m] = s.split(":").map(Number);
  return h * 60 + m;
}

function apptTopPx(appt: Appointment): number {
  const min = parisHMin(appt.starts_at);
  return Math.max(0, (min - GRID_START * 60) * (HOUR_PX / 60));
}

function apptHeightPx(appt: Appointment): number {
  const dur = (new Date(appt.ends_at).getTime() - new Date(appt.starts_at).getTime()) / 60000;
  return Math.max(dur * (HOUR_PX / 60), HOUR_PX / 4);
}

function snapMinutes(totalMin: number): number {
  return Math.round(totalMin / SNAP_MIN) * SNAP_MIN;
}

function shortName(c: Customer | null | undefined): string {
  if (!c) return "Client inconnu";
  const parts = [c.first_name, c.last_name ? c.last_name.charAt(0) + "." : null].filter(Boolean);
  return parts.join(" ") || c.email;
}

// ─── Main component ───────────────────────────────────────────────────────────

export function AgendaView({ shopName, shopSlug }: { shopName: string; shopSlug?: string }) {
  const router = useRouter();
  const [view, setView] = useState<"week" | "month">("week");
  const [linkCopied, setLinkCopied] = useState(false);
  const [weekStart, setWeekStart] = useState(() => startOfWeek(new Date()));
  const [monthDate, setMonthDate] = useState(() => startOfMonth(new Date()));
  const [appointments, setAppointments] = useState<Appointment[]>([]);
  const [loading, setLoading] = useState(true);

  // Modal state
  const [modal, setModal] = useState<{
    mode: "new" | "edit";
    appt?: Appointment;
    prefillDate?: Date;
    prefillStartMin?: number;
    prefillCustomer?: { id: string; name: string };
    prefillPetId?: string | null;
    prefillPetName?: string | null;
  } | null>(null);

  // ─── Auto-open modal from SellerSpeedBoard "Reprendre un RDV" ────────────
  useEffect(() => {
    if (typeof sessionStorage === "undefined") return;
    const raw = sessionStorage.getItem("agenda_prefill");
    if (!raw) return;
    try {
      const data = JSON.parse(raw) as { customerId: string; customerName?: string; petId?: string | null; petName?: string | null };
      sessionStorage.removeItem("agenda_prefill");
      setModal({
        mode: "new",
        prefillDate: new Date(),
        prefillCustomer: { id: data.customerId, name: data.customerName ?? "" },
        prefillPetId: data.petId ?? null,
        prefillPetName: data.petName ?? null,
      });
    } catch { /* ignore */ }
  }, []);

  // ─── Fetch appointments ──────────────────────────────────────────────────

  const fetchAppointments = useCallback(async (from: Date, to: Date) => {
    setLoading(true);
    try {
      const res = await fetch(`/api/appointments?from=${encodeURIComponent(from.toISOString())}&to=${encodeURIComponent(to.toISOString())}`);
      if (res.ok) setAppointments(await res.json());
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    if (view === "week") {
      fetchAppointments(weekStart, addDays(weekStart, 7));
    } else {
      const grid = monthGridDays(monthDate);
      fetchAppointments(grid[0], addDays(grid[41], 1));
    }
  }, [view, weekStart, monthDate, fetchAppointments]);

  // ─── Navigation ──────────────────────────────────────────────────────────

  const today = new Date();

  const prevPeriod = () => {
    if (view === "week") setWeekStart(w => addDays(w, -7));
    else setMonthDate(m => addMonths(m, -1));
  };
  const nextPeriod = () => {
    if (view === "week") setWeekStart(w => addDays(w,  7));
    else setMonthDate(m => addMonths(m,  1));
  };
  const goToday = () => {
    setWeekStart(startOfWeek(today));
    setMonthDate(startOfMonth(today));
  };

  const weekDays = Array.from({ length: 7 }, (_, i) => addDays(weekStart, i));
  const weekEnd  = addDays(weekStart, 6);

  const periodLabel = (() => {
    if (view === "month") {
      return monthDate.toLocaleDateString("fr-FR", { month: "long", year: "numeric" });
    }
    const fmt = (d: Date) => d.toLocaleDateString("fr-FR", { day: "numeric", month: "long" });
    if (weekStart.getMonth() === weekEnd.getMonth())
      return `${weekStart.getDate()} – ${weekEnd.getDate()} ${weekStart.toLocaleDateString("fr-FR", { month: "long", year: "numeric" })}`;
    return `${fmt(weekStart)} – ${fmt(weekEnd)}`;
  })();

  // ─── Grid click → new appointment ───────────────────────────────────────

  const handleGridClick = useCallback((e: React.MouseEvent, dayDate: Date) => {
    const rect = (e.currentTarget as HTMLElement).getBoundingClientRect();
    const relY  = e.clientY - rect.top;
    const totalMin = snapMinutes(GRID_START * 60 + (relY / HOUR_PX) * 60);
    setModal({ mode: "new", prefillDate: dayDate, prefillStartMin: Math.max(GRID_START * 60, Math.min(totalMin, GRID_END * 60 - 30)) });
  }, []);

  // ─── Appointment card ────────────────────────────────────────────────────

  function AppointmentCard({ appt }: { appt: Appointment }) {
    const style    = STATUS_STYLE[appt.status] ?? STATUS_STYLE.scheduled;
    const vColor   = vendorColor(appt.added_by);
    const top      = apptTopPx(appt);
    const height   = apptHeightPx(appt);
    const service  = SERVICES.find(s => s.value === appt.service)?.label;
    const startStr = new Date(appt.starts_at).toLocaleTimeString("fr-FR", { hour: "2-digit", minute: "2-digit", timeZone: "Europe/Paris" });
    const endStr   = new Date(appt.ends_at).toLocaleTimeString("fr-FR", { hour: "2-digit", minute: "2-digit", timeZone: "Europe/Paris" });

    return (
      <motion.div
        initial={{ opacity: 0, scale: 0.97 }}
        animate={{ opacity: 1, scale: 1 }}
        transition={{ duration: 0.18, ease: [0.16, 1, 0.3, 1] }}
        style={{
          position: "absolute", top, left: 3, right: 3, height,
          background: style.bg,
          borderLeft: `3px solid ${style.border}`,
          borderRadius: 10,
          overflow: "hidden",
          cursor: "pointer",
          zIndex: 10,
          userSelect: "none",
        }}
        onClick={(e) => { e.stopPropagation(); setModal({ mode: "edit", appt }); }}
      >
        {vColor && (
          <div style={{ position: "absolute", top: 0, right: 0, width: 6, height: "100%", background: vColor, opacity: 0.35, borderRadius: "0 10px 10px 0" }} />
        )}
        <div className="p-1.5 flex flex-col gap-0.5">
          <span className="text-[11px] font-bold truncate leading-tight" style={{ color: style.text }}>
            {shortName(appt.customer)}
          </span>
          {appt.pet && (
            <span className="inline-flex items-center gap-0.5 text-[10px] truncate leading-tight" style={{ color: style.text, opacity: 0.85 }}>
              <PawPrint className="h-2.5 w-2.5 shrink-0" /> {appt.pet.name}
            </span>
          )}
          {height > 44 && service && (
            <span className="text-[10px] truncate leading-tight" style={{ color: style.text, opacity: 0.7 }}>
              {service}
            </span>
          )}
          {height > 56 && (
            <span className="text-[10px]" style={{ color: style.text, opacity: 0.6 }}>
              {startStr} – {endStr}
            </span>
          )}
        </div>
      </motion.div>
    );
  }

  // ─── Render ──────────────────────────────────────────────────────────────

  return (
    <div className="flex flex-col h-full bg-white" style={{ minHeight: 0 }}>
      {/* ── Header ── */}
      <div className="flex items-center gap-2 px-4 py-3 border-b" style={{ borderColor: "#E5E5EA" }}>
        {/* Back to vendor view */}
        <button
          onClick={() => router.push("/admin/dashboard")}
          className="flex items-center gap-1.5 rounded-lg px-2.5 py-1.5 text-xs font-semibold transition-colors hover:bg-[#F2F2F7] shrink-0"
          style={{ color: "#8E8E93" }}
        >
          <ArrowLeft className="h-3.5 w-3.5" />
          <span className="hidden sm:inline">Vue vendeur</span>
        </button>

        {/* Navigation arrows */}
        <div className="flex items-center gap-1">
          <button onClick={prevPeriod} className="flex items-center justify-center rounded-xl transition-colors active:scale-95" style={{ width: 36, height: 36, background: "#F2F2F7" }}>
            <ChevronLeft className="h-5 w-5" style={{ color: "#1C1C1E" }} />
          </button>
          <button onClick={nextPeriod} className="flex items-center justify-center rounded-xl transition-colors active:scale-95" style={{ width: 36, height: 36, background: "#F2F2F7" }}>
            <ChevronRight className="h-5 w-5" style={{ color: "#1C1C1E" }} />
          </button>
        </div>

        <span className="text-sm font-semibold flex-1 capitalize" style={{ color: "#1C1C1E" }}>{periodLabel}</span>

        {/* View toggle */}
        <div className="flex items-center rounded-lg overflow-hidden shrink-0" style={{ border: "1px solid #E5E5EA" }}>
          <button
            onClick={() => setView("week")}
            className="flex items-center gap-1 px-2.5 py-1.5 text-xs font-semibold transition-colors"
            style={view === "week" ? { background: "#5865F2", color: "#FFFFFF" } : { background: "#FFFFFF", color: "#8E8E93" }}
          >
            <CalendarDays className="h-3.5 w-3.5" />
            <span className="hidden sm:inline">Sem.</span>
          </button>
          <button
            onClick={() => setView("month")}
            className="flex items-center gap-1 px-2.5 py-1.5 text-xs font-semibold transition-colors"
            style={view === "month" ? { background: "#5865F2", color: "#FFFFFF" } : { background: "#FFFFFF", color: "#8E8E93" }}
          >
            <LayoutGrid className="h-3.5 w-3.5" />
            <span className="hidden sm:inline">Mois</span>
          </button>
        </div>

        <button
          onClick={goToday}
          className="rounded-lg px-2.5 py-1.5 text-xs font-semibold transition-colors shrink-0"
          style={{ background: "#EEF0FF", color: "#5865F2" }}
        >
          Auj.
        </button>
        {shopSlug && (
          <button
            onClick={() => {
              const url = `${window.location.origin}/book/${shopSlug}`;
              navigator.clipboard.writeText(url).then(() => {
                setLinkCopied(true);
                setTimeout(() => setLinkCopied(false), 2000);
              });
            }}
            className="flex items-center gap-1.5 rounded-lg px-2.5 py-1.5 text-xs font-semibold transition-colors shrink-0"
            style={linkCopied ? { background: "#E8FAF0", color: "#15803D" } : { background: "#F2F2F7", color: "#8E8E93" }}
            title="Copier le lien de réservation en ligne"
          >
            <Link2 className="h-3.5 w-3.5" />
            <span className="hidden sm:inline">{linkCopied ? "Lien copié !" : "Lien rdv"}</span>
          </button>
        )}
        <button
          onClick={() => setModal({ mode: "new", prefillDate: today })}
          className="flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-semibold text-white transition-colors shrink-0"
          style={{ background: "#5865F2" }}
        >
          <Plus className="h-3.5 w-3.5" />
          <span className="hidden sm:inline">Nouveau RDV</span>
        </button>
      </div>

      {view === "month" ? (
        /* ══ MONTH VIEW ══════════════════════════════════════════════════════ */
        <div className="flex-1 flex flex-col overflow-hidden" style={{ minHeight: 0 }}>
          {/* Day-of-week header */}
          <div className="grid grid-cols-7 border-b" style={{ borderColor: "#E5E5EA" }}>
            {DAY_NAMES.map(d => (
              <div key={d} className="py-2 text-center text-[10px] font-semibold uppercase tracking-wide" style={{ color: "#8E8E93" }}>
                {d}
              </div>
            ))}
          </div>
          {/* Day grid */}
          <div className="flex-1 grid grid-cols-7 overflow-y-auto" style={{ gridTemplateRows: "repeat(6, 1fr)" }}>
            {monthGridDays(monthDate).map((day, i) => {
              const isToday   = isSameDay(day, today);
              const inMonth   = day.getMonth() === monthDate.getMonth();
              const dayAppts  = appointments.filter(a => isSameDay(new Date(a.starts_at), day));
              return (
                <div
                  key={i}
                  onClick={() => { setWeekStart(startOfWeek(day)); setView("week"); }}
                  className="border-b border-r flex flex-col gap-0.5 p-1 cursor-pointer transition-colors hover:bg-[#FAFBFF]"
                  style={{ borderColor: "#F2F2F7", minHeight: 80, opacity: inMonth ? 1 : 0.35 }}
                >
                  <div
                    className="flex h-6 w-6 items-center justify-center rounded-full text-xs font-bold self-center"
                    style={isToday ? { background: "#5865F2", color: "#FFFFFF" } : { color: "#1C1C1E" }}
                  >
                    {day.getDate()}
                  </div>
                  {dayAppts.slice(0, 3).map(appt => {
                    const s = STATUS_STYLE[appt.status] ?? STATUS_STYLE.scheduled;
                    const vColor = vendorColor(appt.added_by);
                    return (
                      <div
                        key={appt.id}
                        onClick={(e) => { e.stopPropagation(); setModal({ mode: "edit", appt }); }}
                        className="truncate rounded px-1 text-[10px] font-semibold leading-5"
                        style={{ background: s.bg, color: s.text, borderLeft: `2px solid ${vColor ?? s.border}` }}
                      >
                        {new Date(appt.starts_at).toLocaleTimeString("fr-FR", { hour: "2-digit", minute: "2-digit" })}
                        {appt.pet ? ` · ${appt.pet.name}` : appt.customer ? ` · ${shortName(appt.customer)}` : ""}
                      </div>
                    );
                  })}
                  {dayAppts.length > 3 && (
                    <span className="text-[10px] font-medium px-1" style={{ color: "#8E8E93" }}>+{dayAppts.length - 3} autres</span>
                  )}
                </div>
              );
            })}
          </div>
        </div>
      ) : (<>

      {/* ── Day headers ── */}
      <div className="flex border-b" style={{ borderColor: "#E5E5EA" }}>
        <div className="w-12 shrink-0" />
        {weekDays.map((day, i) => {
          const isToday = isSameDay(day, today);
          return (
            <div key={i} className="flex-1 text-center py-2">
              <div className="text-[10px] font-medium uppercase tracking-wide" style={{ color: "#8E8E93" }}>
                {DAY_NAMES[i]}
              </div>
              <div
                className="mx-auto mt-0.5 flex h-7 w-7 items-center justify-center rounded-full text-sm font-bold"
                style={isToday ? { background: "#5865F2", color: "#FFFFFF" } : { color: "#1C1C1E" }}
              >
                {day.getDate()}
              </div>
            </div>
          );
        })}
      </div>

      {/* ── Time grid ── */}
      <div className="flex-1 overflow-y-auto" style={{ minHeight: 0 }}>
        <div className="flex" style={{ height: TOTAL_PX, minHeight: TOTAL_PX }}>
          {/* Time labels */}
          <div className="w-12 shrink-0 relative select-none" style={{ minHeight: TOTAL_PX }}>
            {HOURS.slice(0, -1).map(h => (
              <div
                key={h}
                style={{ position: "absolute", top: (h - GRID_START) * HOUR_PX - 7, right: 8 }}
                className="text-[10px] font-medium"
              >
                <span style={{ color: "#C7C7CC" }}>{String(h).padStart(2, "0")}:00</span>
              </div>
            ))}
          </div>

          {/* Day columns */}
          {weekDays.map((day, dayIdx) => {
            const isToday = isSameDay(day, today);
            const dayAppts = appointments.filter(a => isSameDay(new Date(a.starts_at), day));

            return (
              <div
                key={dayIdx}
                className="flex-1 relative"
                style={{
                  borderLeft: "1px solid #F2F2F7",
                  background: isToday ? "#FAFBFF" : "transparent",
                  minHeight: TOTAL_PX,
                  cursor: "crosshair",
                }}
                onClick={(e) => handleGridClick(e, day)}
              >
                {/* Hour lines */}
                {HOURS.map(h => (
                  <div
                    key={h}
                    style={{ position: "absolute", top: (h - GRID_START) * HOUR_PX, left: 0, right: 0, borderTop: `1px solid ${h === GRID_START ? "transparent" : "#E5E5EA"}` }}
                  />
                ))}
                {/* Half-hour lines */}
                {HOURS.slice(0, -1).map(h => (
                  <div
                    key={h}
                    style={{ position: "absolute", top: (h - GRID_START) * HOUR_PX + HOUR_PX / 2, left: 0, right: 0, borderTop: "1px dashed #F2F2F7" }}
                  />
                ))}
                {/* Appointments */}
                {dayAppts.map(appt => (
                  <AppointmentCard key={appt.id} appt={appt} />
                ))}
              </div>
            );
          })}
        </div>
      </div>

      </>)}

      {loading && (
        <div className="absolute inset-0 flex items-center justify-center bg-white/60 pointer-events-none">
          <div className="h-6 w-6 rounded-full border-2 border-[#5865F2] border-t-transparent animate-spin" />
        </div>
      )}

      {/* ── Modal ── */}
      <AnimatePresence>
        {modal && (
          <AppointmentModal
            key="appt-modal"
            mode={modal.mode}
            appt={modal.appt}
            prefillDate={modal.prefillDate}
            prefillStartMin={modal.prefillStartMin}
            prefillCustomer={modal.prefillCustomer}
            prefillPetId={modal.prefillPetId}
            prefillPetName={modal.prefillPetName}
            onClose={() => setModal(null)}
            onSaved={(updated) => {
              setAppointments(prev => {
                const idx = prev.findIndex(a => a.id === updated.id);
                if (idx >= 0) { const next = [...prev]; next[idx] = updated; return next; }
                return [...prev, updated];
              });
              setModal(null);
            }}
            onDeleted={(id) => {
              setAppointments(prev => prev.filter(a => a.id !== id));
              setModal(null);
            }}
          />
        )}
      </AnimatePresence>
    </div>
  );
}

// ─── Appointment Modal ────────────────────────────────────────────────────────

function AppointmentModal({
  mode,
  appt,
  prefillDate,
  prefillStartMin,
  prefillCustomer,
  prefillPetId,
  prefillPetName,
  onClose,
  onSaved,
  onDeleted,
}: {
  mode: "new" | "edit";
  appt?: Appointment;
  prefillDate?: Date;
  prefillStartMin?: number;
  prefillCustomer?: { id: string; name: string };
  prefillPetId?: string | null;
  prefillPetName?: string | null;
  onClose: () => void;
  onSaved: (appt: Appointment) => void;
  onDeleted: (id: string) => void;
}) {
  const today = new Date();
  const base  = prefillDate ?? (appt ? new Date(appt.starts_at) : today);

  const toDateStr = (d: Date) =>
    `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
  const defaultStartMin = prefillStartMin ?? (appt ? parisHMin(appt.starts_at) : 9 * 60);
  const defaultDur = appt
    ? Math.round((new Date(appt.ends_at).getTime() - new Date(appt.starts_at).getTime()) / 60000)
    : 60;

  const [dateStr,   setDateStr]   = useState(toDateStr(base));
  const [startMin,  setStartMin]  = useState(defaultStartMin);
  const [duration,  setDuration]  = useState(defaultDur);
  const [service,   setService]   = useState(appt?.service ?? "");
  const [notes,     setNotes]     = useState(appt?.notes ?? "");
  const [status,    setStatus]    = useState(appt?.status ?? "scheduled");

  // Customer search — pre-filled from SellerSpeedBoard if provided
  const [customerQ,    setCustomerQ]    = useState(appt?.customer ? shortName(appt.customer) : (prefillCustomer?.name ?? ""));
  const [customers,    setCustomers]    = useState<Customer[]>([]);
  const [selectedCust, setSelectedCust] = useState<Customer | null>(
    appt?.customer ?? (prefillCustomer ? { id: prefillCustomer.id, first_name: prefillCustomer.name, last_name: null, email: "" } : null)
  );
  const [showCustDrop, setShowCustDrop] = useState(false);
  // New client inline form
  const [showNewClient,       setShowNewClient]       = useState(false);
  const [newClientFirstName,  setNewClientFirstName]  = useState("");
  const [newClientLastName,   setNewClientLastName]   = useState("");
  const [newClientEmail,      setNewClientEmail]      = useState("");
  const [newClientPhone,      setNewClientPhone]      = useState("");
  const [newClientSmsOptIn,   setNewClientSmsOptIn]   = useState(false);
  const [creatingClient,      setCreatingClient]      = useState(false);

  // Pet
  const [pets,            setPets]           = useState<Pet[]>([]);
  const [selectedPets,    setSelectedPets]   = useState<Pet[]>(
    appt?.pet ? [appt.pet] : (prefillPetId ? [{ id: prefillPetId, name: prefillPetName ?? "", breed: null, coat_type: null, notes: null }] : [])
  );
  const [showNewPetInput, setShowNewPetInput] = useState(false);
  const [newPetName,      setNewPetName]     = useState("");
  const [newPetBreed,     setNewPetBreed]    = useState("");
  const [newPetCoat,      setNewPetCoat]     = useState("");
  const [newPetNotes,     setNewPetNotes]    = useState("");

  // Product recommendations
  interface ShopProduct { id: string; name: string; photo_url?: string | null; coat_types?: string[] }
  const [allProducts,      setAllProducts]      = useState<ShopProduct[]>([]);
  const [selectedProductIds, setSelectedProductIds] = useState<string[]>(
    (appt as any)?.recommended_product_ids ?? []
  );

  const [saving,  setSaving]  = useState(false);
  const [deleting, setDeleting] = useState(false);
  const [error,   setError]   = useState<string | null>(null);

  // Customer search
  useEffect(() => {
    if (customerQ.length < 2) { setCustomers([]); return; }
    const t = setTimeout(async () => {
      const res = await fetch(`/api/customers?q=${encodeURIComponent(customerQ)}`);
      if (res.ok) setCustomers(await res.json());
    }, 250);
    return () => clearTimeout(t);
  }, [customerQ]);

  // Pets for selected customer
  useEffect(() => {
    if (!selectedCust) { setPets([]); setSelectedPets([]); return; }
    fetch(`/api/pets?customerId=${selectedCust.id}`)
      .then(r => r.json())
      .then((data: Pet[]) => {
        setPets(data);
        // If prefill pet provided, find the real object; otherwise auto-select if single pet
        if (prefillPetId) {
          const match = data.find(p => p.id === prefillPetId);
          if (match) setSelectedPets([match]);
        } else if (data.length === 1) {
          setSelectedPets([data[0]]);
        }
      });
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [selectedCust]);

  // Load shop products when switching to "done" status
  useEffect(() => {
    if ((status === "done" || status === "completed") && allProducts.length === 0) {
      fetch("/api/products")
        .then(r => r.json())
        .then((data: ShopProduct[]) => setAllProducts(data ?? []))
        .catch(() => {});
    }
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [status]);

  const selectCustomer = (c: Customer) => {
    setSelectedCust(c);
    setCustomerQ(shortName(c));
    setShowCustDrop(false);
    setSelectedPets([]);
    setShowNewClient(false);
  };

  const handleCreateClient = async () => {
    if (!newClientEmail.trim()) return;
    setCreatingClient(true);
    try {
      const res = await fetch("/api/customers/register", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          firstName:       newClientFirstName.trim(),
          lastName:        newClientLastName.trim(),
          email:           newClientEmail.trim(),
          phone:           newClientPhone.trim() || null,
          phoneNormalized: normalizePhoneFR(newClientPhone.trim()),
          smsOptedIn:      newClientSmsOptIn && !!normalizePhoneFR(newClientPhone.trim()),
          marketingAccepted: true,
        }),
      });
      const data = await res.json();
      if (!res.ok) { setError(data.error ?? "Erreur création client"); return; }
      // Fetch the created customer object
      const custRes = await fetch(`/api/customers?q=${encodeURIComponent(newClientEmail.trim())}`);
      if (custRes.ok) {
        const list: Customer[] = await custRes.json();
        const created = list.find(c => c.id === data.customerId);
        if (created) selectCustomer(created);
        else setSelectedCust({ id: data.customerId, first_name: newClientFirstName.trim() || null, last_name: newClientLastName.trim() || null, email: newClientEmail.trim() });
      }
      setCustomerQ(`${newClientFirstName} ${newClientLastName}`.trim() || newClientEmail);
      setNewClientSmsOptIn(false);
      setShowNewClient(false);
    } finally {
      setCreatingClient(false);
    }
  };

  const endMin = startMin + duration;
  const endStr = minutesToTime(Math.min(endMin, GRID_END * 60));

  const handleSave = async () => {
    setSaving(true);
    setError(null);
    try {
      // Multi-dog: si plusieurs chiens sélectionnés (mode new uniquement)
      if (mode === "new" && selectedPets.length > 1 && !newPetName.trim()) {
        const dateBase = new Date(dateStr + "T00:00:00");
        const startsAt = new Date(dateBase);
        startsAt.setHours(Math.floor(startMin / 60), startMin % 60, 0, 0);
        const endsAt = new Date(dateBase);
        endsAt.setHours(Math.floor(endMin / 60), endMin % 60, 0, 0);
        const addedBy = typeof sessionStorage !== "undefined" ? (sessionStorage.getItem("seller_name") ?? undefined) : undefined;
        const results = await Promise.all(
          selectedPets.map(pet =>
            fetch("/api/appointments", {
              method: "POST",
              headers: { "Content-Type": "application/json" },
              body: JSON.stringify({
                customerId: selectedCust?.id ?? null,
                petId: pet.id,
                service: service || null,
                startsAt: startsAt.toISOString(),
                endsAt: endsAt.toISOString(),
                notes: notes || null,
                status,
                addedBy,
              }),
            })
          )
        );
        if (results.some(r => !r.ok)) { setError("Erreur lors de la création"); setSaving(false); return; }
        const appts: Appointment[] = await Promise.all(results.map(r => r.json()));
        appts.forEach(a => onSaved(a));
        return;
      }

      const dateBase = new Date(dateStr + "T00:00:00");
      const startsAt = new Date(dateBase);
      startsAt.setHours(Math.floor(startMin / 60), startMin % 60, 0, 0);
      const endsAt = new Date(dateBase);
      endsAt.setHours(Math.floor(endMin / 60), endMin % 60, 0, 0);

      // Add new pet if the user typed a name (overrides chip selection)
      let petId = selectedPets[0]?.id ?? null;
      if (newPetName.trim() && selectedCust) {
        if (!newPetBreed.trim()) { setError("Race requise pour le nouveau chien"); setSaving(false); return; }
        if (!newPetCoat) { setError("Type de poil requis pour le nouveau chien"); setSaving(false); return; }
        const pr = await fetch("/api/pets", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ customerId: selectedCust.id, name: newPetName.trim(), breed: newPetBreed.trim(), coat_type: newPetCoat, notes: newPetNotes.trim() || null }),
        });
        if (pr.ok) { const p = await pr.json(); petId = p.id; }
      }

      const addedBy = typeof sessionStorage !== "undefined" ? (sessionStorage.getItem("seller_name") ?? undefined) : undefined;
      const url    = mode === "new" ? "/api/appointments" : `/api/appointments/${appt!.id}`;
      const method = mode === "new" ? "POST" : "PATCH";
      const res = await fetch(url, {
        method,
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          customerId: selectedCust?.id ?? null,
          petId,
          service:  service || null,
          startsAt: startsAt.toISOString(),
          endsAt:   endsAt.toISOString(),
          notes:    notes || null,
          status,
          addedBy,
          recommendedProductIds: (status === "done" || status === "completed") ? selectedProductIds : undefined,
        }),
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
    if (!appt) return;
    setDeleting(true);
    await fetch(`/api/appointments/${appt.id}`, { method: "DELETE" });
    onDeleted(appt.id);
  };

  const statusKeys = Object.keys(STATUS_STYLE) as (keyof typeof STATUS_STYLE)[];

  return (
    <motion.div
      className="fixed inset-0 z-50 flex items-end justify-center sm:items-center"
      style={{ background: "rgba(0,0,0,0.4)" }}
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0 }}
      transition={{ duration: 0.2 }}
      onClick={(e) => { if (e.target === e.currentTarget) onClose(); }}
    >
      <motion.div
        className="w-full max-w-xl rounded-t-3xl sm:rounded-3xl overflow-hidden flex flex-col"
        style={{ background: "#FFFFFF", maxHeight: "92dvh" }}
        initial={{ opacity: 0, y: 40 }}
        animate={{ opacity: 1, y: 0 }}
        exit={{ opacity: 0, y: 40 }}
        transition={{ type: "spring", damping: 28, stiffness: 320 }}
      >
        {/* Modal header */}
        <div className="flex items-center justify-between px-5 pt-5 pb-3">
          <div className="flex items-center gap-2 min-w-0">
            <h2 className="text-base font-black" style={{ color: "#1C1C1E" }}>
              {mode === "new" ? "Nouveau rendez-vous" : "Modifier le rendez-vous"}
            </h2>
            {mode === "edit" && selectedCust && (
              <Link
                href={`/admin/customers/${selectedCust.id}`}
                className="flex items-center gap-1 rounded-lg px-2 py-1 text-[11px] font-semibold transition-colors hover:bg-[#F2F2F7] shrink-0"
                style={{ color: "#5865F2" }}
                onClick={onClose}
              >
                <ExternalLink className="h-3 w-3" aria-hidden="true" />
                Fiche cliente
              </Link>
            )}
          </div>
          <button onClick={onClose} className="rounded-full p-1.5 hover:bg-[#F2F2F7] shrink-0">
            <X className="h-4 w-4" style={{ color: "#8E8E93" }} />
          </button>
        </div>

        <div className="flex-1 overflow-y-auto px-5 pb-5 space-y-4">
          {/* Status (edit only) */}
          {mode === "edit" && (
            <div className="flex gap-1.5 flex-wrap">
              {statusKeys.map(k => {
                const s = STATUS_STYLE[k];
                return (
                  <button
                    key={k}
                    onClick={() => setStatus(k)}
                    className="px-2.5 py-1 rounded-full text-[11px] font-semibold transition-all"
                    style={status === k
                      ? { background: s.border, color: "#FFFFFF" }
                      : { background: s.bg, color: s.text }}
                  >
                    {s.label}
                  </button>
                );
              })}
            </div>
          )}

          {/* Date + time */}
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-semibold mb-1" style={{ color: "#8E8E93" }}>Date</label>
              <input
                type="date"
                value={dateStr}
                onChange={e => setDateStr(e.target.value)}
                className="w-full rounded-xl px-3 py-2.5 text-sm font-medium focus:outline-none"
                style={{ background: "#F2F2F7", color: "#1C1C1E", border: "none" }}
              />
            </div>
            <div>
              <label className="block text-xs font-semibold mb-1" style={{ color: "#8E8E93" }}>Heure</label>
              <select
                value={startMin}
                onChange={e => setStartMin(Number(e.target.value))}
                className="w-full rounded-xl px-3 py-2.5 text-sm font-medium focus:outline-none"
                style={{ background: "#F2F2F7", color: "#1C1C1E", border: "none" }}
              >
                {Array.from({ length: (GRID_END - GRID_START) * 4 }, (_, i) => {
                  const min = GRID_START * 60 + i * 15;
                  return <option key={min} value={min}>{minutesToTime(min)}</option>;
                })}
              </select>
            </div>
          </div>

          {/* Duration */}
          <div>
            <label className="block text-xs font-semibold mb-1.5" style={{ color: "#8E8E93" }}>Durée → fin à {endStr}</label>
            <div className="flex gap-2">
              {DURATIONS.map(d => (
                <button
                  key={d.min}
                  onClick={() => setDuration(d.min)}
                  className="flex-1 rounded-xl py-2 text-xs font-semibold transition-all"
                  style={duration === d.min
                    ? { background: "#5865F2", color: "#FFFFFF" }
                    : { background: "#F2F2F7", color: "#48484A" }}
                >
                  {d.label}
                </button>
              ))}
            </div>
          </div>

          {/* Customer */}
          <div className="relative">
            <div className="flex items-center justify-between mb-1">
              <label className="text-xs font-semibold" style={{ color: "#8E8E93" }}>Client(e)</label>
              {!showNewClient && (
                <button
                  onClick={() => { setShowNewClient(true); setShowCustDrop(false); setCustomerQ(""); setSelectedCust(null); setSelectedPets([]); }}
                  className="text-xs font-semibold flex items-center gap-0.5"
                  style={{ color: "#5865F2" }}
                >
                  <Plus className="h-3 w-3" /> Nouveau client
                </button>
              )}
            </div>

            {showNewClient ? (
              <div className="space-y-2 rounded-xl p-3" style={{ background: "#F2F2F7" }}>
                <div className="grid grid-cols-2 gap-2">
                  <input
                    autoFocus
                    value={newClientFirstName}
                    onChange={e => setNewClientFirstName(e.target.value)}
                    placeholder="Prénom"
                    className="rounded-lg px-3 py-2 text-sm focus:outline-none"
                    style={{ background: "#FFFFFF", color: "#1C1C1E", border: "1px solid #E5E5EA" }}
                  />
                  <input
                    value={newClientLastName}
                    onChange={e => setNewClientLastName(e.target.value)}
                    placeholder="Nom"
                    className="rounded-lg px-3 py-2 text-sm focus:outline-none"
                    style={{ background: "#FFFFFF", color: "#1C1C1E", border: "1px solid #E5E5EA" }}
                  />
                </div>
                <input
                  type="email"
                  value={newClientEmail}
                  onChange={e => setNewClientEmail(e.target.value)}
                  placeholder="Email *"
                  className="w-full rounded-lg px-3 py-2 text-sm focus:outline-none"
                  style={{ background: "#FFFFFF", color: "#1C1C1E", border: "1px solid #E5E5EA" }}
                />
                <input
                  type="tel"
                  value={newClientPhone}
                  onChange={e => setNewClientPhone(e.target.value)}
                  onKeyDown={e => e.key === "Enter" && handleCreateClient()}
                  placeholder="Téléphone"
                  className="w-full rounded-lg px-3 py-2 text-sm focus:outline-none"
                  style={{ background: "#FFFFFF", color: "#1C1C1E", border: "1px solid #E5E5EA" }}
                />
                {newClientPhone.trim() && normalizePhoneFR(newClientPhone.trim()) && (
                  <button
                    type="button"
                    onClick={() => setNewClientSmsOptIn(v => !v)}
                    className="flex w-full items-center gap-2 rounded-lg px-3 py-2 text-xs font-medium text-left"
                    style={{
                      background: newClientSmsOptIn ? "#E8F8EE" : "#FFFFFF",
                      border: `1px solid ${newClientSmsOptIn ? "#A8E6BC" : "#E5E5EA"}`,
                      color: newClientSmsOptIn ? "#1A7F3C" : "#8E8E93",
                    }}
                  >
                    <span className="flex h-4 w-4 shrink-0 items-center justify-center rounded-full" style={{ background: newClientSmsOptIn ? "#34C759" : "#C7C7CC" }}>
                      {newClientSmsOptIn && <Check className="h-2.5 w-2.5 text-white" />}
                    </span>
                    Rappels SMS activés
                  </button>
                )}
                <div className="flex gap-2">
                  <button
                    onClick={() => setShowNewClient(false)}
                    className="flex-1 rounded-lg py-2 text-xs font-medium"
                    style={{ background: "#FFFFFF", color: "#8E8E93", border: "1px solid #E5E5EA" }}
                  >Annuler</button>
                  <button
                    onClick={handleCreateClient}
                    disabled={!newClientEmail.trim() || creatingClient}
                    className="flex-1 rounded-lg py-2 text-xs font-semibold disabled:opacity-50"
                    style={{ background: "#5865F2", color: "#FFFFFF" }}
                  >{creatingClient ? "Création…" : "Créer"}</button>
                </div>
              </div>
            ) : (
              <>
                <input
                  type="text"
                  value={customerQ}
                  onChange={e => { setCustomerQ(e.target.value); setShowCustDrop(true); if (!e.target.value) { setSelectedCust(null); setSelectedPets([]); } }}
                  onFocus={() => setShowCustDrop(true)}
                  placeholder="Rechercher un(e) client(e)…"
                  className="w-full rounded-xl px-3 py-2.5 text-sm focus:outline-none"
                  style={{ background: "#F2F2F7", color: "#1C1C1E", border: "none" }}
                />
                {showCustDrop && customers.length > 0 && (
                  <div className="absolute top-full left-0 right-0 z-10 mt-1 rounded-xl shadow-xl overflow-hidden" style={{ background: "#FFFFFF", border: "1px solid #E5E5EA" }}>
                    {customers.map(c => (
                      <button
                        key={c.id}
                        className="flex w-full items-center gap-2 px-3 py-2.5 text-sm hover:bg-[#F2F2F7] text-left"
                        style={{ color: "#1C1C1E" }}
                        onMouseDown={() => selectCustomer(c)}
                      >
                        <span className="font-medium">{c.first_name} {c.last_name}</span>
                        <span className="text-xs ml-auto" style={{ color: "#8E8E93" }}>{c.email}</span>
                      </button>
                    ))}
                  </div>
                )}
              </>
            )}
          </div>

          {/* Pet */}
          {selectedCust && (
            <div>
              <div className="flex items-center justify-between mb-1">
                <label className="text-xs font-semibold" style={{ color: "#8E8E93" }}>
                  Animal{selectedPets.length > 1 ? ` (${selectedPets.length} chiens)` : ""}
                </label>
                {pets.length > 0 && !showNewPetInput && (
                  <button
                    onClick={() => { setShowNewPetInput(true); setSelectedPets([]); }}
                    className="text-xs font-semibold flex items-center gap-0.5"
                    style={{ color: "#5865F2" }}
                  >
                    <Plus className="h-3 w-3" /> Nouveau chien
                  </button>
                )}
              </div>
              {showNewPetInput || pets.length === 0 ? (
                <div className="space-y-2">
                  <div className="flex items-center gap-2">
                    <input
                      autoFocus={showNewPetInput}
                      type="text"
                      value={newPetName}
                      onChange={e => setNewPetName(e.target.value)}
                      placeholder="Nom du chien *"
                      className="flex-1 rounded-xl px-3 py-2.5 text-sm focus:outline-none"
                      style={{ background: "#F2F2F7", color: "#1C1C1E", border: "none" }}
                      onFocus={(e) => setTimeout(() => e.target.scrollIntoView({ behavior: "smooth", block: "nearest" }), 300)}
                    />
                    {showNewPetInput && (
                      <button
                        onClick={() => { setShowNewPetInput(false); setNewPetName(""); setNewPetBreed(""); setNewPetCoat(""); setNewPetNotes(""); }}
                        className="rounded-xl p-2.5"
                        style={{ background: "#F2F2F7", color: "#8E8E93" }}
                      >
                        <X className="h-4 w-4" />
                      </button>
                    )}
                  </div>
                  {/* Race — obligatoire */}
                  <div>
                    <input
                      type="text"
                      value={newPetBreed}
                      onChange={e => setNewPetBreed(e.target.value)}
                      placeholder="Race *"
                      className="w-full rounded-xl px-3 py-2.5 text-sm focus:outline-none"
                      style={{ background: "#F2F2F7", color: "#1C1C1E", border: newPetBreed ? "1.5px solid #5865F2" : "none" }}
                      onFocus={(e) => setTimeout(() => e.target.scrollIntoView({ behavior: "smooth", block: "nearest" }), 300)}
                    />
                    {(() => {
                      const suggestions = BREEDS.includes(newPetBreed)
                        ? []
                        : newPetBreed.trim()
                          ? BREEDS.filter(b => b.toLowerCase().includes(newPetBreed.toLowerCase())).slice(0, 6)
                          : [];
                      return suggestions.length > 0 ? (
                        <div className="flex gap-1.5 mt-1.5 overflow-x-auto pb-1" style={{ scrollbarWidth: "none" }}>
                          {suggestions.map(b => (
                            <button key={b} type="button" onClick={() => setNewPetBreed(b)}
                              className="shrink-0 rounded-full px-3 py-1 text-xs font-medium"
                              style={{ background: "#F2F2F7", color: "#48484A" }}>
                              {b}
                            </button>
                          ))}
                        </div>
                      ) : null;
                    })()}
                  </div>
                  {/* Type de poil — obligatoire */}
                  <div className="flex gap-1.5 overflow-x-auto pb-1" style={{ scrollbarWidth: "none" }}>
                    {COAT_TYPES.map(c => (
                      <button key={c.value} type="button"
                        onClick={() => setNewPetCoat(newPetCoat === c.value ? "" : c.value)}
                        className="shrink-0 rounded-full px-3 py-1 text-xs font-medium transition-all"
                        style={newPetCoat === c.value
                          ? { background: "#5865F2", color: "#FFFFFF" }
                          : { background: "#F2F2F7", color: "#48484A" }}>
                        {c.label}
                      </button>
                    ))}
                  </div>
                  {/* Caractéristiques de l'animal */}
                  <textarea
                    value={newPetNotes}
                    onChange={e => setNewPetNotes(e.target.value)}
                    placeholder="Caractéristiques de l'animal (sensible aux pattes, allergies…)"
                    rows={1}
                    className="w-full rounded-xl px-3 py-2.5 text-sm resize-none focus:outline-none"
                    style={{ background: "#F2F2F7", color: "#1C1C1E", border: "none" }}
                    onFocus={(e) => setTimeout(() => e.target.scrollIntoView({ behavior: "smooth", block: "nearest" }), 300)}
                  />
                </div>
              ) : (
                <div className="space-y-2">
                  <div className="flex gap-2 flex-wrap">
                    {pets.map(p => {
                      const isSelected = selectedPets.some(sp => sp.id === p.id);
                      return (
                        <button
                          key={p.id}
                          onClick={() => {
                            if (mode === "edit") {
                              setSelectedPets(prev => prev[0]?.id === p.id ? [] : [p]);
                            } else {
                              setSelectedPets(prev =>
                                prev.some(sp => sp.id === p.id)
                                  ? prev.filter(sp => sp.id !== p.id)
                                  : [...prev, p]
                              );
                            }
                          }}
                          className="flex items-center gap-1.5 rounded-full px-3 py-1.5 text-xs font-semibold transition-all"
                          style={isSelected
                            ? { background: "#5865F2", color: "#FFFFFF" }
                            : { background: "#F2F2F7", color: "#48484A" }}
                        >
                          <PawPrint className="h-3 w-3" /> {p.name}{p.breed ? ` · ${p.breed}` : ""}
                        </button>
                      );
                    })}
                  </div>

                  {/* Mini-fiche chien — visible quand 1 chien sélectionné */}
                  {selectedPets.length === 1 && (() => {
                    const pet = selectedPets[0];
                    const COAT_NEEDS: Record<string, string[]> = {
                      court:         ["Odeurs / peaux sensibles"],
                      mi_long:       ["Nœuds / emmêlements"],
                      long:          ["Nœuds / emmêlements", "Oreilles"],
                      frisé:         ["Nœuds serrés", "Oreilles"],
                      fil_de_fer:    ["Nœuds", "Pelage dur"],
                      double_couche: ["Sous-poil abondant", "Brossage approfondi"],
                    };
                    const needs = pet.coat_type ? (COAT_NEEDS[pet.coat_type] ?? []) : [];
                    const ALERT_KEYWORDS = ["allergie", "allergique", "sensible", "nerveux", "nerveuse", "agressif", "agressive", "attention", "prudence", "morsure"];
                    const hasAlert = pet.notes ? ALERT_KEYWORDS.some(kw => pet.notes!.toLowerCase().includes(kw)) : false;
                    const lastSessionDays = pet.last_session_at
                      ? Math.floor((Date.now() - new Date(pet.last_session_at).getTime()) / (24 * 60 * 60 * 1000))
                      : null;
                    const SERVICES_MAP: Record<string, string> = {
                      toilettage_complet: "Toilettage complet", bain_coupe: "Bain + Coupe",
                      bain_seul: "Bain seul", coupe_seule: "Coupe seule", griffes: "Griffes", autre: "Autre",
                    };
                    const hasContent = pet.notes || pet.coat_type || needs.length > 0 || pet.last_session_at;
                    if (!hasContent) return null;
                    return (
                      <div className="rounded-xl px-3 py-2.5 space-y-1.5" style={{ background: "#F2F2F7" }}>
                        {/* Alert badge */}
                        {hasAlert && (
                          <div className="flex items-center gap-1.5 rounded-lg px-2 py-1" style={{ background: "#FFF3E0" }}>
                            <AlertTriangle className="h-3 w-3 shrink-0" style={{ color: "#FF9500" }} />
                            <span className="text-[11px] font-semibold" style={{ color: "#92610A" }}>Consignes importantes</span>
                          </div>
                        )}
                        {/* Coat + needs */}
                        {(pet.coat_type || needs.length > 0) && (
                          <div className="flex flex-wrap items-center gap-1.5">
                            {pet.coat_type && (
                              <span className="text-[10px] font-semibold rounded-full px-2 py-0.5" style={{ background: "#EEF0FF", color: "#5865F2" }}>
                                {COAT_TYPES.find(c => c.value === pet.coat_type)?.label ?? pet.coat_type}
                              </span>
                            )}
                            {needs.map(n => (
                              <span key={n} className="text-[10px] font-semibold rounded-full px-2 py-0.5" style={{ background: "#FFF3E0", color: "#FF9500" }}>
                                {n}
                              </span>
                            ))}
                          </div>
                        )}
                        {/* Notes */}
                        {pet.notes && (
                          <p className="text-xs" style={{ color: "#48484A" }}>📝 {pet.notes}</p>
                        )}
                        {/* Last session brief */}
                        {pet.last_session_at && (
                          <p className="text-[11px]" style={{ color: "#8E8E93" }}>
                            Dernière séance :{" "}
                            <span style={{ color: "#48484A" }}>
                              {lastSessionDays === 0 ? "aujourd'hui" : `il y a ${lastSessionDays}j`}
                              {pet.last_session_service ? ` — ${SERVICES_MAP[pet.last_session_service] ?? pet.last_session_service}` : ""}
                            </span>
                            {pet.last_session_notes && (
                              <span style={{ color: "#8E8E93" }}> · {pet.last_session_notes}</span>
                            )}
                          </p>
                        )}
                      </div>
                    );
                  })()}
                </div>
              )}
            </div>
          )}

          <div style={{ height: 1, background: "#F2F2F7" }} />

          {/* Service */}
          <div>
            <label className="block text-xs font-semibold mb-1.5" style={{ color: "#8E8E93" }}>Prestation</label>
            <div className="grid grid-cols-3 gap-1.5">
              {SERVICES.map(s => (
                <button
                  key={s.value}
                  onClick={() => setService(service === s.value ? "" : s.value)}
                  className="rounded-xl px-3 py-2 text-xs font-semibold text-left transition-all"
                  style={service === s.value
                    ? { background: "#5865F2", color: "#FFFFFF" }
                    : { background: "#F2F2F7", color: "#48484A" }}
                >
                  {s.label}
                </button>
              ))}
            </div>
          </div>

          {/* Product recommendations — shown when status is done/completed */}
          {(status === "done" || status === "completed") && allProducts.length > 0 && (
            <div>
              <label className="block text-xs font-semibold mb-1.5" style={{ color: "#8E8E93" }}>
                Produits à recommander (envoyés dans l&apos;email post-séance)
              </label>
              <div className="flex flex-wrap gap-1.5">
                {allProducts
                  .sort((a, b) => {
                    // Prioritize products matching pet's coat_type
                    const coatType = selectedPets[0]?.coat_type;
                    const aMatch = coatType && a.coat_types?.includes(coatType) ? -1 : 0;
                    const bMatch = coatType && b.coat_types?.includes(coatType) ? -1 : 0;
                    return aMatch - bMatch;
                  })
                  .map(p => {
                    const sel = selectedProductIds.includes(p.id);
                    const matches = selectedPets[0]?.coat_type && p.coat_types?.includes(selectedPets[0].coat_type);
                    return (
                      <button
                        key={p.id}
                        onClick={() => setSelectedProductIds(prev =>
                          sel ? prev.filter(id => id !== p.id) : [...prev, p.id]
                        )}
                        className="flex items-center gap-1 rounded-full px-3 py-1.5 text-xs font-medium transition-all"
                        style={sel
                          ? { background: "#5865F2", color: "#FFFFFF" }
                          : matches
                          ? { background: "#EEF0FF", color: "#5865F2", border: "1px solid #C7CCFF" }
                          : { background: "#F2F2F7", color: "#48484A" }}
                      >
                        {sel && <Check className="h-3 w-3" />}
                        {p.name}
                        {matches && !sel && <Sparkles className="h-3 w-3 inline ml-0.5" style={{ opacity: 0.6 }} />}
                      </button>
                    );
                  })}
              </div>
              {selectedPets[0]?.coat_type && (
                <p className="mt-1.5 text-[11px]" style={{ color: "#AEAEB2" }}>
                  <Sparkles className="h-3 w-3 inline mr-0.5" /> = recommandé pour pelage {selectedPets[0].coat_type}
                </p>
              )}
            </div>
          )}

          {/* Notes */}
          <div>
            <label className="block text-xs font-semibold mb-1" style={{ color: "#8E8E93" }}>Note pour la séance (optionnel)</label>
            <textarea
              value={notes}
              onChange={e => setNotes(e.target.value)}
              rows={2}
              placeholder="Demande particulière, instruction pour cette séance…"
              className="w-full rounded-xl px-3 py-2.5 text-sm resize-none focus:outline-none"
              style={{ background: "#F2F2F7", color: "#1C1C1E", border: "none" }}
            />
          </div>

          {error && (
            <div className="flex items-center gap-2 rounded-xl px-3 py-2.5" style={{ background: "#FFF5F5" }}>
              <AlertCircle className="h-4 w-4 shrink-0" style={{ color: "#FF3B30" }} />
              <span className="text-sm" style={{ color: "#FF3B30" }}>{error}</span>
            </div>
          )}
        </div>

        {/* Footer */}
        <div className="px-5 pb-5 pt-3 flex gap-2" style={{ borderTop: "1px solid #F2F2F7" }}>
          {mode === "edit" && (
            <button
              onClick={handleDelete}
              disabled={deleting}
              className="rounded-xl p-2.5 transition-colors"
              style={{ background: "#FFF5F5", color: "#FF3B30" }}
            >
              <Trash2 className="h-4 w-4" />
            </button>
          )}
          <button
            onClick={onClose}
            className="flex-1 rounded-xl py-2.5 text-sm font-semibold transition-colors"
            style={{ background: "#F2F2F7", color: "#48484A" }}
          >
            Annuler
          </button>
          <button
            onClick={handleSave}
            disabled={saving}
            className="flex-1 rounded-xl py-2.5 text-sm font-semibold text-white transition-colors flex items-center justify-center gap-2"
            style={{ background: saving ? "#AEAEB2" : "#5865F2" }}
          >
            {saving ? (
              <div className="h-4 w-4 rounded-full border-2 border-white border-t-transparent animate-spin" />
            ) : (
              <><Check className="h-4 w-4" />{mode === "new" ? "Créer" : "Enregistrer"}</>
            )}
          </button>
        </div>
      </motion.div>
    </motion.div>
  );
}
