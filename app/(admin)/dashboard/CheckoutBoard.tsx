"use client";

import { useState, useEffect, useRef, useCallback } from "react";
import Link from "next/link";
import {
  ShoppingCart,
  User,
  Search,
  X,
  Check,
  Loader2,
  Wifi,
  WifiOff,
  Clock,
  Plus,
} from "lucide-react";
import { SellerSpeedBoard } from "./SellerSpeedBoard";

const T = {
  text: "#1C1C1E",
  textSec: "#48484A",
  textTer: "#8E8E93",
  accent: "#5865F2",
  accentLight: "#EEF0FF",
  green: "#34C759",
  greenLight: "#E8FAF0",
  border: "#E5E5EA",
  bg: "#F2F2F7",
  surface: "#FFFFFF",
};

interface Props {
  hasPosConnection: boolean;
  shopId: string;
  visitTags: string[];
  rewardThreshold: number;
  loyaltyMode: "visits" | "points";
}

interface PendingTransaction {
  id: string;
  external_id: string;
  amount_cents: number;
  currency: string;
  transacted_at: string;
  items: { name: string; quantity: number; price_cents: number }[];
}

interface CustomerResult {
  id: string;
  first_name: string | null;
  last_name: string | null;
  email: string;
}

// ─── Sous-composant : carte transaction ──────────────────────────────────────

function TransactionCard({
  tx,
  onAssign,
  onIgnore,
}: {
  tx: PendingTransaction;
  onAssign: (tx: PendingTransaction) => void;
  onIgnore: (id: string) => void;
}) {
  const amountEur = (tx.amount_cents / 100).toLocaleString("fr-FR", {
    style: "currency",
    currency: tx.currency ?? "EUR",
  });
  const hour = new Date(tx.transacted_at).toLocaleTimeString("fr-FR", {
    hour: "2-digit",
    minute: "2-digit",
  });

  return (
    <div
      className="rounded-xl p-4"
      style={{ background: T.surface, border: `1px solid ${T.border}` }}
    >
      {/* En-tête montant + heure */}
      <div className="flex items-start justify-between mb-3">
        <span className="text-2xl font-bold" style={{ color: T.text }}>
          {amountEur}
        </span>
        <span
          className="flex items-center gap-1 text-xs font-medium"
          style={{ color: T.textTer }}
        >
          <Clock className="h-3.5 w-3.5" />
          {hour}
        </span>
      </div>

      {/* Items */}
      {tx.items && tx.items.length > 0 && (
        <ul className="mb-4 space-y-1">
          {tx.items.map((item, idx) => {
            const itemPrice = (item.price_cents / 100).toLocaleString("fr-FR", {
              style: "currency",
              currency: tx.currency ?? "EUR",
            });
            return (
              <li key={idx} className="text-sm" style={{ color: T.textSec }}>
                {item.name} · {item.quantity} × {itemPrice}
              </li>
            );
          })}
        </ul>
      )}

      {/* Actions */}
      <div className="flex gap-2">
        <button
          onClick={() => onAssign(tx)}
          className="flex flex-1 items-center justify-center gap-2 rounded-lg py-2.5 text-sm font-semibold transition-all active:scale-95"
          style={{ background: T.accent, color: "#FFFFFF" }}
        >
          <User className="h-4 w-4" />
          Assigner à une cliente
        </button>
        <button
          onClick={() => onIgnore(tx.id)}
          className="flex items-center justify-center gap-2 rounded-lg px-3 py-2.5 text-sm font-medium transition-all active:scale-95"
          style={{ background: T.bg, color: T.textSec, border: `1px solid ${T.border}` }}
        >
          <X className="h-4 w-4" />
        </button>
      </div>
    </div>
  );
}

// ─── Sous-composant : bottom sheet assignation ───────────────────────────────

function AssignSheet({
  tx,
  onClose,
  onSuccess,
}: {
  tx: PendingTransaction;
  onClose: () => void;
  onSuccess: (id: string) => void;
}) {
  const [query, setQuery] = useState("");
  const [results, setResults] = useState<CustomerResult[]>([]);
  const [searching, setSearching] = useState(false);
  const [assigning, setAssigning] = useState(false);
  const [toast, setToast] = useState<string | null>(null);
  const debounceRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  useEffect(() => {
    if (query.trim().length < 2) {
      setResults([]);
      return;
    }
    if (debounceRef.current) clearTimeout(debounceRef.current);
    debounceRef.current = setTimeout(async () => {
      setSearching(true);
      try {
        const res = await fetch(`/api/admin/customers?q=${encodeURIComponent(query.trim())}`);
        const json = await res.json();
        setResults(json.customers ?? []);
      } finally {
        setSearching(false);
      }
    }, 300);
    return () => {
      if (debounceRef.current) clearTimeout(debounceRef.current);
    };
  }, [query]);

  async function handleSelect(customer: CustomerResult) {
    setAssigning(true);
    try {
      const res = await fetch("/api/admin/pos/assign", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ transactionId: tx.id, customerId: customer.id }),
      });
      if (res.ok) {
        const name = [customer.first_name, customer.last_name].filter(Boolean).join(" ") || customer.email;
        setToast(`Passage attribué à ${name}`);
        setTimeout(() => {
          onSuccess(tx.id);
        }, 900);
      } else {
        const err = await res.json();
        setToast(err.error ?? "Erreur lors de l'attribution");
        setAssigning(false);
      }
    } catch {
      setToast("Erreur réseau");
      setAssigning(false);
    }
  }

  const fullName = (c: CustomerResult) =>
    [c.first_name, c.last_name].filter(Boolean).join(" ") || c.email;

  return (
    <>
      {/* Overlay */}
      <div
        className="fixed inset-0 z-40"
        style={{ background: "rgba(0,0,0,0.4)" }}
        onClick={onClose}
      />

      {/* Sheet */}
      <div
        className="fixed bottom-0 left-0 right-0 z-50 rounded-t-2xl p-5 pb-8"
        style={{ background: T.surface, maxHeight: "80vh", overflowY: "auto" }}
      >
        {/* Handle */}
        <div
          className="mx-auto mb-4 rounded-full"
          style={{ width: 36, height: 4, background: T.border }}
        />

        <h2 className="text-base font-bold mb-4" style={{ color: T.text }}>
          Assigner la transaction
        </h2>

        {/* Montant */}
        <div
          className="rounded-xl p-3 mb-4"
          style={{ background: T.bg }}
        >
          <span className="text-lg font-bold" style={{ color: T.text }}>
            {(tx.amount_cents / 100).toLocaleString("fr-FR", {
              style: "currency",
              currency: tx.currency ?? "EUR",
            })}
          </span>
          {tx.items?.[0] && (
            <p className="text-sm mt-0.5" style={{ color: T.textSec }}>
              {tx.items[0].name}
              {tx.items.length > 1 ? ` + ${tx.items.length - 1} article(s)` : ""}
            </p>
          )}
        </div>

        {/* Recherche */}
        <div
          className="flex items-center gap-2 rounded-xl px-3 mb-4"
          style={{ background: T.bg, border: `1px solid ${T.border}` }}
        >
          {searching ? (
            <Loader2 className="h-4 w-4 animate-spin" style={{ color: T.textTer }} />
          ) : (
            <Search className="h-4 w-4" style={{ color: T.textTer }} />
          )}
          <input
            autoFocus
            type="text"
            placeholder="Rechercher une cliente..."
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            className="flex-1 bg-transparent py-3 text-sm outline-none"
            style={{ color: T.text }}
          />
          {query && (
            <button onClick={() => setQuery("")}>
              <X className="h-4 w-4" style={{ color: T.textTer }} />
            </button>
          )}
        </div>

        {/* Résultats */}
        {results.length > 0 && (
          <ul className="space-y-2">
            {results.map((c) => (
              <li key={c.id}>
                <button
                  disabled={assigning}
                  onClick={() => handleSelect(c)}
                  className="flex w-full items-center gap-3 rounded-xl px-3 py-3 text-left transition-all active:scale-95"
                  style={{ background: T.bg }}
                >
                  <div
                    className="flex h-9 w-9 items-center justify-center rounded-full text-sm font-semibold"
                    style={{ background: T.accentLight, color: T.accent }}
                  >
                    {(c.first_name?.[0] ?? c.email[0]).toUpperCase()}
                  </div>
                  <div className="flex-1 min-w-0">
                    <p className="text-sm font-semibold truncate" style={{ color: T.text }}>
                      {fullName(c)}
                    </p>
                    <p className="text-xs truncate" style={{ color: T.textTer }}>
                      {c.email}
                    </p>
                  </div>
                  {assigning ? (
                    <Loader2 className="h-4 w-4 animate-spin" style={{ color: T.textTer }} />
                  ) : (
                    <Check className="h-4 w-4" style={{ color: T.textTer }} />
                  )}
                </button>
              </li>
            ))}
          </ul>
        )}

        {query.trim().length >= 2 && !searching && results.length === 0 && (
          <p className="text-center text-sm py-4" style={{ color: T.textTer }}>
            Aucune cliente trouvée
          </p>
        )}

        {/* Toast */}
        {toast && (
          <div
            className="mt-4 rounded-xl p-3 text-center text-sm font-medium"
            style={{ background: T.greenLight, color: T.green }}
          >
            {toast}
          </div>
        )}
      </div>
    </>
  );
}

// ─── Mode SumUp ───────────────────────────────────────────────────────────────

function SumUpMode({
  shopId,
  visitTags,
  rewardThreshold,
  loyaltyMode,
}: {
  shopId: string;
  visitTags: string[];
  rewardThreshold: number;
  loyaltyMode: "visits" | "points";
}) {
  const [transactions, setTransactions] = useState<PendingTransaction[]>([]);
  const [loading, setLoading] = useState(true);
  const [assignTarget, setAssignTarget] = useState<PendingTransaction | null>(null);
  const [showManual, setShowManual] = useState(false);
  const [ignoring, setIgnoring] = useState<string | null>(null);

  const fetchPending = useCallback(async () => {
    try {
      const res = await fetch("/api/admin/pos/pending");
      if (res.ok) {
        const json = await res.json();
        setTransactions(json.transactions ?? []);
      }
    } finally {
      setLoading(false);
    }
  }, []);

  // Premier chargement + polling toutes les 5s
  useEffect(() => {
    fetchPending();
    const interval = setInterval(fetchPending, 5000);
    return () => clearInterval(interval);
  }, [fetchPending]);

  async function handleIgnore(id: string) {
    setIgnoring(id);
    try {
      await fetch("/api/admin/pos/assign", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ transactionId: id, action: "ignore" }),
      });
      setTransactions((prev) => prev.filter((t) => t.id !== id));
    } finally {
      setIgnoring(null);
    }
  }

  function handleAssignSuccess(id: string) {
    setTransactions((prev) => prev.filter((t) => t.id !== id));
    setAssignTarget(null);
  }

  return (
    <div>
      {/* Header statut SumUp */}
      <div
        className="rounded-xl p-4 mb-4"
        style={{ background: T.greenLight, border: `1px solid ${T.green}22` }}
      >
        <div className="flex items-center gap-2 mb-1">
          <Wifi className="h-4 w-4" style={{ color: T.green }} />
          <span className="text-sm font-semibold" style={{ color: T.green }}>
            Connecté à SumUp
          </span>
          {transactions.length > 0 && (
            <span
              className="ml-auto rounded-full px-2.5 py-0.5 text-xs font-bold"
              style={{ background: T.accent, color: "#FFFFFF" }}
            >
              {transactions.length}
            </span>
          )}
        </div>
        <p className="text-xs" style={{ color: T.textSec }}>
          Les encaissements apparaissent automatiquement
        </p>
      </div>

      {/* Liste transactions */}
      {loading ? (
        <div className="flex items-center justify-center py-12">
          <Loader2 className="h-6 w-6 animate-spin" style={{ color: T.textTer }} />
        </div>
      ) : transactions.length === 0 ? (
        <div
          className="flex flex-col items-center justify-center rounded-xl py-16 text-center"
          style={{ background: T.bg, border: `1px dashed ${T.border}` }}
        >
          <ShoppingCart className="h-10 w-10 mb-3" style={{ color: T.textTer }} />
          <p className="text-sm font-medium mb-1" style={{ color: T.textSec }}>
            En attente d'une vente
          </p>
          <p className="text-xs" style={{ color: T.textTer }}>
            Les transactions de votre terminal apparaîtront ici
          </p>
        </div>
      ) : (
        <div className="space-y-3">
          {transactions.map((tx) => (
            <div key={tx.id} style={{ opacity: ignoring === tx.id ? 0.5 : 1 }}>
              <TransactionCard
                tx={tx}
                onAssign={setAssignTarget}
                onIgnore={handleIgnore}
              />
            </div>
          ))}
        </div>
      )}

      {/* Bouton fallback manuel */}
      <div className="mt-6">
        <button
          onClick={() => setShowManual((v) => !v)}
          className="flex w-full items-center justify-center gap-2 rounded-xl py-3 text-sm font-medium transition-all"
          style={{ background: T.bg, color: T.textSec, border: `1px solid ${T.border}` }}
        >
          <Plus className="h-4 w-4" />
          {showManual ? "Masquer la saisie manuelle" : "Ajouter manuellement"}
        </button>

        {showManual && (
          <div className="mt-4">
            <SellerSpeedBoard
              shopId={shopId}
              visitTags={visitTags}
              rewardThreshold={rewardThreshold}
              loyaltyMode={loyaltyMode}
              shopType="retail"
            />
          </div>
        )}
      </div>

      {/* Bottom sheet assignation */}
      {assignTarget && (
        <AssignSheet
          tx={assignTarget}
          onClose={() => setAssignTarget(null)}
          onSuccess={handleAssignSuccess}
        />
      )}
    </div>
  );
}

// ─── Mode Manuel ─────────────────────────────────────────────────────────────

function ManualMode({
  shopId,
  visitTags,
  rewardThreshold,
  loyaltyMode,
}: {
  shopId: string;
  visitTags: string[];
  rewardThreshold: number;
  loyaltyMode: "visits" | "points";
}) {
  return (
    <div>
      {/* Bannière info */}
      <div
        className="rounded-xl p-4 mb-6 flex items-start gap-3"
        style={{ background: T.bg, border: `1px solid ${T.border}` }}
      >
        <WifiOff className="h-5 w-5 mt-0.5 shrink-0" style={{ color: T.textTer }} />
        <div>
          <p className="text-sm font-semibold mb-0.5" style={{ color: T.text }}>
            Encaissement manuel
          </p>
          <p className="text-xs leading-relaxed mb-2" style={{ color: T.textSec }}>
            Aucune caisse connectée — ajoutez les passages manuellement depuis la vue vendeur
          </p>
          <Link
            href="/admin/settings/caisse"
            className="inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-semibold transition-all"
            style={{ background: T.accentLight, color: T.accent }}
          >
            Connecter une caisse
          </Link>
        </div>
      </div>

      <SellerSpeedBoard
        shopId={shopId}
        visitTags={visitTags}
        rewardThreshold={rewardThreshold}
        loyaltyMode={loyaltyMode}
        shopType="retail"
      />
    </div>
  );
}

// ─── Export principal ─────────────────────────────────────────────────────────

export function CheckoutBoard({
  hasPosConnection,
  shopId,
  visitTags,
  rewardThreshold,
  loyaltyMode,
}: Props) {
  if (hasPosConnection) {
    return (
      <SumUpMode
        shopId={shopId}
        visitTags={visitTags}
        rewardThreshold={rewardThreshold}
        loyaltyMode={loyaltyMode}
      />
    );
  }

  return (
    <ManualMode
      shopId={shopId}
      visitTags={visitTags}
      rewardThreshold={rewardThreshold}
      loyaltyMode={loyaltyMode}
    />
  );
}
