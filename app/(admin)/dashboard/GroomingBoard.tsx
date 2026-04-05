"use client";

import { useState, useEffect, useCallback, useRef, useMemo } from "react";
import { motion } from "framer-motion";
import { listContainer, listItem } from "@/lib/motion";
import {
  Phone, Check, X, ChevronRight, Clock, Scissors,
  PawPrint, User, CalendarDays, ShoppingBag,
  AlertCircle, Camera, PackageCheck, Search, UserPlus, LogOut,
} from "lucide-react";
import { cn, formatCustomerName } from "@/lib/utils";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { getSupabaseBrowserClient } from "@/lib/supabase/client";
import {
  scoreProductsRich,
  NEED_LABELS,
  type ScoredProduct,
} from "@/lib/grooming/suggestion";

// ─── Types ────────────────────────────────────────────────────────────────────

interface Appointment {
  id: string;
  starts_at: string;
  ends_at: string;
  service: string | null;
  status: string;
  notes: string | null;
  session_photo_url: string | null;
  session_photo_before_url: string | null;
  recommended_product_ids: string[];
  price_cents: number | null;
  session_notes: string | null;
  customer: { id: string; first_name: string | null; last_name: string | null; email: string; phone: string | null; visit_count: number; points_balance: number | null } | null;
  pet: { id: string; name: string; breed: string | null; coat_type: string | null; notes: string | null; photo_url: string | null } | null;
}

interface Product {
  id: string;
  name: string;
  price_cents: number | null;
  coat_types: string[];
  trigger_needs: string[] | null;
  description: string | null;
}

// scoreProductsRich + ScoredProduct imported from @/lib/grooming/suggestion

interface CustomerSearchResult {
  id: string;
  first_name: string | null;
  last_name: string | null;
  email: string;
  visit_count: number;
  points_balance: number | null;
}

interface LoyaltyReward {
  id: string;
  name: string;
  points_cost: number;
}

interface Pet {
  id: string;
  name: string;
  breed: string | null;
  coat_type: string | null;
  notes: string | null;
}

// ─── Constants ────────────────────────────────────────────────────────────────

const SERVICES: Record<string, string> = {
  toilettage_complet: "Toilettage complet",
  bain_coupe: "Bain + Coupe",
  bain_seul: "Bain seul",
  coupe_seule: "Coupe seule",
  griffes: "Coupe griffes",
  autre: "Prestation",
};

const TRAIT_CHIPS = [
  { label: "Nœuds fréquents",    tag: "#noeuds",            need: "noeuds" },
  { label: "Taches lacrymales",  tag: "#taches_lacrymales", need: "taches_lacrymales" },
  { label: "Oreilles sales",     tag: "#oreilles",          need: "oreilles" },
  { label: "Poil terne/fragile", tag: "#poil_terne",        need: "poil_terne" },
  { label: "Peau sèche/irritée", tag: "#peau_seche",        need: "peau_seche" },
  { label: "Coussinets secs",    tag: "#coussinets_secs",   need: "coussinets_secs" },
  { label: "Odeur entre séances", tag: "#odeur",             need: "odeur" },
];

const STATUS_CONFIG: Record<string, { label: string; color: string; bg: string; dot: string }> = {
  scheduled:   { label: "Attendu",    color: "#8E8E93", bg: "#F2F2F7", dot: "#C7C7CC" },
  arrived:     { label: "Arrivé",     color: "#FF9500", bg: "#FFF3E0", dot: "#FF9500" },
  in_progress: { label: "En cours",   color: "#5865F2", bg: "#EEF0FF", dot: "#5865F2" },
  ready:       { label: "Prêt",       color: "#34C759", bg: "#E8F8EE", dot: "#34C759" },
  completed:   { label: "Terminé",    color: "#34C759", bg: "#E8F8EE", dot: "#34C759" },
  cancelled:   { label: "Annulé",     color: "#FF3B30", bg: "#FFF5F5", dot: "#FF3B30" },
  no_show:     { label: "Absent",     color: "#8E8E93", bg: "#F2F2F7", dot: "#8E8E93" },
};

// ─── Helpers ──────────────────────────────────────────────────────────────────

function fmtTime(iso: string) {
  return new Date(iso).toLocaleTimeString("fr-FR", { hour: "2-digit", minute: "2-digit", timeZone: "Europe/Paris" });
}
function fmtDuration(a: string, b: string) {
  const min = Math.round((new Date(b).getTime() - new Date(a).getTime()) / 60000);
  const h = Math.floor(min / 60); const m = min % 60;
  return h > 0 ? (m > 0 ? `${h}h${String(m).padStart(2, "0")}` : `${h}h`) : `${m}min`;
}
function isToday(iso: string) {
  const d = new Date(iso); const n = new Date();
  return d.getFullYear() === n.getFullYear() && d.getMonth() === n.getMonth() && d.getDate() === n.getDate();
}

const LOYALTY_COLORS = ["#22C55E", "#6366F1", "#F59E0B", "#EC4899", "#0EA5E9"];

function extractEmoji(name: string): { emoji: string; label: string } {
  const m = name.match(/^(\p{Emoji_Presentation}|\p{Emoji}\uFE0F)\s*/u);
  return m ? { emoji: m[1], label: name.slice(m[0].length).trim() } : { emoji: "🎁", label: name };
}

// ─── Helpers for chips / notes decoupling ─────────────────────────────────────

const TRAIT_CHIPS_NEEDS = [
  "noeuds", "taches_lacrymales", "oreilles", "poil_terne",
  "peau_seche", "coussinets_secs", "odeur",
];

function parseNeedsFromNotes(notes: string | null): Set<string> {
  if (!notes) return new Set();
  const needs = new Set<string>();
  TRAIT_CHIPS_NEEDS.forEach(need => {
    if (notes.includes(`#${need}`)) needs.add(need);
  });
  return needs;
}

function parseCleanNotes(notes: string | null): string {
  if (!notes) return "";
  return TRAIT_CHIPS_NEEDS.reduce((acc, need) => acc.replace(`#${need}`, ""), notes)
    .replace(/\s{2,}/g, " ").trim();
}

// ─── Product card with 3-state cycling ────────────────────────────────────────

function ProductCard({
  p, proposed, sold, onCycle, petName, isFirst,
}: {
  p: ScoredProduct;
  proposed: Set<string>;
  sold: Set<string>;
  onCycle: (id: string) => void;
  petName: string;
  isFirst: boolean;
}) {
  const isSold = sold.has(p.id);
  const isProposed = proposed.has(p.id);

  return (
    <div
      className="rounded-2xl p-4"
      style={{
        background: isSold ? "#E8FAF0" : isProposed ? "#EEF0FF" : "#F2F2F7",
        border: isSold ? "1.5px solid #BBF7D0" : isProposed ? "1.5px solid #C7CCFF" : "1px solid transparent",
      }}
    >
      {isFirst && (
        <div className="mb-3 rounded-xl px-3 py-2" style={{ background: "rgba(88,101,242,0.08)" }}>
          <p className="text-xs leading-relaxed italic" style={{ color: "#5865F2" }}>
            💬 "Au fait, pour {petName} j'ai quelque chose qui correspond exactement à son profil — vous voulez voir ?"
          </p>
        </div>
      )}
      <div className="mb-3">
        <p className="font-semibold text-[13px]" style={{ color: "#1C1C1E" }}>{p.name}</p>
        <div className="mt-0.5 flex flex-wrap items-center gap-2">
          {p.price_cents && (
            <span className="text-xs" style={{ color: "#8E8E93" }}>
              {(p.price_cents / 100).toFixed(2).replace(".", ",")} €
            </span>
          )}
          {p.score > 1 && p.reason && (
            <span className="rounded-full px-2 py-0.5 text-xs font-medium" style={{ background: "#FFF3E0", color: "#FF9500" }}>
              {p.reason}
            </span>
          )}
        </div>
      </div>
      <button
        onClick={() => onCycle(p.id)}
        className="w-full flex items-center justify-center gap-1.5 rounded-xl py-2 text-[12px] font-semibold transition-all"
        style={
          isSold
            ? { background: "#D1FAE5", color: "#15803D" }
            : isProposed
            ? { background: "#EEF0FF", color: "#5865F2" }
            : { background: "#FFFFFF", color: "#48484A", border: "1px solid #E5E5EA" }
        }
      >
        {isSold ? (
          <><Check className="h-3.5 w-3.5" /> Vendu ✓</>
        ) : isProposed ? (
          <><Check className="h-3.5 w-3.5" /> Proposé · Tap → Vendu</>
        ) : (
          "Proposer à la cliente →"
        )}
      </button>
    </div>
  );
}

// ─── Session recap drawer ─────────────────────────────────────────────────────

function SessionRecapDrawer({
  appointment, products, onSave, onClose,
}: {
  appointment: Appointment;
  products: Product[];
  onSave: (recommendedIds: string[], soldIds: string[], photoUrl: string | null, priceCents: number | null, sessionNotes: string) => Promise<void>;
  onClose: () => void;
}) {
  // Chips: separate Set, decoupled from notes textarea
  const [selectedNeeds, setSelectedNeeds] = useState<Set<string>>(
    parseNeedsFromNotes(appointment.session_notes)
  );
  const [proposed, setProposed] = useState<Set<string>>(
    new Set(appointment.recommended_product_ids ?? [])
  );
  const [sold, setSold] = useState<Set<string>>(new Set());
  const [photoUrl, setPhotoUrl] = useState<string | null>(appointment.session_photo_url ?? null);
  const [priceInput, setPriceInput] = useState<string>(
    appointment.price_cents ? (appointment.price_cents / 100).toFixed(2) : ""
  );
  const [sessionNotes, setSessionNotes] = useState<string>(
    parseCleanNotes(appointment.session_notes)
  );
  const [showAllProducts, setShowAllProducts] = useState(false);
  const [uploading, setUploading] = useState(false);
  const [saving, setSaving] = useState(false);
  const fileRef = useRef<HTMLInputElement>(null);
  const [showCamera, setShowCamera] = useState(false);
  const videoRef = useRef<HTMLVideoElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const streamRef = useRef<MediaStream | null>(null);

  // Fetch past sessions for scoring context
  const [pastNotes, setPastNotes] = useState<string[]>([]);
  const [lastSession, setLastSession] = useState<{ notes: string; date: string } | null>(null);

  useEffect(() => {
    if (!appointment.pet?.id) return;
    fetch(`/api/appointments?petId=${appointment.pet.id}&limit=10`)
      .then(r => r.json())
      .then((data: any[]) => {
        if (!Array.isArray(data)) return;
        const past = data.filter((a: any) => a.id !== appointment.id);
        const withNotes = past.filter((a: any) => a.session_notes);
        if (withNotes.length > 0) {
          setLastSession({ notes: withNotes[0].session_notes, date: withNotes[0].starts_at });
        }
        setPastNotes(withNotes.map((a: any) => a.session_notes as string));
      })
      .catch(() => {});
  }, [appointment.pet?.id, appointment.id]);

  // Reactive scoring: re-scores when chips change
  const allScored = useMemo(() => {
    const needsNote = [...selectedNeeds].map(n => `#${n}`).join(" ");
    const notesForScoring = [...pastNotes, needsNote].filter(Boolean);
    return scoreProductsRich(products, appointment.pet ?? {}, notesForScoring)
      .sort((a, b) => b.score - a.score);
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [selectedNeeds, pastNotes]);

  const suggested = allScored.filter(p => p.score > 1);
  const visible = showAllProducts ? suggested : suggested.slice(0, 3);

  useEffect(() => {
    if (showCamera && videoRef.current && streamRef.current) {
      videoRef.current.srcObject = streamRef.current;
      videoRef.current.play().catch(() => {});
    }
  }, [showCamera]);

  useEffect(() => {
    return () => { streamRef.current?.getTracks().forEach(t => t.stop()); };
  }, []);

  // 3-state cycle: none → proposed → sold → none
  const cycleProduct = (id: string) => {
    if (sold.has(id)) {
      setSold(prev => { const s = new Set(prev); s.delete(id); return s; });
      setProposed(prev => { const s = new Set(prev); s.delete(id); return s; });
    } else if (proposed.has(id)) {
      setSold(prev => new Set([...prev, id]));
    } else {
      setProposed(prev => new Set([...prev, id]));
    }
  };

  const handleFile = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setUploading(true);
    try {
      const fd = new FormData();
      fd.append("file", file);
      const res = await fetch("/api/admin/upload", { method: "POST", body: fd });
      if (res.ok) { const { url } = await res.json(); setPhotoUrl(url); }
    } finally { setUploading(false); e.target.value = ""; }
  };

  const startCamera = async () => {
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ video: { facingMode: { ideal: "environment" } }, audio: false });
      streamRef.current = stream; setShowCamera(true);
    } catch { fileRef.current?.click(); }
  };

  const stopCamera = () => {
    streamRef.current?.getTracks().forEach(t => t.stop());
    streamRef.current = null; setShowCamera(false);
  };

  const capturePhoto = () => {
    const video = videoRef.current; const canvas = canvasRef.current;
    if (!video || !canvas) return;
    canvas.width = video.videoWidth; canvas.height = video.videoHeight;
    canvas.getContext("2d")?.drawImage(video, 0, 0);
    stopCamera(); setUploading(true);
    canvas.toBlob(async (blob) => {
      if (!blob) { setUploading(false); return; }
      const fd = new FormData(); fd.append("file", blob, "photo.webp");
      const res = await fetch("/api/admin/upload", { method: "POST", body: fd });
      if (res.ok) { const { url } = await res.json(); setPhotoUrl(url); }
      setUploading(false);
    }, "image/webp", 0.80);
  };

  const handlePhotoClick = () => {
    const isMobile = /Mobi|Android|iPhone|iPad/i.test(navigator.userAgent);
    if (isMobile) fileRef.current?.click();
    else startCamera();
  };

  const handleSave = async () => {
    setSaving(true);
    const parsed = parseFloat(priceInput.replace(",", "."));
    const priceCents = !isNaN(parsed) && parsed > 0 ? Math.round(parsed * 100) : null;
    const needsPrefix = [...selectedNeeds].map(n => `#${n}`).join(" ");
    const savedNotes = [needsPrefix, sessionNotes].filter(Boolean).join("\n").trim();
    await onSave([...proposed], [...sold], photoUrl, priceCents, savedNotes);
    setSaving(false);
  };

  const petName = appointment.pet?.name ?? "Animal";

  return (
    <>
    {/* Camera modal (desktop) */}
    {showCamera && (
      <div className="fixed inset-0 z-[60] bg-black flex flex-col overflow-hidden">
        <div className="flex items-center justify-between p-4 shrink-0">
          <p className="text-white font-semibold text-[15px]">Prendre une photo</p>
          <button type="button" onClick={stopCamera}
            className="flex h-9 w-9 items-center justify-center rounded-full"
            style={{ background: "rgba(255,255,255,0.15)" }}>
            <X className="h-5 w-5 text-white" />
          </button>
        </div>
        <video ref={videoRef} autoPlay playsInline muted
          className="w-full object-cover" style={{ flex: "1 1 0", minHeight: 0 }} />
        <div className="shrink-0 flex justify-center items-center py-8" style={{ background: "rgba(0,0,0,0.6)" }}>
          <button type="button" onClick={capturePhoto}
            className="h-20 w-20 rounded-full border-4 border-white flex items-center justify-center"
            style={{ background: "rgba(255,255,255,0.25)" }}>
            <Camera className="h-7 w-7 text-white" />
          </button>
        </div>
      </div>
    )}
    <canvas ref={canvasRef} className="hidden" />

    <div className="fixed inset-0 z-50 flex items-end sm:items-center justify-center">
      <div className="absolute inset-0 bg-black/40" onClick={onClose} />
      <div className="relative z-10 w-full max-w-md rounded-t-3xl sm:rounded-3xl overflow-hidden"
        style={{ background: "#FFFFFF", maxHeight: "90vh" }}>

        {/* Drawer header */}
        <div className="flex items-center justify-between px-5 py-4" style={{ borderBottom: "1px solid #F2F2F7" }}>
          <div>
            <p className="font-bold text-[15px]" style={{ color: "#1C1C1E" }}>
              Compte-rendu — {petName}
            </p>
            <p className="text-[12px] mt-0.5" style={{ color: "#8E8E93" }}>
              {appointment.customer?.first_name ?? "Client"}
            </p>
          </div>
          <button onClick={onClose} className="flex h-8 w-8 items-center justify-center rounded-full"
            style={{ background: "#F2F2F7" }}>
            <X className="h-4 w-4" style={{ color: "#8E8E93" }} />
          </button>
        </div>

        <div className="overflow-y-auto p-5 space-y-4" style={{ maxHeight: "calc(90vh - 140px)" }}>

          {/* Dernière séance */}
          {lastSession && (
            <div className="rounded-2xl px-4 py-3" style={{ background: "#FFF9E6", border: "1px solid #FDE68A" }}>
              <p className="text-xs font-bold uppercase tracking-widest mb-1" style={{ color: "#92610A" }}>
                Dernière séance · {new Date(lastSession.date).toLocaleDateString("fr-FR", { day: "numeric", month: "short" })}
              </p>
              <p className="text-[12px] leading-relaxed" style={{ color: "#1C1C1E" }}>
                {parseCleanNotes(lastSession.notes)}
              </p>
            </div>
          )}

          {/* ── 1. Observations (chips, pilotent les suggestions) ── */}
          <div>
            <p className="text-xs font-semibold uppercase tracking-widest mb-1.5" style={{ color: "#8E8E93" }}>
              Observations
            </p>
            <div className="flex flex-wrap gap-1.5">
              {TRAIT_CHIPS.map(chip => {
                const active = selectedNeeds.has(chip.need);
                return (
                  <button
                    key={chip.need}
                    type="button"
                    onClick={() => setSelectedNeeds(prev => {
                      const s = new Set(prev);
                      if (s.has(chip.need)) s.delete(chip.need); else s.add(chip.need);
                      return s;
                    })}
                    className="rounded-full px-3 py-1 text-[12px] font-semibold transition-all active:scale-95"
                    style={active
                      ? { background: "#5865F2", color: "#FFFFFF" }
                      : { background: "#F2F2F7", color: "#48484A", border: "1px solid #E5E5EA" }}
                  >
                    {chip.label}
                  </button>
                );
              })}
            </div>
          </div>

          {/* ── 2. Photo après ──────────────────────────────────── */}
          <input ref={fileRef} type="file" accept="image/*" onChange={handleFile} className="sr-only" />
          {photoUrl ? (
            <div className="relative rounded-2xl overflow-hidden">
              <img src={photoUrl} alt="Photo après" className="w-full object-cover" style={{ maxHeight: 200 }} />
              <button type="button" onClick={() => setPhotoUrl(null)}
                className="absolute top-2 right-2 flex h-6 w-6 items-center justify-center rounded-full"
                style={{ background: "rgba(0,0,0,0.5)" }}>
                <X className="h-3.5 w-3.5 text-white" />
              </button>
            </div>
          ) : (
            <button type="button" onClick={handlePhotoClick} disabled={uploading}
              className="w-full flex items-center justify-center gap-2 rounded-2xl py-3"
              style={{ background: "#F2F2F7", border: "1.5px dashed #C7CCFF", color: uploading ? "#C7C7CC" : "#5865F2" }}>
              <Camera className="h-4 w-4" />
              <span className="font-semibold text-[13px]">{uploading ? "Envoi…" : "Photo après la séance"}</span>
            </button>
          )}

          {/* ── 3. Produits à proposer (max 3) ──────────────────── */}
          {products.length === 0 ? (
            <div className="text-center py-8">
              <ShoppingBag className="h-10 w-10 mx-auto mb-2" style={{ color: "#C7C7CC" }} />
              <p className="text-[13px]" style={{ color: "#8E8E93" }}>
                Aucun produit dans le catalogue.
              </p>
            </div>
          ) : suggested.length === 0 ? (
            <div className="rounded-2xl py-5 px-4 text-center" style={{ background: "#F2F2F7" }}>
              <p className="text-[13px]" style={{ color: "#8E8E93" }}>
                Cochez des observations pour voir les suggestions.
              </p>
            </div>
          ) : (
            <div className="space-y-2">
              {visible.map((p, i) => (
                <ProductCard
                  key={p.id}
                  p={p}
                  proposed={proposed}
                  sold={sold}
                  onCycle={cycleProduct}
                  petName={petName}
                  isFirst={i === 0}
                />
              ))}
              {suggested.length > 3 && (
                <button
                  onClick={() => setShowAllProducts(v => !v)}
                  className="w-full flex items-center justify-center gap-1 py-2 text-[12px] font-medium"
                  style={{ color: "#8E8E93" }}
                >
                  {showAllProducts ? "Afficher moins" : `${suggested.length - 3} autre${suggested.length - 3 > 1 ? "s" : ""} produit${suggested.length - 3 > 1 ? "s" : ""}`}
                </button>
              )}
            </div>
          )}

          {/* ── 4. Prix ─────────────────────────────────────────── */}
          <div className="flex items-center gap-3 rounded-2xl px-4 py-3" style={{ background: "#F2F2F7" }}>
            <div className="flex-1">
              <p className="text-xs font-semibold uppercase tracking-widest mb-1.5" style={{ color: "#8E8E93" }}>
                Prix de la prestation
              </p>
              <div className="flex items-center gap-1.5">
                <input
                  type="number"
                  inputMode="decimal"
                  placeholder="0.00"
                  value={priceInput}
                  onChange={e => setPriceInput(e.target.value)}
                  className="w-28 bg-transparent text-xl font-black outline-none tabular-nums"
                  style={{ color: "#1C1C1E" }}
                  step="0.50"
                  min="0"
                />
                <span className="text-xl font-black" style={{ color: "#8E8E93" }}>€</span>
              </div>
            </div>
          </div>

          {/* ── 5. Notes internes ───────────────────────────────── */}
          <div>
            <p className="text-xs font-semibold uppercase tracking-widest mb-1.5" style={{ color: "#8E8E93" }}>
              Notes internes{" "}
              <span className="normal-case font-normal" style={{ color: "#C7C7CC" }}>— optionnel</span>
            </p>
            <textarea
              value={sessionNotes}
              onChange={e => setSessionNotes(e.target.value)}
              placeholder="Shampoing utilisé, soin appliqué, comportement…"
              rows={2}
              className="w-full rounded-2xl px-4 py-3 text-[13px] resize-none focus:outline-none"
              style={{ background: "#F2F2F7", color: "#1C1C1E", border: "none" }}
            />
          </div>
        </div>

        <div className="px-5 py-4" style={{ borderTop: "1px solid #F2F2F7" }}>
          <button onClick={handleSave} disabled={saving}
            className="w-full rounded-2xl py-3.5 font-bold text-[14px] text-white transition-opacity disabled:opacity-60"
            style={{ background: "#34C759" }}>
            {saving ? "Enregistrement…" : "Confirmer — chien prêt"}
          </button>
        </div>
      </div>
    </div>
    </>
  );
}

// ─── Appointment card (list) ──────────────────────────────────────────────────

function ApptCard({ appt, selected, onClick }: { appt: Appointment; selected: boolean; onClick: () => void }) {
  const cfg = STATUS_CONFIG[appt.status] ?? STATUS_CONFIG.scheduled;
  const isDone = appt.status === "completed" || appt.status === "cancelled" || appt.status === "no_show";

  return (
    <button onClick={onClick}
      className={cn(
        "w-full flex items-center gap-3 rounded-2xl px-4 py-3 text-left transition-all",
        selected ? "ring-2 ring-[#5865F2]" : "hover:bg-[#F2F2F7]",
        isDone ? "opacity-50" : ""
      )}
      style={{ background: selected ? "#EEF0FF" : "#FFFFFF" }}>
      {/* Status dot */}
      <div className="flex flex-col items-center gap-1 shrink-0 w-12">
        <p className="font-bold tabular-nums text-[13px]" style={{ color: "#1C1C1E" }}>
          {fmtTime(appt.starts_at)}
        </p>
        <div className="h-2 w-2 rounded-full" style={{ background: cfg.dot }} />
      </div>

      {/* Info */}
      <div className="flex-1 min-w-0">
        <p className="font-semibold text-[13px] truncate" style={{ color: "#1C1C1E" }}>
          {appt.pet?.name ?? "—"} · {appt.customer ? formatCustomerName(appt.customer) : "Client inconnu"}
        </p>
        <p className="text-xs mt-0.5 truncate" style={{ color: "#8E8E93" }}>
          {SERVICES[appt.service ?? ""] ?? appt.service ?? "Prestation"} · {fmtDuration(appt.starts_at, appt.ends_at)}
        </p>
      </div>

      {/* Status chip */}
      <span className="shrink-0 rounded-full px-2 py-0.5 text-xs font-bold"
        style={{ background: cfg.bg, color: cfg.color }}>
        {cfg.label}
      </span>

      <ChevronRight className="h-4 w-4 shrink-0" style={{ color: "#C7C7CC" }} />
    </button>
  );
}

// ─── Detail panel ─────────────────────────────────────────────────────────────

function DetailPanel({
  appt, products, loyaltyRewards, onStatusChange, onClose, onOpenRecap, onPhotoBefore, loyaltyMode = "points",
}: {
  appt: Appointment;
  products: Product[];
  loyaltyRewards: LoyaltyReward[];
  onStatusChange: (status: string) => Promise<void>;
  onClose: () => void;
  onOpenRecap: () => void;
  onPhotoBefore: (url: string | null) => Promise<void>;
  loyaltyMode?: "visits" | "points";
}) {
  const router = useRouter();
  const [loading, setLoading] = useState(false);
  const [photoUploading, setPhotoUploading] = useState(false);
  const [showCam, setShowCam] = useState(false);
  const fileBeforeRef = useRef<HTMLInputElement>(null);
  const videoBeforeRef = useRef<HTMLVideoElement>(null);
  const canvasBeforeRef = useRef<HTMLCanvasElement>(null);
  const streamBeforeRef = useRef<MediaStream | null>(null);

  useEffect(() => {
    if (showCam && videoBeforeRef.current && streamBeforeRef.current) {
      videoBeforeRef.current.srcObject = streamBeforeRef.current;
      videoBeforeRef.current.play().catch(() => {});
    }
  }, [showCam]);

  useEffect(() => {
    return () => { streamBeforeRef.current?.getTracks().forEach(t => t.stop()); };
  }, []);

  const handleBeforeFile = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setPhotoUploading(true);
    try {
      const fd = new FormData(); fd.append("file", file);
      const res = await fetch("/api/admin/upload", { method: "POST", body: fd });
      if (res.ok) { const { url } = await res.json(); await onPhotoBefore(url); }
    } finally { setPhotoUploading(false); e.target.value = ""; }
  };

  const startBeforeCam = async () => {
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ video: { facingMode: { ideal: "environment" } }, audio: false });
      streamBeforeRef.current = stream; setShowCam(true);
    } catch { fileBeforeRef.current?.click(); }
  };

  const stopBeforeCam = () => {
    streamBeforeRef.current?.getTracks().forEach(t => t.stop());
    streamBeforeRef.current = null; setShowCam(false);
  };

  const captureBeforePhoto = () => {
    const video = videoBeforeRef.current; const canvas = canvasBeforeRef.current;
    if (!video || !canvas) return;
    canvas.width = video.videoWidth; canvas.height = video.videoHeight;
    canvas.getContext("2d")?.drawImage(video, 0, 0);
    stopBeforeCam(); setPhotoUploading(true);
    canvas.toBlob(async (blob) => {
      if (!blob) { setPhotoUploading(false); return; }
      const fd = new FormData(); fd.append("file", blob, "avant.webp");
      const res = await fetch("/api/admin/upload", { method: "POST", body: fd });
      if (res.ok) { const { url } = await res.json(); await onPhotoBefore(url); }
      setPhotoUploading(false);
    }, "image/webp", 0.80);
  };

  const handleBeforeClick = () => {
    const isMobile = /Mobi|Android|iPhone|iPad/i.test(navigator.userAgent);
    if (isMobile) fileBeforeRef.current?.click();
    else startBeforeCam();
  };

  const act = async (status: string) => {
    setLoading(true);
    await onStatusChange(status);
    setLoading(false);
  };

  const cfg = STATUS_CONFIG[appt.status] ?? STATUS_CONFIG.scheduled;
  const recommended = products.filter(p => appt.recommended_product_ids?.includes(p.id));

  return (
    <>
    {/* Camera modal (photo avant) */}
    {showCam && (
      <div className="fixed inset-0 z-[60] bg-black flex flex-col overflow-hidden">
        <div className="flex items-center justify-between p-4 shrink-0">
          <p className="text-white font-semibold text-[15px]">Photo avant la séance</p>
          <button type="button" onClick={stopBeforeCam}
            className="flex h-9 w-9 items-center justify-center rounded-full"
            style={{ background: "rgba(255,255,255,0.15)" }}>
            <X className="h-5 w-5 text-white" />
          </button>
        </div>
        <video ref={videoBeforeRef} autoPlay playsInline muted
          className="w-full object-cover" style={{ flex: "1 1 0", minHeight: 0 }} />
        <div className="shrink-0 flex justify-center items-center py-8" style={{ background: "rgba(0,0,0,0.6)" }}>
          <button type="button" onClick={captureBeforePhoto}
            className="h-20 w-20 rounded-full border-4 border-white flex items-center justify-center"
            style={{ background: "rgba(255,255,255,0.25)" }}>
            <Camera className="h-7 w-7 text-white" />
          </button>
        </div>
      </div>
    )}
    <canvas ref={canvasBeforeRef} className="hidden" />
    <input ref={fileBeforeRef} type="file" accept="image/*" onChange={handleBeforeFile} className="sr-only" />

    <div className="flex flex-col h-full overflow-y-auto">
      {/* Header */}
      <div className="flex items-center gap-3 px-5 pt-5 pb-4" style={{ borderBottom: "1px solid #F2F2F7" }}>
        <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-2xl"
          style={{ background: "#EEF0FF" }}>
          <PawPrint className="h-5 w-5" style={{ color: "#5865F2" }} />
        </div>
        <div className="flex-1 min-w-0">
          <p className="font-bold text-[16px] truncate" style={{ color: "#1C1C1E" }}>
            {appt.pet?.name ?? "Animal"} · {appt.customer ? formatCustomerName(appt.customer) : "Client inconnu"}
          </p>
          <p className="text-[12px] mt-0.5" style={{ color: "#8E8E93" }}>
            {fmtTime(appt.starts_at)} — {fmtTime(appt.ends_at)} · {SERVICES[appt.service ?? ""] ?? appt.service ?? "Prestation"}
          </p>
          {appt.customer && (
            <Link href={`/admin/customers/${appt.customer.id}`} className="text-[12px] font-medium" style={{ color: "#5865F2" }}>
              Voir la fiche complète →
            </Link>
          )}
        </div>
        <span className="shrink-0 rounded-full px-2.5 py-1 text-xs font-bold"
          style={{ background: cfg.bg, color: cfg.color }}>
          {cfg.label}
        </span>
        <button onClick={onClose} className="md:hidden flex h-8 w-8 shrink-0 items-center justify-center rounded-full"
          style={{ background: "#F2F2F7" }}>
          <X className="h-4 w-4" style={{ color: "#8E8E93" }} />
        </button>
      </div>

      <div className="flex-1 p-5 space-y-4">
        {/* Dog info */}
        {appt.pet && (
          <div className="rounded-2xl p-4 space-y-1.5" style={{ background: "#F2F2F7" }}>
            <div className="flex items-start gap-3 mb-2">
              {appt.pet.photo_url && (
                <img
                  src={appt.pet.photo_url}
                  alt={appt.pet.name}
                  className="h-16 w-16 shrink-0 rounded-xl object-cover"
                />
              )}
              <div className="flex-1 min-w-0">
                <p className="text-xs font-bold uppercase tracking-widest mb-1.5" style={{ color: "#8E8E93" }}>Chien</p>
                {appt.pet.breed && (
                  <p className="text-[13px]" style={{ color: "#1C1C1E" }}>
                    <span style={{ color: "#8E8E93" }}>Race : </span>{appt.pet.breed}
                  </p>
                )}
                {appt.pet.coat_type && (
                  <p className="text-[13px]" style={{ color: "#1C1C1E" }}>
                    <span style={{ color: "#8E8E93" }}>Pelage : </span>{appt.pet.coat_type}
                  </p>
                )}
              </div>
            </div>
            {appt.pet.notes && (
              <div className="rounded-xl px-3 py-2" style={{ background: "#FF950015", border: "1px solid #FF950030" }}>
                <p className="text-xs font-bold uppercase tracking-widest mb-0.5" style={{ color: "#C06A00" }}>Caractéristiques</p>
                <p className="text-[13px]" style={{ color: "#48484A" }}>{appt.pet.notes}</p>
              </div>
            )}
          </div>
        )}

        {/* Notes RDV */}
        {appt.notes && (
          <div className="rounded-2xl p-4" style={{ background: "#FFFBEB", border: "1px solid #FDE68A" }}>
            <p className="text-xs font-bold uppercase tracking-widest mb-1" style={{ color: "#92610A" }}>Note pour la séance</p>
            <p className="text-[13px]" style={{ color: "#92610A" }}>{appt.notes}</p>
          </div>
        )}

        {/* Points fidélité */}
        {appt.customer && loyaltyRewards.length > 0 && (
          <div className="rounded-2xl overflow-hidden" style={{ background: "linear-gradient(145deg, #0B1120, #0F1B2E)" }}>
            <div className="px-4 py-3 space-y-2">
              <div className="flex items-center justify-between">
                <p className="text-xs font-bold uppercase tracking-widest" style={{ color: "rgba(255,255,255,0.35)" }}>{loyaltyMode === "visits" ? "Visites fidélité" : "Points fidélité"}</p>
                <span className="font-black tabular-nums" style={{ color: "#FBBF24", fontSize: 20, letterSpacing: "-0.04em" }}>
                  {appt.customer.points_balance ?? 0}
                  <span className="text-xs font-semibold ml-1" style={{ color: "rgba(255,255,255,0.3)" }}>{loyaltyMode === "visits" ? "vis." : "pts"}</span>
                </span>
              </div>
              {loyaltyRewards.map((r, i) => {
                const bal = appt.customer?.points_balance ?? 0;
                const unlocked = bal >= r.points_cost;
                const pct = Math.min(100, Math.round((bal / r.points_cost) * 100));
                const { emoji, label } = extractEmoji(r.name);
                const color = LOYALTY_COLORS[i % LOYALTY_COLORS.length];
                return (
                  <div key={r.id} className="flex items-center gap-2.5">
                    <span className="text-sm shrink-0">{emoji}</span>
                    <div className="flex-1 min-w-0">
                      <p className="text-xs font-semibold truncate" style={{ color: unlocked ? "#4ADE80" : "#CBD5E1" }}>{label}</p>
                      {!unlocked && (
                        <div className="mt-0.5 h-1 w-full rounded-full overflow-hidden" style={{ background: "rgba(255,255,255,0.08)" }}>
                          <div className="h-full rounded-full" style={{ width: `${pct}%`, background: color }} />
                        </div>
                      )}
                    </div>
                    {unlocked
                      ? <span className="text-xs font-bold shrink-0" style={{ color: "#4ADE80" }}>✓</span>
                      : <span className="text-[11px] font-bold tabular-nums shrink-0" style={{ color: "#818CF8" }}>-{r.points_cost - bal}</span>
                    }
                  </div>
                );
              })}
            </div>
          </div>
        )}

        {/* Produits recommandés (si séance terminée) */}
        {recommended.length > 0 && (
          <div className="space-y-2">
            <p className="text-xs font-bold uppercase tracking-widest" style={{ color: "#8E8E93" }}>
              Produits recommandés
            </p>
            {recommended.map(p => (
              <div key={p.id} className="flex items-center gap-3 rounded-2xl px-4 py-3"
                style={{ background: "#EEF0FF" }}>
                <PackageCheck className="h-4 w-4 shrink-0" style={{ color: "#5865F2" }} />
                <p className="flex-1 text-[13px] font-semibold" style={{ color: "#1C1C1E" }}>{p.name}</p>
                {p.price_cents && (
                  <p className="text-[12px] font-bold" style={{ color: "#5865F2" }}>
                    {(p.price_cents / 100).toFixed(2).replace(".", ",")} €
                  </p>
                )}
              </div>
            ))}
          </div>
        )}

        {/* Client phone / call button */}
        {appt.status === "ready" && appt.customer && (
          <div className="rounded-2xl p-4" style={{ background: "#E8F8EE", border: "1px solid #A8E6BC" }}>
            <p className="text-[12px] font-semibold mb-2" style={{ color: "#1A7F3C" }}>
              {appt.pet?.name ?? "Le chien"} est prêt — prévenez {appt.customer.first_name ?? "le client"}
            </p>
            <a href={`tel:${appt.customer.phone ?? ""}`}
              className="flex items-center gap-2 rounded-xl px-4 py-2.5 font-bold text-[13px] text-white"
              style={{ background: "#34C759" }}>
              <Phone className="h-4 w-4" />
              Appeler {appt.customer.first_name ?? formatCustomerName(appt.customer)}
            </a>
          </div>
        )}
      </div>

      {/* Actions */}
      {appt.status !== "completed" && appt.status !== "cancelled" && appt.status !== "no_show" && (
        <div className="p-5 space-y-2.5" style={{ borderTop: "1px solid #F2F2F7" }}>
          {(appt.status === "scheduled" || appt.status === "arrived") && (
            <button onClick={() => act("in_progress")} disabled={loading}
              className="w-full rounded-2xl py-3.5 font-bold text-[14px] text-white disabled:opacity-60"
              style={{ background: "#5865F2" }}>
              {loading ? "…" : "Démarrer la séance"}
            </button>
          )}
          {appt.status === "in_progress" && (
            <>
              {/* Photo avant */}
              {appt.session_photo_before_url ? (
                <div className="relative rounded-2xl overflow-hidden">
                  <img src={appt.session_photo_before_url} alt="Photo avant" className="w-full object-cover" style={{ maxHeight: 120 }} />
                  <div className="absolute top-2 left-2 rounded-full px-2 py-0.5 text-xs font-bold" style={{ background: "rgba(0,0,0,0.55)", color: "#fff" }}>
                    Avant ✓
                  </div>
                  <button type="button" onClick={() => onPhotoBefore(null)}
                    className="absolute top-2 right-2 flex h-6 w-6 items-center justify-center rounded-full"
                    style={{ background: "rgba(0,0,0,0.5)" }}>
                    <X className="h-3 w-3 text-white" />
                  </button>
                </div>
              ) : (
                <button type="button" onClick={handleBeforeClick} disabled={photoUploading}
                  className="w-full flex items-center justify-center gap-2 rounded-2xl py-3"
                  style={{ background: "#F2F2F7", border: "1.5px dashed #C7C7CC", color: photoUploading ? "#C7C7CC" : "#48484A" }}>
                  <Camera className="h-4 w-4" />
                  <span className="font-semibold text-[13px]">{photoUploading ? "Envoi…" : "Photo avant la séance"}</span>
                </button>
              )}
              <button onClick={onOpenRecap}
                className="w-full rounded-2xl py-3.5 font-bold text-[14px] text-white"
                style={{ background: "#34C759" }}>
                <Camera className="inline h-4 w-4 mr-2" />
                Chien prêt — compte-rendu
              </button>
            </>
          )}
          {appt.status === "ready" && (
            <>
              <button onClick={() => act("completed")} disabled={loading}
                className="w-full rounded-2xl py-3.5 font-bold text-[14px] text-white disabled:opacity-60"
                style={{ background: "#5865F2" }}>
                {loading ? "…" : "Terminer — client récupère"}
              </button>
              <button
                onClick={onOpenRecap}
                className="w-full rounded-2xl py-3 font-semibold text-[13px]"
                style={{ background: "#F2F2F7", color: "#1C1C1E" }}>
                <Camera className="inline h-4 w-4 mr-1.5" style={{ color: "#8E8E93" }} />
                Modifier le compte-rendu / photo
              </button>
              <button
                onClick={() => {
                  sessionStorage.setItem("agenda_prefill", JSON.stringify({
                    customerId: appt.customer?.id,
                    customerName: appt.customer ? formatCustomerName(appt.customer) : "",
                    petId: appt.pet?.id ?? null,
                    petName: appt.pet?.name ?? null,
                  }));
                  router.push("/admin/agenda");
                }}
                className="w-full rounded-2xl py-3 font-semibold text-[13px]"
                style={{ background: "#F2F2F7", color: "#5865F2" }}>
                <CalendarDays className="inline h-4 w-4 mr-1.5" />
                Reprendre un rendez-vous
              </button>
            </>
          )}
          {(appt.status === "scheduled" || appt.status === "arrived") && (
            <button
              onClick={() => act("cancelled")}
              disabled={loading}
              className="w-full rounded-xl py-2.5 text-[12px] font-medium disabled:opacity-60"
              style={{ color: "#FF3B30" }}>
              Annuler ce rendez-vous
            </button>
          )}
        </div>
      )}

      {/* Completed state */}
      {appt.status === "completed" && (
        <div className="p-5 space-y-2.5" style={{ borderTop: "1px solid #F2F2F7" }}>
          <div className="flex items-center gap-2 text-[13px]" style={{ color: "#34C759" }}>
            <Check className="h-4 w-4" /> Passage validé
          </div>
          <button
            onClick={() => {
              sessionStorage.setItem("agenda_prefill", JSON.stringify({
                customerId: appt.customer?.id,
                customerName: appt.customer ? formatCustomerName(appt.customer) : "",
                petId: appt.pet?.id ?? null,
                petName: appt.pet?.name ?? null,
              }));
              router.push("/admin/agenda");
            }}
            className="w-full rounded-2xl py-3 font-semibold text-[13px]"
            style={{ background: "#EEF0FF", color: "#5865F2" }}>
            <CalendarDays className="inline h-4 w-4 mr-1.5" />
            Reprendre un rendez-vous
          </button>
        </div>
      )}
    </div>
    </>
  );
}

// ─── Customer panel (from search) ─────────────────────────────────────────────

function CustomerPanel({
  customer, pets, loyaltyRewards, onClose, loyaltyMode = "points",
}: {
  customer: CustomerSearchResult;
  pets: Pet[];
  loyaltyRewards: LoyaltyReward[];
  onClose: () => void;
  loyaltyMode?: "visits" | "points";
}) {
  const router = useRouter();
  const fullName = formatCustomerName(customer);

  const goNewAppt = (pet?: Pet) => {
    sessionStorage.setItem("agenda_prefill", JSON.stringify({
      customerId: customer.id,
      customerName: fullName,
      petId: pet?.id ?? null,
      petName: pet?.name ?? null,
    }));
    router.push("/admin/agenda");
  };

  return (
    <div className="flex flex-col h-full overflow-y-auto">
      {/* Header */}
      <div className="flex items-center gap-3 px-5 pt-5 pb-4" style={{ borderBottom: "1px solid #F2F2F7" }}>
        <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-2xl" style={{ background: "#F2F2F7" }}>
          <User className="h-5 w-5" style={{ color: "#8E8E93" }} />
        </div>
        <div className="flex-1 min-w-0">
          <p className="font-bold text-[16px] truncate" style={{ color: "#1C1C1E" }}>{fullName}</p>
          <p className="text-[12px] mt-0.5 truncate" style={{ color: "#8E8E93" }}>{customer.email}</p>
        </div>
        <button onClick={onClose} className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full" style={{ background: "#F2F2F7" }}>
          <X className="h-4 w-4" style={{ color: "#8E8E93" }} />
        </button>
      </div>

      <div className="flex-1 p-5 space-y-4">
        {/* Points fidélité */}
        {loyaltyRewards.length > 0 && (
          <div className="rounded-2xl overflow-hidden" style={{ background: "linear-gradient(145deg, #0B1120, #0F1B2E)" }}>
            <div className="px-4 py-3 space-y-2">
              <div className="flex items-center justify-between">
                <p className="text-xs font-bold uppercase tracking-widest" style={{ color: "rgba(255,255,255,0.35)" }}>Points fidélité</p>
                <span className="font-black tabular-nums" style={{ color: "#FBBF24", fontSize: 20, letterSpacing: "-0.04em" }}>
                  {customer.points_balance ?? 0}
                  <span className="text-xs font-semibold ml-1" style={{ color: "rgba(255,255,255,0.3)" }}>pts</span>
                </span>
              </div>
              {loyaltyRewards.map((r, i) => {
                const bal = customer.points_balance ?? 0;
                const unlocked = bal >= r.points_cost;
                const pct = Math.min(100, Math.round((bal / r.points_cost) * 100));
                const { emoji, label } = extractEmoji(r.name);
                const color = LOYALTY_COLORS[i % LOYALTY_COLORS.length];
                return (
                  <div key={r.id} className="flex items-center gap-2.5">
                    <span className="text-sm shrink-0">{emoji}</span>
                    <div className="flex-1 min-w-0">
                      <p className="text-xs font-semibold truncate" style={{ color: unlocked ? "#4ADE80" : "#CBD5E1" }}>{label}</p>
                      {!unlocked && (
                        <div className="mt-0.5 h-1 w-full rounded-full overflow-hidden" style={{ background: "rgba(255,255,255,0.08)" }}>
                          <div className="h-full rounded-full" style={{ width: `${pct}%`, background: color }} />
                        </div>
                      )}
                    </div>
                    {unlocked
                      ? <span className="text-xs font-bold shrink-0" style={{ color: "#4ADE80" }}>✓</span>
                      : <span className="text-[11px] font-bold tabular-nums shrink-0" style={{ color: "#818CF8" }}>-{r.points_cost - bal}</span>
                    }
                  </div>
                );
              })}
            </div>
          </div>
        )}

        {/* Animaux */}
        {pets.length > 0 && (
          <div className="space-y-2">
            <p className="text-xs font-bold uppercase tracking-widest px-1" style={{ color: "#8E8E93" }}>
              Animaux
            </p>
            {pets.map(pet => (
              <div key={pet.id} className="rounded-2xl p-4" style={{ background: "#F2F2F7" }}>
                <div className="flex items-center justify-between mb-1">
                  <p className="font-bold text-[14px]" style={{ color: "#1C1C1E" }}>{pet.name}</p>
                  <button
                    onClick={() => goNewAppt(pet)}
                    className="flex items-center gap-1.5 rounded-xl px-3 py-1.5 text-xs font-bold text-white"
                    style={{ background: "#5865F2" }}
                  >
                    <CalendarDays className="h-3 w-3" />
                    Nouveau RDV
                  </button>
                </div>
                {pet.breed && <p className="text-[12px]" style={{ color: "#8E8E93" }}>Race : {pet.breed}</p>}
                {pet.coat_type && <p className="text-[12px]" style={{ color: "#8E8E93" }}>Pelage : {pet.coat_type}</p>}
                {pet.notes && <p className="text-[12px] italic mt-1" style={{ color: "#48484A" }}>"{pet.notes}"</p>}
              </div>
            ))}
          </div>
        )}

        {pets.length === 0 && (
          <div className="rounded-2xl p-4 text-center" style={{ background: "#F2F2F7" }}>
            <PawPrint className="h-8 w-8 mx-auto mb-2" style={{ color: "#C7C7CC" }} />
            <p className="text-[13px]" style={{ color: "#8E8E93" }}>Aucun animal enregistré</p>
          </div>
        )}
      </div>

      {/* Nouveau RDV sans animal */}
      <div className="p-5" style={{ borderTop: "1px solid #F2F2F7" }}>
        <button
          onClick={() => goNewAppt()}
          className="w-full rounded-2xl py-3.5 font-bold text-[14px] text-white"
          style={{ background: "#5865F2" }}
        >
          <CalendarDays className="inline h-4 w-4 mr-2" />
          Prendre un rendez-vous
        </button>
      </div>
    </div>
  );
}

// ─── Main GroomingBoard ───────────────────────────────────────────────────────

export interface GroomingKpis {
  caFormatted: string;
  caDiff: string;
  caTrend: "up" | "down" | "neutral";
  rdvThisMonth: number;
  rdvDiff: string;
  rdvTrend: "up" | "down" | "neutral";
  rdvThisWeek: number;
  newCustomers: number;
  churnCount: number;
  churnCustomers: { id: string; first_name: string; last_name: string; days_absent: number }[];
}

interface GroomingBoardProps {
  shopId: string;
  rewardThreshold: number;
  endowedBonus?: number;
  kpis?: GroomingKpis;
  loyaltyMode?: "visits" | "points";
}

export function GroomingBoard({ shopId, rewardThreshold, endowedBonus = 0, kpis, loyaltyMode = "points" }: GroomingBoardProps) {
  const [appointments, setAppointments] = useState<Appointment[]>([]);
  const [products, setProducts] = useState<Product[]>([]);
  const [loyaltyRewards, setLoyaltyRewards] = useState<LoyaltyReward[]>([]);
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);
  const [actionError, setActionError] = useState<string | null>(null);
  const [recapApptId, setRecapApptId] = useState<string | null>(null);

  // Recherche client
  const [searchQuery, setSearchQuery] = useState("");
  const [searchResults, setSearchResults] = useState<CustomerSearchResult[]>([]);
  const [searchOpen, setSearchOpen] = useState(false);
  const [selectedCustomer, setSelectedCustomer] = useState<CustomerSearchResult | null>(null);
  const [customerPets, setCustomerPets] = useState<Pet[]>([]);
  const searchRef = useRef<HTMLDivElement>(null);

  const router = useRouter();

  const handleLogout = async () => {
    const supabase = getSupabaseBrowserClient();
    await supabase.auth.signOut();
    await fetch("/api/auth/select-shop", { method: "DELETE" });
    router.push("/login");
  };

  // Load today's appointments + products
  const load = useCallback(async () => {
    const today = new Date();
    const from = new Date(today.getFullYear(), today.getMonth(), today.getDate()).toISOString();
    const to   = new Date(today.getFullYear(), today.getMonth(), today.getDate(), 23, 59, 59).toISOString();

    const [apptRes, prodRes, rewardsRes] = await Promise.all([
      fetch(`/api/appointments?from=${from}&to=${to}`),
      fetch("/api/products"),
      fetch("/api/admin/loyalty/rewards"),
    ]);

    if (apptRes.ok) setAppointments(await apptRes.json());
    if (prodRes.ok) setProducts(await prodRes.json());
    if (rewardsRes.ok) setLoyaltyRewards(await rewardsRes.json());
    setLoading(false);
  }, []);

  useEffect(() => { load(); }, [load]);

  // Debounce recherche client
  useEffect(() => {
    if (searchQuery.length < 2) { setSearchResults([]); setSearchOpen(false); return; }
    const t = setTimeout(async () => {
      const res = await fetch(`/api/customers/search?q=${encodeURIComponent(searchQuery)}`);
      if (res.ok) { setSearchResults(await res.json()); setSearchOpen(true); }
    }, 250);
    return () => clearTimeout(t);
  }, [searchQuery]);

  // Fermer dropdown si clic dehors
  useEffect(() => {
    const handler = (e: MouseEvent) => {
      if (searchRef.current && !searchRef.current.contains(e.target as Node)) setSearchOpen(false);
    };
    document.addEventListener("mousedown", handler);
    return () => document.removeEventListener("mousedown", handler);
  }, []);

  const selectCustomer = async (c: CustomerSearchResult) => {
    setSelectedCustomer(c);
    setSelectedId(null);
    setSearchQuery("");
    setSearchOpen(false);
    const res = await fetch(`/api/pets?customerId=${c.id}`);
    if (res.ok) setCustomerPets(await res.json());
    else setCustomerPets([]);
  };

  const selected = appointments.find(a => a.id === selectedId) ?? null;

  // Status change
  const handleStatusChange = async (status: string) => {
    if (!selectedId) return;
    setActionError(null);
    const res = await fetch(`/api/appointments/${selectedId}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ status }),
    });
    if (res.ok) {
      const updated: Appointment = await res.json();
      setAppointments(prev => prev.map(a => a.id === selectedId ? { ...a, ...updated } : a));
    } else {
      const body = await res.json().catch(() => ({}));
      setActionError(body.error ?? `Erreur ${res.status}`);
    }
  };

  const handleRecapSave = async (
    recommendedIds: string[],
    soldIds: string[],
    photoUrl: string | null,
    priceCents: number | null,
    sessionNotes: string,
  ) => {
    if (!recapApptId) return;
    const res = await fetch(`/api/appointments/${recapApptId}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        status: "ready",
        recommendedProductIds: recommendedIds,
        soldProductIds: soldIds,
        sessionPhotoUrl: photoUrl,
        priceCents,
        sessionNotes,
      }),
    });
    if (res.ok) {
      const updated: Appointment = await res.json();
      setAppointments(prev => prev.map(a => a.id === recapApptId ? { ...a, ...updated } : a));
    }
    setRecapApptId(null);
  };

  const handlePhotoBeforeSave = async (url: string | null) => {
    if (!selectedId) return;
    const res = await fetch(`/api/appointments/${selectedId}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ sessionPhotoBeforeUrl: url }),
    });
    if (res.ok) {
      const updated: Appointment = await res.json();
      setAppointments(prev => prev.map(a => a.id === selectedId ? { ...a, ...updated } : a));
    }
  };

  // Stats
  const total     = appointments.length;
  const done      = appointments.filter(a => a.status === "completed").length;
  const inProg    = appointments.filter(a => a.status === "in_progress").length;
  const waiting   = appointments.filter(a => a.status === "ready").length;

  // Active (non terminal) appointments first
  const sorted = [...appointments].sort((a, b) => {
    const order = ["in_progress", "ready", "arrived", "scheduled", "completed", "cancelled", "no_show"];
    const ai = order.indexOf(a.status); const bi = order.indexOf(b.status);
    if (ai !== bi) return ai - bi;
    return new Date(a.starts_at).getTime() - new Date(b.starts_at).getTime();
  });

  const today = new Date().toLocaleDateString("fr-FR", { weekday: "long", day: "numeric", month: "long" });

  return (
    <motion.div
      className="h-full flex flex-col -mx-6 -my-8 min-[900px]:mx-0 min-[900px]:my-0"
      initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.3, ease: [0.16, 1, 0.3, 1] }}
    >
      {/* Header */}
      <div className="shrink-0 px-5 pt-5 pb-4" style={{ borderBottom: "1px solid #E5E5EA", background: "#FFFFFF" }}>
        <div className="flex items-center justify-between gap-4 mb-3">
          <div>
            <h1 className="font-black text-[18px] capitalize" style={{ color: "#1C1C1E" }}>{today}</h1>
            <p className="text-[12px] mt-0.5" style={{ color: "#8E8E93" }}>
              {total} RDV · {done} terminés
              {inProg > 0 && ` · ${inProg} en cours`}
              {waiting > 0 && ` · ${waiting} prêt${waiting > 1 ? "s" : ""}`}
            </p>
          </div>
          <div className="flex items-center gap-2 shrink-0">
            <button
              onClick={() => router.push("/admin/agenda")}
              className="flex items-center gap-1.5 rounded-xl px-3 py-2 text-[12px] font-semibold"
              style={{ background: "#EEF0FF", color: "#5865F2" }}>
              <CalendarDays className="h-4 w-4" />
              Agenda
            </button>
            <button
              onClick={handleLogout}
              className="flex h-8 w-8 items-center justify-center rounded-xl transition-colors hover:bg-[#F2F2F7]"
              style={{ color: "#AEAEB2" }}
              title="Déconnexion"
            >
              <LogOut className="h-4 w-4" />
            </button>
          </div>
        </div>

        {/* Barre de recherche client */}
        <div ref={searchRef} className="relative">
          <div className="flex items-center gap-2 rounded-2xl px-3 py-2.5" style={{ background: "#F2F2F7" }}>
            <Search className="h-4 w-4 shrink-0" style={{ color: "#8E8E93" }} />
            <input
              type="text"
              placeholder="Rechercher un client…"
              value={searchQuery}
              onChange={e => setSearchQuery(e.target.value)}
              className="flex-1 bg-transparent text-[13px] outline-none"
              style={{ color: "#1C1C1E" }}
            />
            {searchQuery && (
              <button onClick={() => { setSearchQuery(""); setSearchOpen(false); }}>
                <X className="h-4 w-4" style={{ color: "#8E8E93" }} />
              </button>
            )}
          </div>
          {searchOpen && searchResults.length > 0 && (
            <div className="absolute left-0 right-0 top-full mt-1 z-20 rounded-2xl overflow-hidden shadow-lg"
              style={{ background: "#FFFFFF", border: "1px solid #E5E5EA" }}>
              {searchResults.map(c => (
                <button key={c.id} onClick={() => selectCustomer(c)}
                  className="w-full flex items-center gap-3 px-4 py-3 text-left hover:bg-[#F2F2F7] transition-colors">
                  <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full" style={{ background: "#EEF0FF" }}>
                    <User className="h-4 w-4" style={{ color: "#5865F2" }} />
                  </div>
                  <div className="flex-1 min-w-0">
                    <p className="font-semibold text-[13px] truncate" style={{ color: "#1C1C1E" }}>
                      {formatCustomerName(c)}
                    </p>
                    <p className="text-xs truncate" style={{ color: "#8E8E93" }}>{c.email}</p>
                  </div>
                  <span className="text-xs font-semibold shrink-0" style={{ color: "#5865F2" }}>
                    {c.visit_count} passage{c.visit_count > 1 ? "s" : ""}
                  </span>
                </button>
              ))}
            </div>
          )}
          {searchOpen && searchResults.length === 0 && searchQuery.length >= 2 && (
            <div className="absolute left-0 right-0 top-full mt-1 z-20 rounded-2xl px-4 py-3 shadow-lg"
              style={{ background: "#FFFFFF", border: "1px solid #E5E5EA" }}>
              <p className="text-[13px]" style={{ color: "#8E8E93" }}>Aucun client trouvé</p>
            </div>
          )}
        </div>

        {/* Churn signal banner */}
        {kpis && kpis.churnCount > 0 && (
          <Link
            href="/admin/customers"
            className="mt-3 flex items-center gap-2 rounded-xl px-3 py-2 text-[12px] font-medium transition-all hover:opacity-80"
            style={{ background: "#FFF3E0", color: "#C05621" }}
          >
            <AlertCircle className="h-3.5 w-3.5 shrink-0" />
            <span>
              {kpis.churnCount} cliente{kpis.churnCount > 1 ? "s" : ""} sans RDV depuis 8+ semaines
            </span>
            <ChevronRight className="h-3.5 w-3.5 ml-auto shrink-0" />
          </Link>
        )}
      </div>

      {/* Body */}
      <div className="flex-1 flex overflow-hidden min-[900px]:flex-row flex-col">

        {/* Left — appointment list */}
        <div className={cn(
          "min-[900px]:w-[380px] min-[900px]:shrink-0 overflow-y-auto",
          selected ? "hidden min-[900px]:block" : "flex-1"
        )} style={{ background: "#F2F2F7", borderRight: "1px solid #E5E5EA" }}>
          <motion.div
            variants={listContainer}
            initial="hidden"
            animate="show"
            className="p-3 space-y-1.5"
          >
            {loading && (
              <div className="py-12 text-center">
                <div className="h-5 w-5 mx-auto animate-spin rounded-full border-2 border-[#5865F2] border-t-transparent" />
              </div>
            )}
            {!loading && sorted.length === 0 && (
              <div className="py-12 text-center">
                <Scissors className="h-10 w-10 mx-auto mb-3" style={{ color: "#C7C7CC" }} />
                <p className="text-[13px] font-semibold" style={{ color: "#8E8E93" }}>Aucun RDV aujourd'hui</p>
                <button onClick={() => router.push("/admin/agenda")}
                  className="mt-3 rounded-xl px-4 py-2 text-[12px] font-semibold"
                  style={{ background: "#EEF0FF", color: "#5865F2" }}>
                  Aller à l'agenda
                </button>
              </div>
            )}
            {!loading && sorted.map(a => (
              <motion.div key={a.id} variants={listItem}>
                <ApptCard appt={a} selected={a.id === selectedId}
                  onClick={() => { setSelectedCustomer(null); setSelectedId(a.id === selectedId ? null : a.id); }} />
              </motion.div>
            ))}
          </motion.div>

          {/* KPIs accordéon (admin only) */}
          {kpis && (
            <details className="border-t" style={{ borderColor: "#E5E5EA" }}>
              <summary
                className="flex cursor-pointer select-none items-center justify-between px-4 py-3 text-[12px] font-semibold"
                style={{ color: "#8E8E93", listStyle: "none" }}
              >
                <span>Statistiques du mois</span>
                <ChevronRight className="h-3.5 w-3.5 transition-transform [[open]_&]:rotate-90" />
              </summary>
              <div className="grid grid-cols-2 gap-2 px-3 pb-3">
                {[
                  { label: "CA ce mois", value: kpis.caFormatted, sub: kpis.caDiff, trend: kpis.caTrend },
                  { label: "RDV ce mois", value: String(kpis.rdvThisMonth), sub: kpis.rdvDiff, trend: kpis.rdvTrend },
                  { label: "Cette semaine", value: String(kpis.rdvThisWeek), sub: "rendez-vous", trend: "neutral" as const },
                  { label: "Nouvelles clientes", value: String(kpis.newCustomers), sub: "ce mois", trend: "neutral" as const },
                ].map(({ label, value, sub, trend }) => (
                  <div
                    key={label}
                    className="rounded-xl p-3"
                    style={{ background: "#FFFFFF", border: "1px solid #E5E5EA" }}
                  >
                    <p className="text-xs" style={{ color: "#8E8E93" }}>{label}</p>
                    <p className="mt-0.5 text-[16px] font-black" style={{ color: "#1C1C1E" }}>{value}</p>
                    <p
                      className="mt-0.5 text-xs font-medium truncate"
                      style={{ color: trend === "up" ? "#15803D" : trend === "down" ? "#DC2626" : "#8E8E93" }}
                    >
                      {trend === "up" ? "↑ " : trend === "down" ? "↓ " : ""}{sub}
                    </p>
                  </div>
                ))}
              </div>
            </details>
          )}
        </div>

        {/* Right — detail panel */}
        <div className={cn(
          "flex-1 overflow-hidden",
          (selected || selectedCustomer) ? "flex flex-col" : "hidden min-[900px]:flex min-[900px]:items-center min-[900px]:justify-center"
        )} style={{ background: "#FFFFFF" }}>
          {selected ? (
            <DetailPanel
              appt={selected}
              products={products}
              loyaltyRewards={loyaltyRewards}
              onStatusChange={handleStatusChange}
              onClose={() => setSelectedId(null)}
              onOpenRecap={() => setRecapApptId(selected.id)}
              onPhotoBefore={handlePhotoBeforeSave}
              loyaltyMode={loyaltyMode}
            />
          ) : selectedCustomer ? (
            <CustomerPanel
              customer={selectedCustomer}
              pets={customerPets}
              loyaltyRewards={loyaltyRewards}
              onClose={() => setSelectedCustomer(null)}
              loyaltyMode={loyaltyMode}
            />
          ) : (
            <div className="text-center p-8">
              <PawPrint className="h-12 w-12 mx-auto mb-3" style={{ color: "#C7C7CC" }} />
              <p className="text-[14px] font-semibold" style={{ color: "#8E8E93" }}>
                Sélectionnez un rendez-vous
              </p>
            </div>
          )}
        </div>
      </div>

      {/* Session recap drawer */}
      {recapApptId && (() => {
        const recapAppt = appointments.find(a => a.id === recapApptId);
        return recapAppt ? (
          <SessionRecapDrawer
            appointment={recapAppt}
            products={products}
            onSave={handleRecapSave}
            onClose={() => setRecapApptId(null)}
          />
        ) : null;
      })()}

      {/* Action error toast */}
      {actionError && (
        <div
          className="fixed bottom-4 left-1/2 -translate-x-1/2 z-50 flex items-center gap-3 rounded-2xl px-5 py-3 shadow-lg"
          style={{ background: "#FF3B30", color: "#FFFFFF", maxWidth: "90vw" }}
        >
          <AlertCircle className="h-4 w-4 shrink-0" />
          <span className="text-[13px] font-semibold">{actionError}</span>
          <button onClick={() => setActionError(null)} className="ml-2 opacity-70 hover:opacity-100">
            <X className="h-4 w-4" />
          </button>
        </div>
      )}

    </motion.div>
  );
}
