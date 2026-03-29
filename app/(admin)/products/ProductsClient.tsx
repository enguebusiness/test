"use client";

import { useState } from "react";
import { Plus, Pencil, Trash2, X, Check, ShoppingBag, Tag } from "lucide-react";
import { cn } from "@/lib/utils";

// ─── Types ─────────────────────────────────────────────────────────────────────

interface Product {
  id: string;
  name: string;
  description: string | null;
  price_cents: number | null;
  coat_types: string[];
  photo_url: string | null;
  active: boolean;
}

// ─── Constants ─────────────────────────────────────────────────────────────────

const COAT_TYPES = [
  { value: "court",     label: "Pelage court" },
  { value: "long",      label: "Pelage long" },
  { value: "boucle",    label: "Frisé / bouclé" },
  { value: "epais",     label: "Épais / double" },
  { value: "fil",       label: "Fil de soie" },
];

// ─── Product form modal ────────────────────────────────────────────────────────

function ProductModal({
  initial,
  onSave,
  onClose,
}: {
  initial?: Partial<Product>;
  onSave: (data: Omit<Product, "id" | "active">) => Promise<void>;
  onClose: () => void;
}) {
  const [name, setName] = useState(initial?.name ?? "");
  const [description, setDescription] = useState(initial?.description ?? "");
  const [priceCents, setPriceCents] = useState<string>(
    initial?.price_cents ? (initial.price_cents / 100).toFixed(2) : ""
  );
  const [coatTypes, setCoatTypes] = useState<string[]>(initial?.coat_types ?? []);
  const [saving, setSaving] = useState(false);
  const [err, setErr] = useState<string | null>(null);

  const toggleCoat = (v: string) =>
    setCoatTypes(prev => prev.includes(v) ? prev.filter(x => x !== v) : [...prev, v]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!name.trim()) { setErr("Le nom est requis."); return; }
    setSaving(true); setErr(null);
    try {
      const price = priceCents ? Math.round(parseFloat(priceCents.replace(",", ".")) * 100) : null;
      await onSave({
        name: name.trim(),
        description: description.trim() || null,
        price_cents: isNaN(price!) ? null : price,
        coat_types: coatTypes,
        photo_url: initial?.photo_url ?? null,
      });
    } catch (e: any) {
      setErr(e.message ?? "Erreur");
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-end sm:items-center justify-center">
      <div className="absolute inset-0 bg-black/40" onClick={onClose} />
      <form onSubmit={handleSubmit}
        className="relative z-10 w-full max-w-md rounded-t-3xl sm:rounded-3xl overflow-hidden"
        style={{ background: "#FFFFFF" }}>
        <div className="flex items-center justify-between px-5 py-4" style={{ borderBottom: "1px solid #F2F2F7" }}>
          <p className="font-bold text-[15px]" style={{ color: "#1C1C1E" }}>
            {initial?.id ? "Modifier le produit" : "Nouveau produit"}
          </p>
          <button type="button" onClick={onClose}
            className="flex h-8 w-8 items-center justify-center rounded-full"
            style={{ background: "#F2F2F7" }}>
            <X className="h-4 w-4" style={{ color: "#8E8E93" }} />
          </button>
        </div>

        <div className="p-5 space-y-4 max-h-[70vh] overflow-y-auto">
          {err && (
            <div className="rounded-xl px-4 py-2.5 text-[13px]" style={{ background: "#FFF5F5", color: "#FF3B30" }}>
              {err}
            </div>
          )}

          <div>
            <label className="block text-[11px] font-semibold mb-1.5 uppercase tracking-wide" style={{ color: "#8E8E93" }}>
              Nom du produit *
            </label>
            <input
              value={name}
              onChange={e => setName(e.target.value)}
              placeholder="Ex : Spray démêlant Iv San Bernard"
              className="w-full rounded-xl px-3.5 py-2.5 text-[13px] outline-none"
              style={{ background: "#F2F2F7", color: "#1C1C1E", border: "1px solid transparent" }}
            />
          </div>

          <div>
            <label className="block text-[11px] font-semibold mb-1.5 uppercase tracking-wide" style={{ color: "#8E8E93" }}>
              Description (optionnel)
            </label>
            <textarea
              value={description}
              onChange={e => setDescription(e.target.value)}
              rows={2}
              placeholder="Courte description du produit…"
              className="w-full rounded-xl px-3.5 py-2.5 text-[13px] outline-none resize-none"
              style={{ background: "#F2F2F7", color: "#1C1C1E" }}
            />
          </div>

          <div>
            <label className="block text-[11px] font-semibold mb-1.5 uppercase tracking-wide" style={{ color: "#8E8E93" }}>
              Prix (€)
            </label>
            <input
              value={priceCents}
              onChange={e => setPriceCents(e.target.value)}
              placeholder="Ex : 18.00"
              inputMode="decimal"
              className="w-full rounded-xl px-3.5 py-2.5 text-[13px] outline-none"
              style={{ background: "#F2F2F7", color: "#1C1C1E" }}
            />
          </div>

          <div>
            <label className="block text-[11px] font-semibold mb-2 uppercase tracking-wide" style={{ color: "#8E8E93" }}>
              Types de pelage concernés
            </label>
            <div className="flex flex-wrap gap-2">
              {COAT_TYPES.map(ct => {
                const active = coatTypes.includes(ct.value);
                return (
                  <button type="button" key={ct.value}
                    onClick={() => toggleCoat(ct.value)}
                    className={cn(
                      "rounded-full px-3 py-1.5 text-[12px] font-semibold transition-all",
                      active ? "text-white" : ""
                    )}
                    style={{
                      background: active ? "#5865F2" : "#F2F2F7",
                      color: active ? "#FFFFFF" : "#8E8E93",
                    }}>
                    {ct.label}
                  </button>
                );
              })}
              <button type="button"
                onClick={() => setCoatTypes([])}
                className="rounded-full px-3 py-1.5 text-[12px] font-semibold transition-all"
                style={{
                  background: coatTypes.length === 0 ? "#5865F2" : "#F2F2F7",
                  color: coatTypes.length === 0 ? "#FFFFFF" : "#8E8E93",
                }}>
                Tous les pelages
              </button>
            </div>
            <p className="mt-1.5 text-[11px]" style={{ color: "#8E8E93" }}>
              Si aucun type sélectionné, le produit apparaît pour tous les chiens.
            </p>
          </div>
        </div>

        <div className="px-5 py-4" style={{ borderTop: "1px solid #F2F2F7" }}>
          <button type="submit" disabled={saving}
            className="w-full rounded-2xl py-3.5 font-bold text-[14px] text-white disabled:opacity-60"
            style={{ background: "#5865F2" }}>
            {saving ? "Enregistrement…" : initial?.id ? "Modifier" : "Ajouter le produit"}
          </button>
        </div>
      </form>
    </div>
  );
}

// ─── Main ──────────────────────────────────────────────────────────────────────

export function ProductsClient({ initial }: { initial: Product[] }) {
  const [products, setProducts] = useState<Product[]>(initial);
  const [showModal, setShowModal] = useState(false);
  const [editing, setEditing] = useState<Product | null>(null);
  const [deleting, setDeleting] = useState<string | null>(null);

  const handleSave = async (data: Omit<Product, "id" | "active">) => {
    if (editing) {
      const res = await fetch(`/api/products/${editing.id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          name: data.name, description: data.description,
          price_cents: data.price_cents, coat_types: data.coat_types,
        }),
      });
      if (!res.ok) throw new Error((await res.json()).error);
      const updated = await res.json();
      setProducts(prev => prev.map(p => p.id === editing.id ? updated : p));
    } else {
      const res = await fetch("/api/products", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(data),
      });
      if (!res.ok) throw new Error((await res.json()).error);
      const created = await res.json();
      setProducts(prev => [...prev, created]);
    }
    setShowModal(false); setEditing(null);
  };

  const handleDelete = async (id: string) => {
    if (!confirm("Supprimer ce produit ?")) return;
    setDeleting(id);
    await fetch(`/api/products/${id}`, { method: "DELETE" });
    setProducts(prev => prev.filter(p => p.id !== id));
    setDeleting(null);
  };

  return (
    <div className="max-w-2xl mx-auto">
      {/* Header */}
      <div className="flex items-center justify-between mb-6">
        <div>
          <h1 className="text-[22px] font-black" style={{ color: "#1C1C1E" }}>Produits</h1>
          <p className="text-[13px] mt-0.5" style={{ color: "#8E8E93" }}>
            Les produits recommandés lors des séances de toilettage
          </p>
        </div>
        <button
          onClick={() => { setEditing(null); setShowModal(true); }}
          className="flex items-center gap-2 rounded-2xl px-4 py-2.5 font-bold text-[13px] text-white"
          style={{ background: "#5865F2" }}>
          <Plus className="h-4 w-4" />
          Ajouter
        </button>
      </div>

      {/* List */}
      {products.length === 0 ? (
        <div className="rounded-3xl p-12 text-center" style={{ background: "#FFFFFF", border: "1px solid #E5E5EA" }}>
          <ShoppingBag className="h-12 w-12 mx-auto mb-3" style={{ color: "#C7C7CC" }} />
          <p className="font-semibold text-[15px] mb-1" style={{ color: "#1C1C1E" }}>Aucun produit</p>
          <p className="text-[13px] mb-4" style={{ color: "#8E8E93" }}>
            Ajoutez les produits que vous recommandez à vos clientes lors des séances.
          </p>
          <button onClick={() => setShowModal(true)}
            className="rounded-2xl px-5 py-2.5 font-bold text-[13px] text-white"
            style={{ background: "#5865F2" }}>
            Ajouter mon premier produit
          </button>
        </div>
      ) : (
        <div className="space-y-2">
          {products.map(p => (
            <div key={p.id}
              className="flex items-center gap-4 rounded-2xl px-5 py-4"
              style={{ background: "#FFFFFF", border: "1px solid #E5E5EA" }}>
              {/* Icon */}
              <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl"
                style={{ background: "#EEF0FF" }}>
                <ShoppingBag className="h-5 w-5" style={{ color: "#5865F2" }} />
              </div>

              {/* Info */}
              <div className="flex-1 min-w-0">
                <p className="font-semibold text-[14px] truncate" style={{ color: "#1C1C1E" }}>{p.name}</p>
                <div className="flex items-center gap-2 mt-0.5 flex-wrap">
                  {p.price_cents && (
                    <span className="text-[12px] font-bold" style={{ color: "#5865F2" }}>
                      {(p.price_cents / 100).toFixed(2).replace(".", ",")} €
                    </span>
                  )}
                  {p.coat_types.length > 0 && (
                    <div className="flex items-center gap-1">
                      <Tag className="h-3 w-3" style={{ color: "#8E8E93" }} />
                      <span className="text-[11px]" style={{ color: "#8E8E93" }}>
                        {p.coat_types.map(c => COAT_TYPES.find(ct => ct.value === c)?.label ?? c).join(", ")}
                      </span>
                    </div>
                  )}
                  {p.coat_types.length === 0 && (
                    <span className="text-[11px]" style={{ color: "#AEAEB2" }}>Tous les pelages</span>
                  )}
                </div>
                {p.description && (
                  <p className="text-[12px] mt-0.5 truncate" style={{ color: "#8E8E93" }}>{p.description}</p>
                )}
              </div>

              {/* Actions */}
              <div className="flex items-center gap-1.5 shrink-0">
                <button onClick={() => { setEditing(p); setShowModal(true); }}
                  className="flex h-8 w-8 items-center justify-center rounded-xl"
                  style={{ background: "#F2F2F7" }}>
                  <Pencil className="h-3.5 w-3.5" style={{ color: "#8E8E93" }} />
                </button>
                <button onClick={() => handleDelete(p.id)}
                  disabled={deleting === p.id}
                  className="flex h-8 w-8 items-center justify-center rounded-xl disabled:opacity-50"
                  style={{ background: "#FFF5F5" }}>
                  <Trash2 className="h-3.5 w-3.5" style={{ color: "#FF3B30" }} />
                </button>
              </div>
            </div>
          ))}
        </div>
      )}

      {/* Modal */}
      {showModal && (
        <ProductModal
          initial={editing ?? undefined}
          onSave={handleSave}
          onClose={() => { setShowModal(false); setEditing(null); }}
        />
      )}
    </div>
  );
}
