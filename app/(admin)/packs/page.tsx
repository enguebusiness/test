"use client";

import { useState, useEffect, useCallback, useTransition, useRef } from "react";
import { Package, Plus, X, Trash2, Check, AlertCircle, ChevronDown, CreditCard, RefreshCw } from "lucide-react";
import { motion } from "framer-motion";
import { listContainer, listItem } from "@/lib/motion";

const T = {
  text: "#1C1C1E", textSec: "#48484A", textTer: "#8E8E93", textQ: "#AEAEB2",
  accent: "#5865F2", accentLight: "#EEF0FF",
  bg: "#F8F9FA", border: "#E5E5EA",
};

const inputStyle: React.CSSProperties = {
  background: "#FAFAFA", border: `1px solid ${T.border}`, color: T.text,
  borderRadius: 12, padding: "10px 14px", fontSize: 14, outline: "none", width: "100%", boxSizing: "border-box",
};

type Customer = { id: string; first_name: string | null; last_name: string | null; email: string };

interface Pack {
  id: string;
  sessions_total: number;
  sessions_used: number;
  price_cents: number;
  paid_at: string | null;
  notes: string | null;
  created_at: string;
  customer: Customer | null;
}

function packStatus(p: Pack): { label: string; color: string; bg: string } {
  const remaining = p.sessions_total - p.sessions_used;
  if (remaining <= 0) return { label: "Épuisé", color: "#8E8E93", bg: "#F2F2F7" };
  if (remaining === 1) return { label: `1 séance restante`, color: "#E07800", bg: "#FFF8F0" };
  return { label: `${remaining} séances restantes`, color: "#15803D", bg: "#E8FAF0" };
}

function formatPrice(cents: number) {
  if (!cents) return "—";
  return `${(cents / 100).toFixed(2).replace(".", ",")} €`;
}

// ─── Customer search dropdown ──────────────────────────────────────────────────

function CustomerPicker({ value, onChange }: {
  value: Customer | null;
  onChange: (c: Customer | null) => void;
}) {
  const [query, setQuery] = useState("");
  const [results, setResults] = useState<Customer[]>([]);
  const [open, setOpen] = useState(false);
  const debounceRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  useEffect(() => {
    if (value) return;
    if (debounceRef.current) clearTimeout(debounceRef.current);
    if (query.length < 2) { setResults([]); return; }
    debounceRef.current = setTimeout(async () => {
      const r = await fetch(`/api/customers?q=${encodeURIComponent(query)}`);
      if (r.ok) setResults((await r.json()).slice(0, 8));
    }, 350);
  }, [query, value]);

  if (value) {
    return (
      <div className="flex items-center gap-2 rounded-xl px-3 py-2.5" style={{ background: T.accentLight, border: `1px solid #C7CCFF` }}>
        <span className="text-sm font-semibold flex-1" style={{ color: T.accent }}>
          {value.first_name} {value.last_name}
          <span className="font-normal ml-2" style={{ color: "#7B84E8" }}>{value.email}</span>
        </span>
        <button onClick={() => onChange(null)}>
          <X className="h-4 w-4" style={{ color: T.accent }} />
        </button>
      </div>
    );
  }

  return (
    <div className="relative">
      <input
        type="text"
        value={query}
        onChange={(e) => { setQuery(e.target.value); setOpen(true); }}
        onFocus={() => setOpen(true)}
        onBlur={() => setTimeout(() => setOpen(false), 160)}
        placeholder="Chercher une cliente…"
        style={inputStyle}
      />
      {open && results.length > 0 && (
        <div className="absolute z-10 left-0 right-0 top-full mt-1 rounded-xl overflow-hidden shadow-lg" style={{ background: "#fff", border: `1px solid ${T.border}` }}>
          {results.map((c) => (
            <button
              key={c.id}
              className="flex flex-col w-full text-left px-4 py-2.5 transition-colors hover:bg-[#F8F9FA]"
              onMouseDown={() => { onChange(c); setQuery(""); setOpen(false); }}
            >
              <span className="text-sm font-semibold" style={{ color: T.text }}>{c.first_name} {c.last_name}</span>
              <span className="text-xs" style={{ color: T.textTer }}>{c.email}</span>
            </button>
          ))}
        </div>
      )}
    </div>
  );
}

// ─── New pack form ─────────────────────────────────────────────────────────────

function NewPackForm({ onCreated }: { onCreated: () => void }) {
  const [customer, setCustomer] = useState<Customer | null>(null);
  const [sessions, setSessions] = useState(5);
  const [priceStr, setPriceStr] = useState("");
  const [paid, setPaid] = useState(true);
  const [notes, setNotes] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [isPending, startTransition] = useTransition();

  const submit = () => {
    if (!customer) { setError("Sélectionnez une cliente"); return; }
    setError(null);
    startTransition(async () => {
      const priceCents = Math.round(parseFloat(priceStr.replace(",", ".") || "0") * 100);
      const res = await fetch("/api/admin/packs", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          customerId:     customer.id,
          sessionsTotal:  sessions,
          priceCents:     isNaN(priceCents) ? 0 : priceCents,
          paidAt:         paid ? new Date().toISOString() : null,
          notes:          notes.trim() || null,
        }),
      });
      if (!res.ok) { setError((await res.json()).error ?? "Erreur"); return; }
      setCustomer(null); setSessions(5); setPriceStr(""); setNotes(""); setPaid(true);
      onCreated();
    });
  };

  return (
    <div className="rounded-2xl p-6 space-y-4" style={{ background: "#fff", border: `1px solid ${T.border}` }}>
      <p className="text-base font-bold" style={{ color: T.text }}>Nouveau pack séances</p>

      <div className="space-y-1.5">
        <label className="text-[10px] font-bold uppercase tracking-widest" style={{ color: T.textQ }}>Cliente</label>
        <CustomerPicker value={customer} onChange={setCustomer} />
      </div>

      <div className="space-y-1.5">
        <label className="text-[10px] font-bold uppercase tracking-widest" style={{ color: T.textQ }}>Nombre de séances</label>
        <div className="flex gap-2">
          {[5, 10, 15, 20].map((n) => (
            <button
              key={n}
              onClick={() => setSessions(n)}
              className="rounded-xl px-5 py-2.5 text-sm font-bold transition-all"
              style={sessions === n
                ? { background: T.accent, color: "#fff" }
                : { background: "#F2F2F7", color: T.textSec }}
            >
              {n}
            </button>
          ))}
          <input
            type="number"
            min="1"
            max="99"
            value={sessions}
            onChange={(e) => setSessions(Math.max(1, parseInt(e.target.value) || 1))}
            className="rounded-xl text-center text-sm font-bold"
            style={{ ...inputStyle, width: 72, padding: "10px 8px" }}
          />
        </div>
      </div>

      <div className="grid gap-4" style={{ gridTemplateColumns: "1fr 1fr" }}>
        <div className="space-y-1.5">
          <label className="text-[10px] font-bold uppercase tracking-widest" style={{ color: T.textQ }}>Prix payé (€)</label>
          <input
            type="text"
            value={priceStr}
            onChange={(e) => setPriceStr(e.target.value)}
            placeholder="ex : 120,00"
            style={inputStyle}
          />
        </div>
        <div className="space-y-1.5">
          <label className="text-[10px] font-bold uppercase tracking-widest" style={{ color: T.textQ }}>Notes (facultatif)</label>
          <input
            type="text"
            value={notes}
            onChange={(e) => setNotes(e.target.value)}
            placeholder="ex : espèces, CB…"
            style={inputStyle}
          />
        </div>
      </div>

      <div className="flex items-center gap-3">
        <button
          role="switch"
          aria-checked={paid}
          onClick={() => setPaid(!paid)}
          className="relative h-6 w-11 rounded-full transition-colors"
          style={{ background: paid ? "#22C55E" : "#E5E5EA" }}
        >
          <span
            className="absolute top-0.5 h-5 w-5 rounded-full bg-white shadow transition-transform"
            style={{ transform: paid ? "translateX(20px)" : "translateX(2px)" }}
          />
        </button>
        <span className="text-sm" style={{ color: T.textSec }}>
          {paid ? "Réglé en boutique" : "Paiement en attente"}
        </span>
      </div>

      {error && (
        <div className="flex items-center gap-2 rounded-xl px-4 py-3 text-sm" style={{ background: "#FFF5F5", border: "1px solid #FFD0D0", color: "#FF3B30" }}>
          <AlertCircle className="h-4 w-4 shrink-0" /> {error}
        </div>
      )}

      <button
        onClick={submit}
        disabled={isPending || !customer}
        className="flex w-full items-center justify-center gap-2 rounded-xl py-3 text-sm font-bold transition-all disabled:opacity-30"
        style={{ background: T.accent, color: "#fff" }}
      >
        {isPending
          ? <><RefreshCw className="h-4 w-4 animate-spin" /> Création…</>
          : <><Plus className="h-4 w-4" /> Créer le pack</>
        }
      </button>
    </div>
  );
}

// ─── Pack card ─────────────────────────────────────────────────────────────────

function PackCard({ pack, onDelete }: { pack: Pack; onDelete: () => void }) {
  const { label, color, bg } = packStatus(pack);
  const remaining = pack.sessions_total - pack.sessions_used;
  const pct = pack.sessions_total > 0 ? Math.round((pack.sessions_used / pack.sessions_total) * 100) : 0;
  const [deleting, setDeleting] = useState(false);

  const handleDelete = async () => {
    if (!confirm("Supprimer ce pack ? Cette action est irréversible.")) return;
    setDeleting(true);
    await fetch(`/api/admin/packs/${pack.id}`, { method: "DELETE" });
    onDelete();
  };

  return (
    <div className="rounded-2xl p-5" style={{ background: "#fff", border: `1px solid ${T.border}` }}>
      <div className="flex items-start justify-between gap-3 mb-4">
        <div className="min-w-0">
          <p className="text-sm font-bold truncate" style={{ color: T.text }}>
            {pack.customer?.first_name ?? ""} {pack.customer?.last_name ?? ""}
          </p>
          <p className="text-xs truncate" style={{ color: T.textTer }}>{pack.customer?.email}</p>
        </div>
        <div className="flex items-center gap-2 shrink-0">
          <span className="rounded-full px-3 py-1 text-xs font-semibold" style={{ color, background: bg }}>
            {label}
          </span>
          <button
            onClick={handleDelete}
            disabled={deleting}
            className="flex h-7 w-7 items-center justify-center rounded-lg transition-colors hover:bg-[#FFF5F5]"
          >
            <Trash2 className="h-3.5 w-3.5" style={{ color: deleting ? T.textQ : "#FF3B30" }} />
          </button>
        </div>
      </div>

      {/* Progress bar */}
      <div className="mb-3">
        <div className="flex items-center justify-between mb-1.5">
          <span className="text-xs font-semibold" style={{ color: T.textSec }}>
            {pack.sessions_used} / {pack.sessions_total} séances utilisées
          </span>
          <span className="text-xs" style={{ color: T.textTer }}>{pct}%</span>
        </div>
        <div className="h-2 rounded-full overflow-hidden" style={{ background: "#F2F2F7" }}>
          <div
            className="h-full rounded-full transition-all"
            style={{ width: `${pct}%`, background: remaining > 0 ? T.accent : "#AEAEB2" }}
          />
        </div>
      </div>

      {/* Details row */}
      <div className="flex items-center gap-4">
        {pack.price_cents > 0 && (
          <div className="flex items-center gap-1">
            <CreditCard className="h-3.5 w-3.5" style={{ color: T.textTer }} />
            <span className="text-xs font-medium" style={{ color: T.textSec }}>{formatPrice(pack.price_cents)}</span>
          </div>
        )}
        {pack.paid_at && (
          <div className="flex items-center gap-1">
            <Check className="h-3.5 w-3.5" style={{ color: "#15803D" }} />
            <span className="text-xs font-medium" style={{ color: "#15803D" }}>Réglé</span>
          </div>
        )}
        {pack.notes && (
          <span className="text-xs" style={{ color: T.textTer }}>{pack.notes}</span>
        )}
        <span className="ml-auto text-[11px]" style={{ color: T.textQ }}>
          {new Date(pack.created_at).toLocaleDateString("fr-FR")}
        </span>
      </div>
    </div>
  );
}

// ─── Page ──────────────────────────────────────────────────────────────────────

export default function PacksPage() {
  const [packs, setPacks] = useState<Pack[]>([]);
  const [loading, setLoading] = useState(true);
  const [showNew, setShowNew] = useState(false);
  const [filterActive, setFilterActive] = useState(false);

  const fetchPacks = useCallback(() => {
    setLoading(true);
    const url = filterActive ? "/api/admin/packs?activeOnly=true" : "/api/admin/packs";
    fetch(url)
      .then((r) => r.json())
      .then(setPacks)
      .finally(() => setLoading(false));
  }, [filterActive]);

  useEffect(() => { fetchPacks(); }, [fetchPacks]);

  const activePacks  = packs.filter((p) => p.sessions_used < p.sessions_total);
  const expiredPacks = packs.filter((p) => p.sessions_used >= p.sessions_total);

  return (
    <motion.div
      style={{ maxWidth: 720, margin: "0 auto" }}
      className="space-y-8"
      initial={{ opacity: 0, y: 12 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.3, ease: [0.16, 1, 0.3, 1] }}
    >
      <div className="flex items-start justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold" style={{ color: T.text }}>Packs séances</h1>
          <p className="mt-1 text-sm" style={{ color: T.textTer }}>
            Vendez des packs prépayés à vos clientes (5, 10 séances…). Les séances sont débitées automatiquement quand vous marquez un RDV comme terminé.
          </p>
        </div>
        <button
          onClick={() => setShowNew(!showNew)}
          className="flex items-center gap-2 rounded-xl px-4 py-2.5 text-sm font-bold shrink-0 transition-all"
          style={showNew
            ? { background: "#F2F2F7", color: T.textSec }
            : { background: T.accent, color: "#fff" }}
        >
          {showNew ? <X className="h-4 w-4" /> : <Plus className="h-4 w-4" />}
          {showNew ? "Annuler" : "Nouveau pack"}
        </button>
      </div>

      {/* Stats */}
      <div className="grid gap-4" style={{ gridTemplateColumns: "1fr 1fr 1fr" }}>
        {[
          { label: "Packs actifs", value: activePacks.length, color: "#5865F2", bg: "#EEF0FF" },
          { label: "Séances restantes", value: activePacks.reduce((a, p) => a + (p.sessions_total - p.sessions_used), 0), color: "#22C55E", bg: "#E8FAF0" },
          { label: "Packs épuisés", value: expiredPacks.length, color: "#8E8E93", bg: "#F2F2F7" },
        ].map(({ label, value, color, bg }) => (
          <div key={label} className="rounded-2xl p-5" style={{ background: "#fff", border: `1px solid ${T.border}` }}>
            <p className="text-2xl font-black" style={{ color: T.text }}>{loading ? "…" : value}</p>
            <p className="text-xs mt-0.5" style={{ color: T.textTer }}>{label}</p>
            <div className="mt-3 h-1 rounded-full" style={{ background: bg, maxWidth: 40 }} />
          </div>
        ))}
      </div>

      {showNew && <NewPackForm onCreated={() => { fetchPacks(); setShowNew(false); }} />}

      {/* Filter */}
      <div className="flex items-center gap-2">
        {[
          { label: "Tous", active: !filterActive },
          { label: "Actifs seulement", active: filterActive },
        ].map(({ label, active }) => (
          <button
            key={label}
            onClick={() => setFilterActive(label !== "Tous")}
            className="rounded-xl px-3 py-1.5 text-xs font-semibold transition-all"
            style={active
              ? { background: T.accent, color: "#fff" }
              : { background: "#F2F2F7", color: T.textSec }}
          >
            {label}
          </button>
        ))}
        <span className="ml-auto text-xs" style={{ color: T.textTer }}>
          {loading ? "Chargement…" : `${packs.length} pack${packs.length !== 1 ? "s" : ""}`}
        </span>
      </div>

      {/* Pack list */}
      {loading ? (
        <div className="flex items-center justify-center py-16">
          <RefreshCw className="h-6 w-6 animate-spin" style={{ color: T.textQ }} />
        </div>
      ) : packs.length === 0 ? (
        <div className="flex flex-col items-center justify-center gap-3 py-16">
          <div className="flex h-16 w-16 items-center justify-center rounded-full" style={{ background: T.accentLight }}>
            <Package className="h-8 w-8" style={{ color: T.accent }} />
          </div>
          <p className="text-base font-bold" style={{ color: T.text }}>Aucun pack pour l'instant</p>
          <p className="text-sm" style={{ color: T.textTer }}>Créez votre premier pack séances prépayé.</p>
          <button
            onClick={() => setShowNew(true)}
            className="mt-2 rounded-xl px-5 py-2.5 text-sm font-bold"
            style={{ background: T.accent, color: "#fff" }}
          >
            Créer un pack
          </button>
        </div>
      ) : (
        <motion.div
          className="space-y-3"
          variants={listContainer}
          initial="hidden"
          animate="show"
        >
          {packs.map((p) => (
            <motion.div key={p.id} variants={listItem}>
              <PackCard pack={p} onDelete={fetchPacks} />
            </motion.div>
          ))}
        </motion.div>
      )}
    </motion.div>
  );
}
