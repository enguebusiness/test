"use client";

import { useState, useRef, useMemo } from "react";
import { useRouter } from "next/navigation";
import { ArrowLeft, Camera, ShoppingBag, Check, X, ChevronDown, AlertTriangle } from "lucide-react";
import { scoreProductsRich, type ScoredProduct } from "@/lib/grooming/suggestion";

interface Appointment {
  id: string;
  starts_at: string;
  service: string | null;
  status: string;
  notes: string | null;
  session_photo_url: string | null;
  recommended_product_ids: string[];
  session_notes: string | null;
  price_cents: number | null;
  customer: { id: string; first_name: string | null; last_name: string | null } | null;
  pet: { id: string; name: string; breed: string | null; coat_type: string | null; notes: string | null } | null;
}

interface Product {
  id: string;
  name: string;
  price_cents: number | null;
  coat_types: string[];
  trigger_needs: string[] | null;
  description: string | null;
}

interface LastAppt {
  starts_at: string;
  session_notes: string | null;
  recommended_product_ids: string[];
}

interface Props {
  appointment: Appointment;
  products: Product[];
  lastAppt: LastAppt | null;
}

const SERVICES: Record<string, string> = {
  toilettage_complet: "Toilettage complet", bain_coupe: "Bain + Coupe",
  bain_seul: "Bain seul", coupe_seule: "Coupe seule", griffes: "Griffes", autre: "Autre",
};

const TRAIT_CHIPS = [
  { label: "Nœuds fréquents",    need: "noeuds" },
  { label: "Taches lacrymales",  need: "taches_lacrymales" },
  { label: "Oreilles sales",     need: "oreilles" },
  { label: "Poil terne/fragile", need: "poil_terne" },
  { label: "Peau sèche/irritée", need: "peau_seche" },
  { label: "Coussinets secs",    need: "coussinets_secs" },
  { label: "Odeur entre séances", need: "odeur" },
];

const ALERT_KEYWORDS = ["allergie", "allergique", "sensible", "nerveux", "nerveuse", "agressif", "agressive", "attention", "prudence", "morsure", "ne pas", "interdit"];

function hasAlert(notes: string | null) {
  if (!notes) return false;
  return ALERT_KEYWORDS.some(kw => notes.toLowerCase().includes(kw));
}

// Extract selected needs from saved notes (hashtags like #noeuds)
function parseNeedsFromNotes(notes: string | null): Set<string> {
  if (!notes) return new Set();
  const needs = new Set<string>();
  TRAIT_CHIPS.forEach(chip => {
    if (notes.includes(`#${chip.need}`)) needs.add(chip.need);
  });
  return needs;
}

// Strip hashtags from notes for clean textarea display
function parseCleanNotes(notes: string | null): string {
  if (!notes) return "";
  return TRAIT_CHIPS.reduce((acc, chip) => acc.replace(`#${chip.need}`, ""), notes)
    .replace(/\s{2,}/g, " ").trim();
}

// Single product card with 3-state cycling: none → proposé → vendu → none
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
      {/* Sales phrase — only on the first suggested product */}
      {isFirst && (
        <div className="mb-3 rounded-xl px-3 py-2" style={{ background: "rgba(88,101,242,0.08)" }}>
          <p className="text-[11px] leading-relaxed italic" style={{ color: "#5865F2" }}>
            💬 "Au fait, pour {petName} j'ai quelque chose qui correspond exactement à son profil — vous voulez voir ?"
          </p>
        </div>
      )}

      <div className="mb-3">
        <p className="font-semibold text-sm" style={{ color: "#1C1C1E" }}>{p.name}</p>
        <div className="mt-0.5 flex flex-wrap items-center gap-2">
          {p.price_cents && (
            <span className="text-[11px]" style={{ color: "#8E8E93" }}>
              {(p.price_cents / 100).toFixed(2).replace(".", ",")} €
            </span>
          )}
          {p.score > 1 && p.reason && (
            <span className="rounded-full px-2 py-0.5 text-[10px] font-medium" style={{ background: "#FFF3E0", color: "#FF9500" }}>
              {p.reason}
            </span>
          )}
        </div>
      </div>

      {/* Single cycling button */}
      <button
        onClick={() => onCycle(p.id)}
        className="w-full flex items-center justify-center gap-1.5 rounded-xl py-2.5 text-[12px] font-semibold transition-all"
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
          <><Check className="h-3.5 w-3.5" /> Proposé · Appuyer pour marquer vendu</>
        ) : (
          "Proposer à la cliente →"
        )}
      </button>
    </div>
  );
}

export function SessionRecapClient({ appointment, products, lastAppt }: Props) {
  const router = useRouter();

  const pastNotes = lastAppt?.session_notes ? [lastAppt.session_notes] : [];

  // Chips: separate Set, decoupled from the notes textarea
  const [selectedNeeds, setSelectedNeeds] = useState<Set<string>>(
    parseNeedsFromNotes(appointment.session_notes)
  );
  // Product states
  const [proposed, setProposed] = useState<Set<string>>(new Set(appointment.recommended_product_ids ?? []));
  const [sold, setSold] = useState<Set<string>>(new Set());
  // Other fields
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

  // Reactive scoring: re-score when chips change (not when textarea changes)
  const allScored = useMemo(() => {
    const needsNote = [...selectedNeeds].map(n => `#${n}`).join(" ");
    const notesForScoring = [...pastNotes, needsNote].filter(Boolean);
    return scoreProductsRich(products, appointment.pet ?? {}, notesForScoring)
      .sort((a, b) => b.score - a.score);
  // pastNotes and products are stable (derived from props)
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [selectedNeeds]);

  // Only show scored suggestions (score > 1), max 3 visible unless expanded
  const suggested = allScored.filter(p => p.score > 1);
  const visible = showAllProducts ? suggested : suggested.slice(0, 3);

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
      if (res.ok) {
        const { url } = await res.json();
        setPhotoUrl(url);
      }
    } finally {
      setUploading(false);
      e.target.value = "";
    }
  };

  const handleSave = async () => {
    setSaving(true);
    const parsed = parseFloat(priceInput.replace(",", "."));
    const priceCents = !isNaN(parsed) && parsed > 0 ? Math.round(parsed * 100) : null;

    // Persist needs as hashtags in notes so future scoring picks them up
    const needsPrefix = [...selectedNeeds].map(n => `#${n}`).join(" ");
    const savedNotes = [needsPrefix, sessionNotes].filter(Boolean).join("\n").trim();

    await fetch(`/api/appointments/${appointment.id}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        status: "ready",
        recommendedProductIds: [...proposed],
        soldProductIds: [...sold],
        sessionPhotoUrl: photoUrl,
        priceCents,
        sessionNotes: savedNotes,
      }),
    });

    setSaving(false);
    router.push("/admin/dashboard");
    router.refresh();
  };

  const petName = appointment.pet?.name ?? "Animal";
  const customerName = [appointment.customer?.first_name, appointment.customer?.last_name].filter(Boolean).join(" ") || "Client";
  const alert = hasAlert(appointment.pet?.notes ?? null);

  return (
    <div className="space-y-6 pb-10">
      {/* Header */}
      <div className="flex items-center gap-3">
        <button
          onClick={() => router.back()}
          className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl transition-colors hover:bg-[#F2F2F7]"
          style={{ color: "#8E8E93" }}
        >
          <ArrowLeft className="h-4 w-4" />
        </button>
        <div className="min-w-0 flex-1">
          <h1 className="text-lg font-black" style={{ color: "#1C1C1E" }}>
            {petName} · {customerName}
          </h1>
          <p className="text-xs" style={{ color: "#8E8E93" }}>
            {new Date(appointment.starts_at).toLocaleDateString("fr-FR", { weekday: "long", day: "numeric", month: "long" })}
            {appointment.service && ` · ${SERVICES[appointment.service] ?? appointment.service}`}
          </p>
        </div>
      </div>

      {/* Alerte consignes */}
      {alert && (
        <div className="flex items-start gap-3 rounded-2xl px-4 py-3" style={{ background: "#FFF5F5", border: "1px solid #FECACA" }}>
          <AlertTriangle className="h-5 w-5 shrink-0" style={{ color: "#DC2626" }} />
          <div>
            <p className="text-sm font-semibold" style={{ color: "#DC2626" }}>Caractéristiques spéciales</p>
            <p className="text-xs mt-0.5" style={{ color: "#B91C1C" }}>{appointment.pet?.notes}</p>
          </div>
        </div>
      )}

      {/* Note pour la séance */}
      {appointment.notes && (
        <div className="rounded-2xl px-4 py-3" style={{ background: "#FFFBEB", border: "1px solid #FDE68A" }}>
          <p className="text-[10px] font-bold uppercase tracking-widest mb-1" style={{ color: "#92610A" }}>Note pour la séance</p>
          <p className="text-[12px] leading-relaxed" style={{ color: "#1C1C1E" }}>{appointment.notes}</p>
        </div>
      )}

      {/* Dernière séance */}
      {lastAppt && (
        <div className="rounded-2xl px-4 py-3" style={{ background: "#F2F2F7" }}>
          <p className="text-[10px] font-bold uppercase tracking-widest mb-1" style={{ color: "#8E8E93" }}>
            Dernière séance · {new Date(lastAppt.starts_at).toLocaleDateString("fr-FR", { day: "numeric", month: "short" })}
          </p>
          {lastAppt.session_notes && (
            <p className="text-[12px] leading-relaxed" style={{ color: "#1C1C1E" }}>
              {parseCleanNotes(lastAppt.session_notes)}
            </p>
          )}
        </div>
      )}

      {/* ── 1. Observations : chips qui pilotent les suggestions ─── */}
      <div>
        <p className="text-[11px] font-semibold uppercase tracking-widest mb-2" style={{ color: "#8E8E93" }}>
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
                className="rounded-full px-3 py-1 text-[12px] font-semibold transition-all"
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

      {/* ── 2. Photo ─────────────────────────────────────────────── */}
      <input
        ref={fileRef}
        type="file"
        accept="image/*"
        capture="environment"
        onChange={handleFile}
        style={{ position: "fixed", top: "-200px", left: "-200px", opacity: 0, width: "1px", height: "1px" }}
      />
      {photoUrl ? (
        <div className="relative rounded-2xl overflow-hidden">
          <img src={photoUrl} alt="Photo séance" className="w-full object-cover" style={{ maxHeight: 220 }} />
          <button
            onClick={() => setPhotoUrl(null)}
            className="absolute top-2 right-2 flex h-7 w-7 items-center justify-center rounded-full"
            style={{ background: "rgba(0,0,0,0.5)" }}
          >
            <X className="h-3.5 w-3.5 text-white" />
          </button>
        </div>
      ) : (
        <label
          className="flex w-full cursor-pointer items-center justify-center gap-2 rounded-2xl py-3.5"
          style={{ background: "#F2F2F7", border: "1.5px dashed #C7CCFF", color: uploading ? "#C7C7CC" : "#5865F2" }}
        >
          <input type="file" accept="image/*" capture="environment" onChange={handleFile} className="hidden" />
          <Camera className="h-4 w-4" />
          <span className="text-sm font-semibold">{uploading ? "Envoi…" : "Ajouter une photo"}</span>
        </label>
      )}

      {/* ── 3. Produits à proposer (max 3, pas d'"Autres") ───────── */}
      <div>
        <p className="mb-3 text-[11px] font-bold uppercase tracking-widest" style={{ color: "#8E8E93" }}>
          Produits à proposer
        </p>

        {products.length === 0 ? (
          <div className="rounded-2xl py-10 text-center" style={{ background: "#F2F2F7" }}>
            <ShoppingBag className="h-10 w-10 mx-auto mb-2" style={{ color: "#C7C7CC" }} />
            <p className="text-sm" style={{ color: "#8E8E93" }}>
              Aucun produit dans le catalogue.
            </p>
          </div>
        ) : suggested.length === 0 ? (
          <div className="rounded-2xl py-6 px-4 text-center" style={{ background: "#F2F2F7" }}>
            <p className="text-sm" style={{ color: "#8E8E93" }}>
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
                <ChevronDown
                  className="h-3.5 w-3.5 transition-transform"
                  style={{ transform: showAllProducts ? "rotate(180deg)" : "none" }}
                />
                {showAllProducts ? "Afficher moins" : `${suggested.length - 3} autre${suggested.length - 3 > 1 ? "s" : ""} produit${suggested.length - 3 > 1 ? "s" : ""}`}
              </button>
            )}
          </div>
        )}
      </div>

      {/* ── 4. Prix ──────────────────────────────────────────────── */}
      <div className="rounded-2xl px-4 py-3" style={{ background: "#F2F2F7" }}>
        <p className="text-[11px] font-semibold uppercase tracking-widest mb-1.5" style={{ color: "#8E8E93" }}>
          Prix de la prestation
        </p>
        <div className="flex items-center gap-1.5">
          <input
            type="number"
            inputMode="decimal"
            placeholder="0.00"
            value={priceInput}
            onChange={e => setPriceInput(e.target.value)}
            className="w-28 bg-transparent text-2xl font-black outline-none tabular-nums"
            style={{ color: "#1C1C1E" }}
            step="0.50"
            min="0"
          />
          <span className="text-2xl font-black" style={{ color: "#8E8E93" }}>€</span>
        </div>
      </div>

      {/* ── 5. Notes internes (optionnel, séparées des observations) */}
      <div>
        <p className="text-[11px] font-semibold uppercase tracking-widest mb-1" style={{ color: "#8E8E93" }}>
          Notes internes{" "}
          <span className="normal-case font-normal" style={{ color: "#C7C7CC" }}>— optionnel</span>
        </p>
        <textarea
          value={sessionNotes}
          onChange={e => setSessionNotes(e.target.value)}
          placeholder="Shampoing utilisé, soin appliqué, comportement…"
          rows={2}
          className="w-full rounded-2xl px-4 py-3 text-sm resize-none outline-none"
          style={{ background: "#F2F2F7", color: "#1C1C1E" }}
        />
      </div>

      {/* CTA */}
      <button
        onClick={handleSave}
        disabled={saving}
        className="w-full rounded-2xl py-4 font-bold text-base text-white transition-opacity disabled:opacity-60"
        style={{ background: "#34C759" }}
      >
        {saving ? "Enregistrement…" : "Valider — chien prêt ✓"}
      </button>
    </div>
  );
}
