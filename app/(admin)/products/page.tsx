"use client";

import { useState, useEffect, useTransition, useRef, useMemo } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { Plus, X, Check, AlertCircle, Pencil, Trash2, ToggleLeft, ToggleRight, Camera, FolderOpen, ImageIcon, Send, Download } from "lucide-react";
import { BREED_DB, PET_TO_PRODUCT_COAT } from "@/lib/grooming/suggestion";
import { listContainer, listItem } from "@/lib/motion";

interface Product {
  id: string;
  name: string;
  description: string | null;
  price_cents: number | null;
  photo_url: string | null;
  trigger_needs: string[] | null;
  coat_types: string[];
  active: boolean;
}

const NEED_OPTIONS = [
  { value: "noeuds",            label: "Nœuds / matages"     },
  { value: "coussinets_secs",   label: "Coussinets secs"     },
  { value: "odeur",             label: "Mauvaise odeur"      },
  { value: "oreilles",          label: "Oreilles encrassées" },
  { value: "taches_lacrymales", label: "Taches lacrymales"   },
  { value: "poil_terne",        label: "Poil terne / fragile"},
  { value: "peau_seche",        label: "Peau sèche / irritée"},
  { value: "tartre",            label: "Tartre / dents"      },
  { value: "puces_tiques",      label: "Puces / tiques"      },
];

const COAT_OPTIONS = [
  { value: "court",  label: "Pelage court" },
  { value: "long",   label: "Pelage long"  },
  { value: "boucle", label: "Frisé / bouclé" },
  { value: "epais",  label: "Épais / double" },
  { value: "fil",    label: "Fil de soie"  },
];

function formatPrice(cents: number | null): string {
  if (cents == null) return "—";
  return (cents / 100).toFixed(2).replace(".", ",") + " €";
}


function BreedPreview({ coatTypes, needs }: { coatTypes: string[]; needs: string[] }) {
  const breeds = useMemo(() => {
    const result: string[] = [];
    for (const [name, b] of Object.entries(BREED_DB)) {
      const productCoat = PET_TO_PRODUCT_COAT[b.coatType] ?? b.coatType;
      const coatMatch = coatTypes.length === 0 || coatTypes.includes(productCoat);
      const needMatch = needs.length === 0 || needs.some(n => b.needs.includes(n));
      if (coatMatch && needMatch) {
        const pretty = name.split(" ").map(w => w.charAt(0).toUpperCase() + w.slice(1)).join(" ");
        if (!result.includes(pretty)) result.push(pretty);
      }
    }
    return result;
  }, [coatTypes, needs]);

  if (coatTypes.length === 0 && needs.length === 0) return null;
  if (breeds.length === 0) return null;

  const shown = breeds.slice(0, 8);
  const more = breeds.length - shown.length;

  return (
    <div className="rounded-xl px-3 py-2.5 space-y-1" style={{ background: "#F2F2F7" }}>
      <p className="text-[10px] font-semibold uppercase tracking-wider" style={{ color: "#AEAEB2" }}>
        Sera suggéré automatiquement pour
      </p>
      <p className="text-xs leading-relaxed" style={{ color: "#48484A" }}>
        {shown.join(", ")}{more > 0 ? ` et ${more} autres races` : ""}
      </p>
    </div>
  );
}

function ProductModal({
  initial,
  onClose,
  onSaved,
}: {
  initial?: Product;
  onClose: () => void;
  onSaved: (p: Product) => void;
}) {
  const [name, setName]             = useState(initial?.name ?? "");
  const [desc, setDesc]             = useState(initial?.description ?? "");
  const [priceStr, setPriceStr]     = useState(initial?.price_cents != null ? (initial.price_cents / 100).toFixed(2) : "");
  const [needs, setNeeds]           = useState<string[]>(initial?.trigger_needs ?? []);
  const [coatTypes, setCoatTypes]   = useState<string[]>(initial?.coat_types ?? []);
  const [photoUrl, setPhotoUrl]     = useState<string | null>(initial?.photo_url ?? null);
  const [uploading, setUploading]   = useState(false);
  const [error, setError]           = useState<string | null>(null);
  const cameraInputRef              = useRef<HTMLInputElement>(null);
  const galleryInputRef             = useRef<HTMLInputElement>(null);
  const [isPending, startTransition] = useTransition();

  const toggleNeed = (v: string) =>
    setNeeds((prev) => prev.includes(v) ? prev.filter((n) => n !== v) : [...prev, v]);
  const toggleCoat = (v: string) =>
    setCoatTypes((prev) => prev.includes(v) ? prev.filter((n) => n !== v) : [...prev, v]);

  const handlePhotoUpload = async (file: File) => {
    setUploading(true);
    setError(null);
    const form = new FormData();
    form.append("file", file);
    const res = await fetch("/api/admin/upload", { method: "POST", body: form });
    const data = await res.json();
    if (!res.ok) { setError(data.error ?? "Erreur upload"); setUploading(false); return; }
    setPhotoUrl(data.url);
    setUploading(false);
  };

  const handleSave = () => {
    if (!name.trim()) { setError("Le nom est requis"); return; }
    setError(null);
    const price_cents = priceStr ? Math.round(parseFloat(priceStr.replace(",", ".")) * 100) : null;
    startTransition(async () => {
      const url    = initial ? `/api/products/${initial.id}` : "/api/products";
      const method = initial ? "PATCH" : "POST";
      const res = await fetch(url, {
        method,
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ name: name.trim(), description: desc.trim() || null, price_cents, trigger_needs: needs, coat_types: coatTypes, photo_url: photoUrl }),
      });
      const data = await res.json();
      if (!res.ok) { setError(data.error ?? "Erreur"); return; }
      onSaved(data);
    });
  };

  return (
    <motion.div
      className="fixed inset-0 z-50 flex items-end justify-center bg-black/40"
      initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}
      transition={{ duration: 0.2 }}
      onClick={onClose}
    >
      <motion.div
        className="w-full max-w-lg rounded-t-[32px] p-6 pb-10 space-y-4"
        style={{ background: "#FFFFFF", border: "1px solid #EBEBED" }}
        initial={{ opacity: 0, y: 40 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: 40 }}
        transition={{ type: "spring", damping: 28, stiffness: 320 }}
        onClick={(e) => e.stopPropagation()}
      >
        <div className="mx-auto h-1 w-10 rounded-full" style={{ background: "#E5E5EA" }} />
        <div className="flex items-center justify-between pt-1">
          <h2 className="text-base font-bold" style={{ color: "#1C1C1E" }}>
            {initial ? "Modifier le produit" : "Ajouter un produit"}
          </h2>
          <button onClick={onClose} className="flex h-8 w-8 items-center justify-center rounded-full hover:bg-[#F2F2F7]" style={{ color: "#8E8E93" }}>
            <X className="h-4 w-4" />
          </button>
        </div>

        {/* Photo upload */}
        <div>
          {/* Camera input — forces camera on mobile */}
          <input
            ref={cameraInputRef}
            type="file"
            accept="image/*"
            capture="environment"
            className="hidden"
            onChange={e => { const f = e.target.files?.[0]; if (f) handlePhotoUpload(f); e.target.value = ""; }}
          />
          {/* Gallery input — file picker */}
          <input
            ref={galleryInputRef}
            type="file"
            accept="image/jpeg,image/png,image/webp,image/gif"
            className="hidden"
            onChange={e => { const f = e.target.files?.[0]; if (f) handlePhotoUpload(f); e.target.value = ""; }}
          />
          {photoUrl ? (
            <div className="relative">
              <img
                src={photoUrl}
                alt="Photo produit"
                className="w-full h-40 object-cover rounded-2xl"
                style={{ border: "1px solid #EBEBED" }}
              />
              <div className="absolute inset-0 flex items-center justify-center gap-2 rounded-2xl opacity-0 hover:opacity-100 transition-opacity" style={{ background: "rgba(0,0,0,0.35)" }}>
                <button
                  type="button"
                  onClick={() => cameraInputRef.current?.click()}
                  disabled={uploading}
                  className="flex items-center gap-1.5 rounded-xl px-3 py-2 text-xs font-semibold text-white"
                  style={{ background: "rgba(255,255,255,0.15)" }}
                >
                  <Camera className="h-3.5 w-3.5" />
                  Caméra
                </button>
                <button
                  type="button"
                  onClick={() => galleryInputRef.current?.click()}
                  disabled={uploading}
                  className="flex items-center gap-1.5 rounded-xl px-3 py-2 text-xs font-semibold text-white"
                  style={{ background: "rgba(255,255,255,0.15)" }}
                >
                  <FolderOpen className="h-3.5 w-3.5" />
                  Galerie
                </button>
                <button
                  type="button"
                  onClick={() => setPhotoUrl(null)}
                  className="flex items-center gap-1.5 rounded-xl px-3 py-2 text-xs font-semibold text-white"
                  style={{ background: "rgba(255,60,60,0.5)" }}
                >
                  <X className="h-3.5 w-3.5" />
                  Supprimer
                </button>
              </div>
            </div>
          ) : (
            <div className="flex w-full gap-2">
              <button
                type="button"
                onClick={() => cameraInputRef.current?.click()}
                disabled={uploading}
                className="flex flex-1 flex-col items-center justify-center gap-2 rounded-2xl py-5 transition-colors hover:bg-[#F2F2F7] disabled:opacity-50"
                style={{ border: "2px dashed #EBEBED" }}
              >
                {uploading ? (
                  <span className="h-5 w-5 animate-spin rounded-full border-2 border-t-transparent" style={{ borderColor: "#EBEBED", borderTopColor: "#5865F2" }} />
                ) : (
                  <Camera className="h-5 w-5" style={{ color: "#C7C7CC" }} />
                )}
                <span className="text-xs" style={{ color: "#AEAEB2" }}>Caméra</span>
              </button>
              <button
                type="button"
                onClick={() => galleryInputRef.current?.click()}
                disabled={uploading}
                className="flex flex-1 flex-col items-center justify-center gap-2 rounded-2xl py-5 transition-colors hover:bg-[#F2F2F7] disabled:opacity-50"
                style={{ border: "2px dashed #EBEBED" }}
              >
                <ImageIcon className="h-5 w-5" style={{ color: "#C7C7CC" }} />
                <span className="text-xs" style={{ color: "#AEAEB2" }}>Galerie</span>
              </button>
            </div>
          )}
        </div>

        <div className="space-y-3">
          <input
            type="text" value={name} onChange={(e) => setName(e.target.value)} placeholder="Nom du produit" autoFocus
            className="w-full rounded-2xl px-4 py-3.5 text-base outline-none placeholder:text-[#AEAEB2]"
            style={{ background: "#F8F9FA", border: "1px solid #EBEBED", color: "#1C1C1E" }}
          />
          <textarea
            value={desc} onChange={(e) => setDesc(e.target.value)} placeholder="Description (optionnel)" rows={2}
            className="w-full resize-none rounded-2xl px-4 py-3.5 text-base outline-none placeholder:text-[#AEAEB2]"
            style={{ background: "#F8F9FA", border: "1px solid #EBEBED", color: "#1C1C1E" }}
          />
          <input
            type="text" value={priceStr} onChange={(e) => setPriceStr(e.target.value)} placeholder="Prix (ex : 12,90)"
            className="w-full rounded-2xl px-4 py-3.5 text-base outline-none placeholder:text-[#AEAEB2]"
            style={{ background: "#F8F9FA", border: "1px solid #EBEBED", color: "#1C1C1E" }}
          />
        </div>

        <div>
          <p className="mb-2 text-xs font-semibold uppercase tracking-wider" style={{ color: "#AEAEB2" }}>
            Types de pelage
          </p>
          <div className="flex flex-wrap gap-2">
            {COAT_OPTIONS.map(({ value, label }) => (
              <button key={value} onClick={() => toggleCoat(value)}
                className="rounded-full px-3 py-2 text-sm font-semibold transition-all active:scale-95"
                style={coatTypes.includes(value)
                  ? { background: "#5865F2", color: "#FFFFFF", border: "2px solid #5865F2" }
                  : { background: "transparent", color: "#1C1C1E", border: "2px solid #E5E5EA" }}
              >
                {label}
              </button>
            ))}
          </div>
          <p className="mt-1.5 text-xs" style={{ color: "#AEAEB2" }}>
            Aucun sélectionné = apparaît pour tous les chiens
          </p>
        </div>

        <div>
          <p className="mb-2 text-xs font-semibold uppercase tracking-wider" style={{ color: "#AEAEB2" }}>
            Problèmes ciblés
          </p>
          <div className="flex flex-wrap gap-2">
            {NEED_OPTIONS.map(({ value, label }) => (
              <button key={value} onClick={() => toggleNeed(value)}
                className="rounded-full px-3 py-2 text-sm font-semibold transition-all active:scale-95"
                style={needs.includes(value)
                  ? { background: "#FF9500", color: "#FFFFFF", border: "2px solid #FF9500" }
                  : { background: "transparent", color: "#1C1C1E", border: "2px solid #E5E5EA" }}
              >
                {label}
              </button>
            ))}
          </div>
          <p className="mt-1.5 text-xs" style={{ color: "#AEAEB2" }}>
            Aucun sélectionné = suggéré pour tous les besoins
          </p>
        </div>

        <BreedPreview coatTypes={coatTypes} needs={needs} />

        {error && (
          <p className="flex items-center gap-2 text-sm" style={{ color: "#DC2626" }}>
            <AlertCircle className="h-4 w-4 shrink-0" />{error}
          </p>
        )}

        <button
          onClick={handleSave} disabled={isPending}
          className="w-full rounded-full py-4 text-base font-bold transition-all disabled:opacity-60"
          style={{ background: "#5865F2", color: "#FFFFFF" }}
        >
          {isPending ? "Enregistrement…" : (initial ? "Enregistrer" : "Ajouter")}
        </button>
      </motion.div>
    </motion.div>
  );
}

export default function ProductsPage() {
  const [products, setProducts]           = useState<Product[]>([]);
  const [loading, setLoading]             = useState(true);
  const [showModal, setShowModal]         = useState(false);
  const [editing, setEditing]             = useState<Product | undefined>(undefined);
  const [confirmDeleteId, setConfirmDeleteId] = useState<string | null>(null);
  const [deletePending, startDeleteTransition] = useTransition();
  const [togglePending, startToggleTransition] = useTransition();

  // Product promo campaign
  const [promoProductIds, setPromoProductIds] = useState<string[]>([]);
  const [promoSubject, setPromoSubject]        = useState("");
  const [promoMessage, setPromoMessage]        = useState("");
  const [promoMinVisits, setPromoMinVisits]    = useState(1);
  const [promoSending, setPromoSending]        = useState(false);
  const [promoResult, setPromoResult]          = useState<{ sent: number; errors: number } | null>(null);
  const [promoError, setPromoError]            = useState<string | null>(null);
  const [showPromo, setShowPromo]              = useState(false);
  const [importState, setImportState]          = useState<"idle" | "importing" | "done" | "error">("idle");

  const handleImportCatalog = async () => {
    setImportState("importing");
    try {
      const res = await fetch("/api/admin/products/import-catalog", { method: "POST" });
      const data = await res.json();
      if (!res.ok) { setImportState("error"); return; }
      const refetch = await fetch("/api/products");
      if (refetch.ok) {
        const list = await refetch.json();
        setProducts(Array.isArray(list) ? list : []);
      }
      setImportState("done");
    } catch {
      setImportState("error");
    }
  };

  useEffect(() => {
    fetch("/api/products")
      .then((r) => r.json())
      .then((data) => { setProducts(Array.isArray(data) ? data : []); setLoading(false); })
      .catch(() => setLoading(false));
  }, []);

  const handleSaved = (p: Product) => {
    setProducts((prev) => {
      const idx = prev.findIndex((x) => x.id === p.id);
      return idx >= 0 ? prev.map((x) => (x.id === p.id ? p : x)) : [...prev, p];
    });
    setShowModal(false);
    setEditing(undefined);
  };

  const handleDelete = (id: string) => {
    startDeleteTransition(async () => {
      const res = await fetch(`/api/products/${id}`, { method: "DELETE" });
      if (res.ok) setProducts((prev) => prev.filter((p) => p.id !== id));
      setConfirmDeleteId(null);
    });
  };

  const handleSendPromo = async () => {
    if (!promoProductIds.length) { setPromoError("Sélectionnez au moins un produit."); return; }
    setPromoSending(true); setPromoError(null); setPromoResult(null);
    try {
      const res = await fetch("/api/admin/product-promo", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ productIds: promoProductIds, customSubject: promoSubject || null, customMessage: promoMessage || null, minVisits: promoMinVisits }),
      });
      const data = await res.json();
      if (!res.ok) { setPromoError(data.error ?? "Erreur"); return; }
      setPromoResult(data);
    } catch { setPromoError("Erreur réseau."); }
    finally { setPromoSending(false); }
  };

  const handleToggle = (product: Product) => {
    startToggleTransition(async () => {
      const res = await fetch(`/api/products/${product.id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ active: !product.active }),
      });
      if (res.ok) {
        const updated = await res.json();
        setProducts((prev) => prev.map((p) => (p.id === updated.id ? updated : p)));
      }
    });
  };

  return (
    <motion.div
      initial={{ opacity: 0, y: 12 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.3, ease: [0.16, 1, 0.3, 1] }}
      className="p-6 max-w-2xl mx-auto space-y-6"
    >
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-xl font-black" style={{ color: "#1C1C1E" }}>Catalogue produits</h1>
          <p className="text-sm mt-0.5" style={{ color: "#8E8E93" }}>Produits suggérés lors des visites</p>
        </div>
        <div className="flex items-center gap-2">
          <button
            onClick={handleImportCatalog}
            disabled={importState === "importing"}
            className="flex items-center gap-1.5 rounded-full px-3.5 py-2.5 text-sm font-semibold transition-all active:scale-95 disabled:opacity-60"
            style={{ background: "#F2F2F7", color: importState === "done" ? "#34C759" : "#5865F2" }}
          >
            {importState === "importing"
              ? <><span className="h-3.5 w-3.5 animate-spin rounded-full border-2 border-[#5865F2] border-t-transparent" /> Import…</>
              : importState === "done"
              ? <><Check className="h-3.5 w-3.5" /> Importé</>
              : <><Download className="h-3.5 w-3.5" /> Catalogue standard</>
            }
          </button>
          <button
            onClick={() => { setEditing(undefined); setShowModal(true); }}
            className="flex items-center gap-2 rounded-full px-4 py-2.5 text-sm font-bold transition-all active:scale-95"
            style={{ background: "#5865F2", color: "#FFFFFF" }}
          >
            <Plus className="h-4 w-4" /> Ajouter
          </button>
        </div>
      </div>

      {loading && (
        <div className="flex h-40 items-center justify-center">
          <span className="h-8 w-8 animate-spin rounded-full border-2 border-t-transparent" style={{ borderColor: "#EBEBED", borderTopColor: "#5865F2" }} />
        </div>
      )}

      {!loading && products.length === 0 && (
        <div className="flex flex-col items-center justify-center gap-4 rounded-3xl py-14 px-6 text-center" style={{ border: "2px dashed #E5E5EA" }}>
          <p className="text-sm font-semibold" style={{ color: "#1C1C1E" }}>Votre catalogue est vide</p>
          <p className="text-sm max-w-xs" style={{ color: "#8E8E93" }}>
            Importez le catalogue standard pour démarrer avec 15 produits pré-configurés, ou ajoutez le vôtre manuellement.
          </p>
          <button
            onClick={handleImportCatalog}
            disabled={importState === "importing"}
            className="flex items-center gap-2 rounded-full px-5 py-2.5 text-sm font-bold transition-all active:scale-95 disabled:opacity-60"
            style={{ background: "#5865F2", color: "#FFFFFF" }}
          >
            {importState === "importing"
              ? <><span className="h-4 w-4 animate-spin rounded-full border-2 border-white border-t-transparent" /> Importation…</>
              : importState === "done"
              ? <><Check className="h-4 w-4" /> Catalogue importé !</>
              : <><Download className="h-4 w-4" /> Importer le catalogue standard (15 produits)</>
            }
          </button>
          {importState === "error" && (
            <p className="text-xs" style={{ color: "#FF3B30" }}>Erreur lors de l'import. Réessayez.</p>
          )}
        </div>
      )}

      {!loading && products.length > 0 && (
        <motion.div
          variants={listContainer}
          initial="hidden"
          animate="show"
          className="flex flex-col gap-3"
        >
          {products.map((product) => (
            <motion.div key={product.id} variants={listItem} className="flex items-start gap-4 rounded-2xl p-4" style={{ background: "#FFFFFF", border: "1px solid #EBEBED", opacity: product.active ? 1 : 0.5 }}>
              {/* Photo thumbnail */}
              {product.photo_url ? (
                <img
                  src={product.photo_url}
                  alt={product.name}
                  className="h-14 w-14 shrink-0 rounded-xl object-cover"
                  style={{ border: "1px solid #EBEBED" }}
                />
              ) : (
                <div className="flex h-14 w-14 shrink-0 items-center justify-center rounded-xl" style={{ background: "#F2F2F7" }}>
                  <ImageIcon className="h-5 w-5" style={{ color: "#C7C7CC" }} />
                </div>
              )}
              <div className="min-w-0 flex-1">
                <div className="flex items-center gap-2">
                  <p className="font-semibold" style={{ color: "#1C1C1E" }}>{product.name}</p>
                  {product.price_cents != null && (
                    <span className="rounded-full px-2 py-0.5 text-xs font-bold" style={{ background: "#EEF0FF", color: "#5865F2" }}>
                      {formatPrice(product.price_cents)}
                    </span>
                  )}
                </div>
                {product.description && (
                  <p className="mt-0.5 text-sm" style={{ color: "#8E8E93" }}>{product.description}</p>
                )}
                {(product.coat_types?.length ?? 0) > 0 && (
                  <div className="mt-2 flex flex-wrap gap-1.5">
                    {product.coat_types.map((c) => {
                      const found = COAT_OPTIONS.find((o) => o.value === c);
                      return (
                        <span key={c} className="rounded-full px-2 py-0.5 text-[11px] font-medium" style={{ background: "#EEF0FF", color: "#5865F2" }}>
                          {found?.label ?? c}
                        </span>
                      );
                    })}
                  </div>
                )}
                {(product.trigger_needs?.length ?? 0) > 0 && (
                  <div className="mt-1 flex flex-wrap gap-1">
                    {product.trigger_needs!.map((n) => {
                      const found = NEED_OPTIONS.find((o) => o.value === n);
                      return (
                        <span key={n} className="rounded-full px-2 py-0.5 text-[11px] font-medium" style={{ background: "#FFF3E0", color: "#FF9500" }}>
                          {found?.label ?? n}
                        </span>
                      );
                    })}
                  </div>
                )}
              </div>

              <div className="flex items-center gap-1 shrink-0">
                <button
                  onClick={() => handleToggle(product)} disabled={togglePending}
                  className="flex h-8 w-8 items-center justify-center rounded-full transition-colors hover:bg-[#F2F2F7]"
                  style={{ color: product.active ? "#34C759" : "#AEAEB2" }}
                  title={product.active ? "Désactiver" : "Activer"}
                >
                  {product.active ? <ToggleRight className="h-5 w-5" /> : <ToggleLeft className="h-5 w-5" />}
                </button>
                <button
                  onClick={() => { setEditing(product); setShowModal(true); }}
                  className="flex h-8 w-8 items-center justify-center rounded-full transition-colors hover:bg-[#F2F2F7]"
                  style={{ color: "#8E8E93" }}
                >
                  <Pencil className="h-4 w-4" />
                </button>
                {confirmDeleteId === product.id ? (
                  <div className="flex items-center gap-1">
                    <button onClick={() => setConfirmDeleteId(null)} className="rounded-full px-2 py-1 text-xs font-medium" style={{ border: "1px solid #E5E5EA", color: "#8E8E93" }}>Non</button>
                    <button onClick={() => handleDelete(product.id)} disabled={deletePending} className="rounded-full px-2 py-1 text-xs font-bold disabled:opacity-50" style={{ background: "#FF3B30", color: "#FFFFFF" }}>
                      {deletePending ? "…" : <Check className="h-3 w-3" />}
                    </button>
                  </div>
                ) : (
                  <button
                    onClick={() => setConfirmDeleteId(product.id)}
                    className="flex h-8 w-8 items-center justify-center rounded-full transition-colors hover:bg-[#FFE5E5]"
                    style={{ color: "#AEAEB2" }}
                  >
                    <Trash2 className="h-4 w-4" />
                  </button>
                )}
              </div>
            </motion.div>
          ))}
        </motion.div>
      )}

      {/* ── Promotion produit ── */}
      {!loading && products.filter(p => p.active).length > 0 && (
        <div className="rounded-2xl overflow-hidden" style={{ border: "1px solid #E5E5EA" }}>
          <button
            onClick={() => setShowPromo(v => !v)}
            className="flex w-full items-center justify-between px-5 py-4"
            style={{ background: "#FFFFFF" }}
          >
            <div className="flex items-center gap-3">
              <div className="flex h-9 w-9 items-center justify-center rounded-xl" style={{ background: "#EEF0FF" }}>
                <Send className="h-4 w-4" style={{ color: "#5865F2" }} />
              </div>
              <div className="text-left">
                <p className="text-sm font-bold" style={{ color: "#1C1C1E" }}>Campagne promotion produit</p>
                <p className="text-xs" style={{ color: "#8E8E93" }}>Envoyez vos produits à vos clientes par email</p>
              </div>
            </div>
            <span className="text-xs font-semibold" style={{ color: "#5865F2" }}>{showPromo ? "Fermer" : "Lancer"}</span>
          </button>

          {showPromo && (
            <div className="px-5 pb-5 space-y-4" style={{ borderTop: "1px solid #F2F2F7" }}>
              <div className="pt-4">
                <p className="text-[10px] font-bold uppercase tracking-widest mb-2" style={{ color: "#AEAEB2" }}>
                  Produits à mettre en avant
                </p>
                <div className="flex flex-wrap gap-2">
                  {products.filter(p => p.active).map(p => {
                    const sel = promoProductIds.includes(p.id);
                    return (
                      <button
                        key={p.id}
                        onClick={() => setPromoProductIds(prev => sel ? prev.filter(id => id !== p.id) : [...prev, p.id])}
                        className="flex items-center gap-1.5 rounded-full px-3 py-1.5 text-xs font-medium transition-all"
                        style={sel
                          ? { background: "#5865F2", color: "#FFFFFF" }
                          : { background: "#F2F2F7", color: "#48484A" }}
                      >
                        {sel && <Check className="h-3 w-3" />}
                        {p.name}
                      </button>
                    );
                  })}
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <p className="text-[10px] font-bold uppercase tracking-widest mb-1.5" style={{ color: "#AEAEB2" }}>
                    Visites minimum
                  </p>
                  <div className="flex gap-1.5">
                    {[1, 2, 3, 5].map(v => (
                      <button key={v} onClick={() => setPromoMinVisits(v)}
                        className="flex-1 rounded-lg py-1.5 text-xs font-semibold transition-all"
                        style={promoMinVisits === v ? { background: "#5865F2", color: "#fff" } : { background: "#F2F2F7", color: "#48484A" }}>
                        {v}+
                      </button>
                    ))}
                  </div>
                </div>
              </div>

              <div className="space-y-2">
                <input type="text" value={promoSubject} onChange={e => setPromoSubject(e.target.value)}
                  placeholder="Objet de l'email (optionnel)"
                  className="w-full rounded-xl px-4 py-3 text-sm outline-none"
                  style={{ background: "#F8F9FA", border: "1px solid #E5E5EA", color: "#1C1C1E" }} />
                <textarea value={promoMessage} onChange={e => setPromoMessage(e.target.value)}
                  placeholder="Message personnalisé (optionnel)"
                  rows={2}
                  className="w-full rounded-xl px-4 py-3 text-sm outline-none resize-none"
                  style={{ background: "#F8F9FA", border: "1px solid #E5E5EA", color: "#1C1C1E" }} />
              </div>

              {promoError && (
                <div className="flex items-center gap-2 text-sm" style={{ color: "#FF3B30" }}>
                  <AlertCircle className="h-4 w-4 shrink-0" />{promoError}
                </div>
              )}
              {promoResult && (
                <div className="flex items-center gap-2 rounded-xl px-4 py-3 text-sm font-medium" style={{ background: "#E8FAF0", border: "1px solid #BBF7D0", color: "#15803D" }}>
                  <Check className="h-4 w-4 shrink-0" />
                  {promoResult.sent} email{promoResult.sent > 1 ? "s" : ""} envoyé{promoResult.sent > 1 ? "s" : ""}
                  {promoResult.errors > 0 && ` — ${promoResult.errors} erreur${promoResult.errors > 1 ? "s" : ""}`}
                </div>
              )}

              <button
                onClick={handleSendPromo}
                disabled={promoSending || !promoProductIds.length}
                className="flex items-center justify-center gap-2 w-full rounded-xl py-3 text-sm font-bold transition-all disabled:opacity-40"
                style={{ background: "#5865F2", color: "#FFFFFF" }}
              >
                {promoSending ? "Envoi en cours…" : <><Send className="h-4 w-4" /> Envoyer la promotion</>}
              </button>
            </div>
          )}
        </div>
      )}

      <AnimatePresence>
        {showModal && (
          <ProductModal
            key="product-modal"
            initial={editing}
            onClose={() => { setShowModal(false); setEditing(undefined); }}
            onSaved={handleSaved}
          />
        )}
      </AnimatePresence>
    </motion.div>
  );
}
