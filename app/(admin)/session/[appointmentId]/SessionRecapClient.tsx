"use client";

import { useState, useRef, useMemo } from "react";
import { useRouter } from "next/navigation";
import { ArrowLeft, Camera, ShoppingBag, Check, X, PackageCheck, Tag } from "lucide-react";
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
  { label: "Nœuds fréquents",    tag: "#noeuds",            need: "noeuds" },
  { label: "Taches lacrymales",  tag: "#taches_lacrymales", need: "taches_lacrymales" },
  { label: "Oreilles sales",     tag: "#oreilles",          need: "oreilles" },
  { label: "Poil terne/fragile", tag: "#poil_terne",        need: "poil_terne" },
  { label: "Peau sèche/irritée", tag: "#peau_seche",        need: "peau_seche" },
  { label: "Coussinets secs",    tag: "#coussinets_secs",   need: "coussinets_secs" },
  { label: "Odeur entre séances", tag: "#odeur",             need: "odeur" },
];

const ALERT_KEYWORDS = ["allergie", "allergique", "sensible", "nerveux", "nerveuse", "agressif", "agressive", "attention", "prudence", "morsure", "ne pas", "interdit"];

function hasAlert(notes: string | null) {
  if (!notes) return false;
  return ALERT_KEYWORDS.some(kw => notes.toLowerCase().includes(kw));
}

function ProductCard({ p, proposed, sold, onToggle }: {
  p: ScoredProduct;
  proposed: Set<string>;
  sold: Set<string>;
  onToggle: (id: string, state: "proposed" | "sold" | "none") => void;
}) {
  const isProposed = proposed.has(p.id);
  const isSold = sold.has(p.id);

  return (
    <div
      className="rounded-2xl p-4"
      style={{
        background: isSold ? "#E8FAF0" : isProposed ? "#EEF0FF" : "#F2F2F7",
        border: isSold ? "1.5px solid #BBF7D0" : isProposed ? "1.5px solid #C7CCFF" : "1px solid transparent",
      }}
    >
      <div className="flex items-start justify-between gap-3">
        <div className="min-w-0 flex-1">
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
      </div>

      {/* State toggles */}
      <div className="mt-3 flex gap-2">
        <button
          onClick={() => onToggle(p.id, isProposed && !isSold ? "none" : "proposed")}
          className="flex flex-1 items-center justify-center gap-1.5 rounded-xl py-2 text-[12px] font-semibold transition-all"
          style={isProposed || isSold
            ? { background: "#EEF0FF", color: "#5865F2" }
            : { background: "#FFFFFF", color: "#8E8E93", border: "1px solid #E5E5EA" }
          }
        >
          {isProposed || isSold ? <Check className="h-3.5 w-3.5" /> : <Tag className="h-3.5 w-3.5" />}
          Proposé
        </button>
        <button
          onClick={() => onToggle(p.id, isSold ? "proposed" : "sold")}
          className="flex flex-1 items-center justify-center gap-1.5 rounded-xl py-2 text-[12px] font-semibold transition-all"
          style={isSold
            ? { background: "#E8FAF0", color: "#15803D" }
            : { background: "#FFFFFF", color: "#8E8E93", border: "1px solid #E5E5EA" }
          }
        >
          {isSold ? <Check className="h-3.5 w-3.5" /> : <PackageCheck className="h-3.5 w-3.5" />}
          Vendu
        </button>
      </div>
    </div>
  );
}

export function SessionRecapClient({ appointment, products, lastAppt }: Props) {
  const router = useRouter();

  const pastNotes = lastAppt?.session_notes ? [lastAppt.session_notes] : [];

  const [proposed, setProposed] = useState<Set<string>>(new Set(appointment.recommended_product_ids ?? []));
  const [sold, setSold] = useState<Set<string>>(new Set());
  const [photoUrl, setPhotoUrl] = useState<string | null>(appointment.session_photo_url ?? null);
  const [priceInput, setPriceInput] = useState<string>(
    appointment.price_cents ? (appointment.price_cents / 100).toFixed(2) : ""
  );
  const [sessionNotes, setSessionNotes] = useState<string>(appointment.session_notes ?? "");
  const [uploading, setUploading] = useState(false);
  const [saving, setSaving] = useState(false);
  const fileRef = useRef<HTMLInputElement>(null);

  // Reactive scoring: re-score when chips / notes change
  const allScored = useMemo(() => {
    const notesForScoring = sessionNotes
      ? [...pastNotes, sessionNotes]
      : pastNotes;
    return scoreProductsRich(products, appointment.pet ?? {}, notesForScoring)
      .sort((a, b) => b.score - a.score);
  // pastNotes and products are stable (derived from props)
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [sessionNotes]);

  const suggested = allScored.filter(p => p.score > 1);
  const other = allScored.filter(p => p.score <= 1);

  const handleToggle = (id: string, state: "proposed" | "sold" | "none") => {
    if (state === "none") {
      setProposed(prev => { const s = new Set(prev); s.delete(id); return s; });
      setSold(prev => { const s = new Set(prev); s.delete(id); return s; });
    } else if (state === "proposed") {
      setProposed(prev => new Set([...prev, id]));
      setSold(prev => { const s = new Set(prev); s.delete(id); return s; });
    } else {
      setProposed(prev => new Set([...prev, id]));
      setSold(prev => new Set([...prev, id]));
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

    await fetch(`/api/appointments/${appointment.id}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        status: "ready",
        recommendedProductIds: [...proposed],
        soldProductIds: [...sold],
        sessionPhotoUrl: photoUrl,
        priceCents,
        sessionNotes,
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
          <span className="text-base">⚠️</span>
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
            <p className="text-[12px] leading-relaxed" style={{ color: "#1C1C1E" }}>{lastAppt.session_notes}</p>
          )}
        </div>
      )}

      {/* Problèmes observés → chips qui mettent à jour les suggestions produits */}
      <div>
        <p className="text-[11px] font-semibold uppercase tracking-widest mb-2" style={{ color: "#8E8E93" }}>
          Problèmes observés
        </p>
        <div className="flex flex-wrap gap-1.5">
          {TRAIT_CHIPS.map(chip => {
            const active = sessionNotes.includes(chip.tag);
            return (
              <button
                key={chip.tag}
                type="button"
                onClick={() => {
                  if (active) {
                    setSessionNotes(prev => prev.replace(chip.tag, "").replace(/\s{2,}/g, " ").trim());
                  } else {
                    setSessionNotes(prev => prev ? `${prev} ${chip.tag}` : chip.tag);
                  }
                }}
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

      {/* Produits à proposer — se mettent à jour selon les chips */}
      <div>
        <p className="mb-3 text-[11px] font-bold uppercase tracking-widest" style={{ color: "#8E8E93" }}>
          Produits à proposer
        </p>

        {allScored.length === 0 ? (
          <div className="rounded-2xl py-10 text-center" style={{ background: "#F2F2F7" }}>
            <ShoppingBag className="h-10 w-10 mx-auto mb-2" style={{ color: "#C7C7CC" }} />
            <p className="text-sm" style={{ color: "#8E8E93" }}>
              Aucun produit dans le catalogue.
            </p>
          </div>
        ) : (
          <div className="space-y-2">
            {suggested.length > 0 && (
              <>
                <p className="text-[10px] font-bold uppercase tracking-widest px-1" style={{ color: "#5865F2" }}>
                  ✦ Suggestions pour ce profil
                </p>
                {suggested.map(p => (
                  <ProductCard key={p.id} p={p} proposed={proposed} sold={sold} onToggle={handleToggle} />
                ))}
              </>
            )}
            {other.length > 0 && (
              <>
                {suggested.length > 0 && (
                  <p className="mt-3 text-[10px] font-bold uppercase tracking-widest px-1" style={{ color: "#C7C7CC" }}>
                    Autres produits
                  </p>
                )}
                {other.map(p => (
                  <ProductCard key={p.id} p={p} proposed={proposed} sold={sold} onToggle={handleToggle} />
                ))}
              </>
            )}
          </div>
        )}
      </div>

      {/* Notes libres */}
      <div>
        <p className="text-[11px] font-semibold uppercase tracking-widest mb-2" style={{ color: "#8E8E93" }}>
          Notes de séance
        </p>
        <textarea
          value={sessionNotes}
          onChange={e => setSessionNotes(e.target.value)}
          placeholder="Shampoing utilisé, soin appliqué, remarques…"
          rows={2}
          className="w-full rounded-2xl px-4 py-3 text-sm resize-none outline-none"
          style={{ background: "#F2F2F7", color: "#1C1C1E" }}
        />
      </div>

      {/* Photo */}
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

      {/* Prix */}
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
