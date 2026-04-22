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
  Repeat2,
  RotateCcw,
  ChevronDown,
} from "lucide-react";
import { SellerSpeedBoard, NewCustomerModal } from "./SellerSpeedBoard";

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

interface LoyaltyReward {
  id: string;
  name: string;
  points_cost: number;
}

interface Props {
  hasPosConnection: boolean;
  shopId: string;
  visitTags: string[];
  rewardThreshold: number;
  loyaltyMode: "visits" | "points";
  loyaltyRewards?: LoyaltyReward[];
}

interface PendingTransaction {
  id: string;
  external_id: string;
  amount_cents: number;
  currency: string;
  transacted_at: string;
  items: { name: string; quantity: number; price_cents: number }[];
  type?: string;
  customer_name?: string | null;
  loyalty_reversed?: string | null;
  dismissed_at?: string | null;
}

interface CustomerResult {
  id: string;
  first_name: string | null;
  last_name: string | null;
  email: string;
  points_balance: number | null;
  visit_count: number | null;
  birth_month_day?: string | null;
  email_bounce_at?: string | null;
  email_bounce_reason?: string | null;
}

/** Retourne le nombre de jours entre aujourd'hui et l'anniversaire (MM-DD), en tenant compte du calendrier circulaire. Négatif = passé récemment. */
function birthdayDaysOffset(birthMonthDay: string): number {
  const today = new Date();
  const [mm, dd] = birthMonthDay.split("-").map(Number);
  const thisYear = new Date(today.getFullYear(), mm - 1, dd);
  const diffMs = thisYear.getTime() - today.setHours(0, 0, 0, 0);
  const diffDays = Math.round(diffMs / 86400000);
  // Si trop loin dans l'année courante, vérifier l'autre côté
  if (diffDays > 180) return diffDays - 365;
  if (diffDays < -180) return diffDays + 365;
  return diffDays;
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

// ─── Sous-composant : carte remboursement ────────────────────────────────────

function RefundCard({
  tx,
  onAcknowledge,
}: {
  tx: PendingTransaction;
  onAcknowledge: (id: string) => void;
}) {
  const [loading, setLoading] = useState(false);
  const amountEur = (tx.amount_cents / 100).toLocaleString("fr-FR", {
    style: "currency",
    currency: tx.currency ?? "EUR",
  });
  const hour = new Date(tx.transacted_at).toLocaleTimeString("fr-FR", {
    hour: "2-digit",
    minute: "2-digit",
  });

  const handleAcknowledge = async () => {
    setLoading(true);
    await fetch("/api/admin/pos/assign", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ transactionId: tx.id, action: "acknowledge_refund" }),
    });
    onAcknowledge(tx.id);
  };

  return (
    <div
      className="rounded-xl overflow-hidden"
      style={{ border: "2px solid #FF3B30" }}
    >
      {/* Header */}
      <div className="px-4 py-2 flex items-center gap-2" style={{ background: "#FFF1F0" }}>
        <span className="flex items-center gap-1.5 text-sm font-bold" style={{ color: "#FF3B30" }}><Repeat2 className="h-3.5 w-3.5" /> Remboursement SumUp</span>
        <span className="ml-auto text-xs" style={{ color: "#FF3B30", opacity: 0.7 }}>{hour}</span>
      </div>

      {/* Body */}
      <div className="px-4 py-3 space-y-2.5" style={{ background: T.surface }}>
        <div className="flex items-center justify-between">
          <span className="text-2xl font-bold" style={{ color: "#FF3B30" }}>-{amountEur}</span>
          {tx.customer_name && (
            <span className="text-sm font-semibold" style={{ color: T.text }}>{tx.customer_name}</span>
          )}
        </div>

        {tx.loyalty_reversed && (
          <div
            className="rounded-lg px-3 py-2 text-sm"
            style={{ background: "#FFF1F0", border: "1px solid #FECACA", color: "#DC2626" }}
          >
            Fidélité ajustée automatiquement : <strong>{tx.loyalty_reversed}</strong>
          </div>
        )}

        {!tx.customer_name && (
          <p className="text-xs" style={{ color: T.textTer }}>
            Cliente non identifiée — aucun ajustement fidélité appliqué
          </p>
        )}

        <button
          onClick={handleAcknowledge}
          disabled={loading}
          className="flex w-full items-center justify-center gap-2 rounded-lg py-2.5 text-sm font-bold disabled:opacity-40"
          style={{ background: "#FF3B30", color: "#FFFFFF" }}
        >
          {loading ? <Loader2 className="h-4 w-4 animate-spin" /> : <Check className="h-4 w-4" />}
          Compris, traité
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

// ─── Recherche client (pré-sélection avant paiement) ─────────────────────────

function CustomerSearch({
  onSelect,
}: {
  onSelect: (c: CustomerResult) => void;
}) {
  const [query, setQuery] = useState("");
  const [results, setResults] = useState<CustomerResult[]>([]);
  const [searching, setSearching] = useState(false);
  const debounceRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  useEffect(() => {
    if (query.trim().length < 2) { setResults([]); return; }
    if (debounceRef.current) clearTimeout(debounceRef.current);
    debounceRef.current = setTimeout(async () => {
      setSearching(true);
      try {
        const res = await fetch(`/api/admin/customers?q=${encodeURIComponent(query.trim())}`);
        const json = await res.json();
        setResults(json.customers ?? []);
      } finally { setSearching(false); }
    }, 300);
    return () => { if (debounceRef.current) clearTimeout(debounceRef.current); };
  }, [query]);

  const fullName = (c: CustomerResult) =>
    [c.first_name, c.last_name].filter(Boolean).join(" ") || c.email;

  return (
    <div>
      <div
        className="flex items-center gap-2 rounded-xl px-3"
        style={{ background: T.bg, border: `1px solid ${T.border}` }}
      >
        {searching ? (
          <Loader2 className="h-4 w-4 animate-spin shrink-0" style={{ color: T.textTer }} />
        ) : (
          <Search className="h-4 w-4 shrink-0" style={{ color: T.textTer }} />
        )}
        <input
          type="text"
          placeholder="Rechercher la cliente..."
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          className="flex-1 bg-transparent py-3 text-sm outline-none"
          style={{ color: T.text }}
        />
        {query && (
          <button onClick={() => { setQuery(""); setResults([]); }}>
            <X className="h-4 w-4" style={{ color: T.textTer }} />
          </button>
        )}
      </div>

      {results.length > 0 && (
        <ul className="mt-2 space-y-1.5">
          {results.map((c) => (
            <li key={c.id}>
              <button
                onClick={() => { onSelect(c); setQuery(""); setResults([]); }}
                className="flex w-full items-center gap-3 rounded-xl px-3 py-2.5 text-left transition-all active:scale-95"
                style={{ background: T.surface, border: `1px solid ${T.border}` }}
              >
                <div
                  className="flex h-8 w-8 items-center justify-center rounded-full text-xs font-semibold shrink-0"
                  style={{ background: T.accentLight, color: T.accent }}
                >
                  {(c.first_name?.[0] ?? c.email[0]).toUpperCase()}
                </div>
                <div className="flex-1 min-w-0">
                  <p className="text-sm font-semibold truncate" style={{ color: T.text }}>{fullName(c)}</p>
                  <p className="text-xs truncate" style={{ color: T.textTer }}>{c.email}</p>
                </div>
              </button>
            </li>
          ))}
        </ul>
      )}

      {query.trim().length >= 2 && !searching && results.length === 0 && (
        <p className="mt-2 text-center text-sm py-3" style={{ color: T.textTer }}>Aucune cliente trouvée</p>
      )}
    </div>
  );
}

// ─── Mode SumUp ───────────────────────────────────────────────────────────────

function SumUpMode({
  shopId,
  visitTags,
  rewardThreshold,
  loyaltyMode,
  loyaltyRewards = [],
  onForceManual,
}: {
  shopId: string;
  visitTags: string[];
  rewardThreshold: number;
  loyaltyMode: "visits" | "points";
  loyaltyRewards: LoyaltyReward[];
  onForceManual: () => void;
}) {
  const [transactions, setTransactions] = useState<PendingTransaction[]>([]);
  const [dismissedTxs, setDismissedTxs] = useState<PendingTransaction[]>([]);
  const [loading, setLoading] = useState(true);
  const [assignTarget, setAssignTarget] = useState<PendingTransaction | null>(null);
  const [showManual, setShowManual] = useState(false);
  const [ignoring, setIgnoring] = useState<string | null>(null);
  const [showNewCustomer, setShowNewCustomer] = useState(false);
  const [showDismissed, setShowDismissed] = useState(false);

  // Client pré-sélectionné avant encaissement
  const [preSelected, setPreSelected] = useState<CustomerResult | null>(null);
  const [successToast, setSuccessToast] = useState<string | null>(null);

  // Transaction à confirmer (pré-sélection + transaction arrivée)
  const [pendingConfirm, setPendingConfirm] = useState<{ tx: PendingTransaction; customer: CustomerResult } | null>(null);
  const [confirming, setConfirming] = useState(false);

  // Rachat de points
  const [redeemingId, setRedeemingId] = useState<string | null>(null);
  const [confirmRedeemId, setConfirmRedeemId] = useState<string | null>(null);
  const [customerBalance, setCustomerBalance] = useState<number | null>(null);

  // Bon anniversaire actif
  const [birthVoucher, setBirthVoucher] = useState<{ id: string; label: string; expires_at: string } | null>(null);
  const [usingBirthVoucher, setUsingBirthVoucher] = useState(false);

  // Correction email bounce
  const [showEmailFix, setShowEmailFix] = useState(false);
  const [emailFixValue, setEmailFixValue] = useState("");
  const [emailFixSaving, setEmailFixSaving] = useState(false);

  // IDs déjà vus — pour détecter les nouvelles transactions
  const knownIdsRef = useRef<Set<string>>(new Set());
  const preSelectedRef = useRef<CustomerResult | null>(null);
  useEffect(() => { preSelectedRef.current = preSelected; }, [preSelected]);

  const fetchPending = useCallback(async () => {
    try {
      const res = await fetch("/api/admin/pos/pending");
      if (!res.ok) return;
      const json = await res.json();
      const incoming: PendingTransaction[] = json.transactions ?? [];
      const incomingDismissed: PendingTransaction[] = json.dismissedTransactions ?? [];

      // Détecter les nouvelles transactions
      const newTxs = incoming.filter((t) => !knownIdsRef.current.has(t.id));
      incoming.forEach((t) => knownIdsRef.current.add(t.id));

      // Si un client est pré-sélectionné et une nouvelle transaction arrive → demander confirmation
      if (newTxs.length > 0 && preSelectedRef.current && !pendingConfirm) {
        setPendingConfirm({ tx: newTxs[0], customer: preSelectedRef.current });
      }

      setTransactions(incoming);
      setDismissedTxs(incomingDismissed);
    } finally {
      setLoading(false);
    }
  }, [pendingConfirm]); // eslint-disable-line react-hooks/exhaustive-deps

  // Sync balance + bon anniversaire quand le client change
  useEffect(() => {
    if (!preSelected) { setCustomerBalance(null); setConfirmRedeemId(null); setBirthVoucher(null); setShowEmailFix(false); return; }
    setCustomerBalance(preSelected.points_balance ?? 0);
    fetch(`/api/admin/birthday-vouchers?customerId=${preSelected.id}`)
      .then(r => r.json())
      .then(data => {
        const active = (data.vouchers ?? []).find(
          (v: { used_at: string | null; expires_at: string }) => !v.used_at && new Date(v.expires_at) > new Date()
        ) ?? null;
        setBirthVoucher(active);
      })
      .catch(() => setBirthVoucher(null));
  }, [preSelected]);

  async function handleConfirm() {
    if (!pendingConfirm) return;
    setConfirming(true);
    try {
      const res = await fetch("/api/admin/pos/assign", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ transactionId: pendingConfirm.tx.id, customerId: pendingConfirm.customer.id }),
      });
      if (res.ok) {
        const name = fullName(pendingConfirm.customer);
        const amount = (pendingConfirm.tx.amount_cents / 100).toLocaleString("fr-FR", { style: "currency", currency: pendingConfirm.tx.currency ?? "EUR" });
        setSuccessToast(`${amount} attribué à ${name}`);
        setTimeout(() => setSuccessToast(null), 4000);
        setTransactions((prev) => prev.filter((t) => t.id !== pendingConfirm.tx.id));
      }
    } finally {
      setPendingConfirm(null);
      setPreSelected(null);
      setConfirming(false);
      const r = await fetch("/api/admin/pos/pending");
      if (r.ok) { const j = await r.json(); setTransactions(j.transactions ?? []); }
    }
  }

  async function handleEmailFix() {
    if (!preSelected || !emailFixValue.trim()) return;
    setEmailFixSaving(true);
    try {
      const res = await fetch(`/api/customers/${preSelected.id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email: emailFixValue.trim().toLowerCase() }),
      });
      if (res.ok) {
        setPreSelected({ ...preSelected, email: emailFixValue.trim().toLowerCase(), email_bounce_at: null });
        setShowEmailFix(false);
        setEmailFixValue("");
        setSuccessToast("Email mis à jour ✓");
        setTimeout(() => setSuccessToast(null), 3000);
      }
    } finally {
      setEmailFixSaving(false);
    }
  }

  async function handleUseBirthVoucher() {
    if (!birthVoucher) return;
    setUsingBirthVoucher(true);
    try {
      const res = await fetch(`/api/admin/birthday-vouchers/${birthVoucher.id}`, { method: "PATCH" });
      if (res.ok) {
        setBirthVoucher(null);
        setSuccessToast("Bon anniversaire utilisé !");
        setTimeout(() => setSuccessToast(null), 3000);
      }
    } finally {
      setUsingBirthVoucher(false);
    }
  }

  async function handleRedeem(reward: LoyaltyReward) {
    if (!preSelected) return;
    setRedeemingId(reward.id);
    try {
      const res = await fetch("/api/admin/loyalty/redeem", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ customerId: preSelected.id, rewardId: reward.id }),
      });
      const data = await res.json();
      if (res.ok) {
        setCustomerBalance(data.newBalance);
        setSuccessToast(`${reward.name} appliqué — nouveau solde : ${data.newBalance} pts`);
        setTimeout(() => setSuccessToast(null), 4000);
      } else {
        setSuccessToast(data.error ?? "Erreur lors du rachat");
        setTimeout(() => setSuccessToast(null), 3000);
      }
    } finally {
      setRedeemingId(null);
      setConfirmRedeemId(null);
    }
  }

  // Premier chargement (initialise knownIds, pas d'auto-assign) + polling toutes les 5s
  useEffect(() => {
    fetch("/api/admin/pos/pending").then(r => r.json()).then(json => {
      (json.transactions ?? []).forEach((t: PendingTransaction) => knownIdsRef.current.add(t.id));
      setTransactions(json.transactions ?? []);
      setDismissedTxs(json.dismissedTransactions ?? []);
      setLoading(false);
    });
    const interval = setInterval(fetchPending, 5000);
    return () => clearInterval(interval);
  }, [fetchPending]);

  async function handleIgnore(id: string) {
    setIgnoring(id);
    try {
      const res = await fetch("/api/admin/pos/assign", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ transactionId: id, action: "dismiss" }),
      });
      if (res.ok) {
        const tx = transactions.find(t => t.id === id);
        if (tx) setDismissedTxs(prev => [{ ...tx, dismissed_at: new Date().toISOString() }, ...prev]);
        setTransactions((prev) => prev.filter((t) => t.id !== id));
      }
    } finally {
      setIgnoring(null);
    }
  }

  function handleDismissedAssignSuccess(id: string) {
    setDismissedTxs((prev) => prev.filter((t) => t.id !== id));
    setAssignTarget(null);
  }

  function handleAssignSuccess(id: string) {
    setTransactions((prev) => prev.filter((t) => t.id !== id));
    setAssignTarget(null);
  }

  const fullName = (c: CustomerResult) =>
    [c.first_name, c.last_name].filter(Boolean).join(" ") || c.email;

  return (
    <div className="space-y-4">
      {/* Statut connexion */}
      <div
        className="rounded-xl px-4 py-3 flex items-center gap-2"
        style={{ background: T.greenLight, border: `1px solid ${T.green}22` }}
      >
        <Wifi className="h-4 w-4 shrink-0" style={{ color: T.green }} />
        <span className="text-sm font-semibold" style={{ color: T.green }}>Connecté à SumUp</span>
        <div className="ml-auto flex items-center gap-1.5">
          {transactions.filter(tx => tx.type === "refund_full").length > 0 && (
            <span className="rounded-full px-2.5 py-0.5 text-xs font-bold" style={{ background: "#FF3B30", color: "#FFFFFF" }}>
              <Repeat2 className="h-2.5 w-2.5 inline mr-0.5" /> {transactions.filter(tx => tx.type === "refund_full").length}
            </span>
          )}
          {transactions.filter(tx => tx.type !== "refund_full").length > 0 && (
            <span className="rounded-full px-2.5 py-0.5 text-xs font-bold" style={{ background: T.accent, color: "#FFFFFF" }}>
              {transactions.filter(tx => tx.type !== "refund_full").length}
            </span>
          )}
        </div>
      </div>

      {/* Toast succès auto-assignation */}
      {successToast && (
        <div className="rounded-xl p-3 text-center text-sm font-medium" style={{ background: T.greenLight, color: T.green }}>
          {successToast}
        </div>
      )}

      {/* Étape 1 : identifier la cliente */}
      <div className="rounded-xl p-4 space-y-3" style={{ background: T.surface, border: `1px solid ${T.border}` }}>
        <p className="text-xs font-semibold uppercase tracking-widest" style={{ color: T.textTer }}>
          1 · Qui passe en caisse ?
        </p>

        {preSelected ? (
          <div className="flex flex-col gap-2">
            <div className="flex items-center gap-3 rounded-xl px-3 py-2.5" style={{ background: T.accentLight }}>
              <div
                className="flex h-9 w-9 items-center justify-center rounded-full text-sm font-semibold shrink-0"
                style={{ background: T.accent, color: "#fff" }}
              >
                {(preSelected.first_name?.[0] ?? preSelected.email[0]).toUpperCase()}
              </div>
              <div className="flex-1 min-w-0">
                <p className="text-sm font-bold truncate" style={{ color: T.accent }}>{fullName(preSelected)}</p>
                <p className="text-xs" style={{ color: T.accent, opacity: 0.7 }}>En attente du paiement SumUp</p>
              </div>
              <button onClick={() => setPreSelected(null)}>
                <X className="h-4 w-4" style={{ color: T.accent }} />
              </button>
            </div>
            {(() => {
              if (!preSelected.birth_month_day) return null;
              const offset = birthdayDaysOffset(preSelected.birth_month_day);
              if (offset < -14 || offset > 14) return null;
              const [mm, dd] = preSelected.birth_month_day.split("-");
              const dateStr = `${parseInt(dd)} / ${parseInt(mm)}`;
              const label = offset === 0
                ? "Aujourd'hui c'est son anniversaire !"
                : offset > 0
                  ? `Anniversaire dans ${offset} jour${offset > 1 ? "s" : ""} (${dateStr})`
                  : `Anniversaire il y a ${Math.abs(offset)} jour${Math.abs(offset) > 1 ? "s" : ""} (${dateStr})`;
              return (
                <div className="flex items-center gap-2 rounded-xl px-3 py-2" style={{ background: "#FFF9E6", border: "1px solid #FDE68A" }}>
                  <span style={{ fontSize: 16 }}>🎂</span>
                  <p className="text-xs font-semibold" style={{ color: "#92610A" }}>{label}</p>
                </div>
              );
            })()}
            {preSelected.email_bounce_at && (
              <div className="rounded-xl px-3 py-2.5 space-y-2" style={{ background: "#FFE5E5", border: "1px solid #FECACA" }}>
                <div className="flex items-center justify-between gap-2">
                  <p className="text-xs font-semibold" style={{ color: "#DC2626" }}>
                    ⚠ Email non délivré — {preSelected.email_bounce_reason ?? "boîte pleine"}
                  </p>
                  {!showEmailFix && (
                    <button
                      onClick={() => { setShowEmailFix(true); setEmailFixValue(preSelected.email); }}
                      className="shrink-0 rounded-lg px-2.5 py-1 text-[11px] font-semibold"
                      style={{ background: "#DC2626", color: "#fff" }}
                    >
                      Corriger
                    </button>
                  )}
                </div>
                {showEmailFix && (
                  <div className="flex items-center gap-2">
                    <input
                      autoFocus
                      type="email"
                      value={emailFixValue}
                      onChange={e => setEmailFixValue(e.target.value)}
                      onKeyDown={e => { if (e.key === "Enter") handleEmailFix(); if (e.key === "Escape") setShowEmailFix(false); }}
                      placeholder="nouvel@email.com"
                      className="flex-1 rounded-lg px-2.5 py-1.5 text-xs outline-none"
                      style={{ background: "#fff", border: "1px solid #FECACA", color: "#1C1C1E", minWidth: 0 }}
                    />
                    <button
                      onClick={handleEmailFix}
                      disabled={emailFixSaving}
                      className="shrink-0 rounded-lg px-2.5 py-1.5 text-[11px] font-semibold"
                      style={{ background: "#DC2626", color: "#fff", opacity: emailFixSaving ? 0.6 : 1 }}
                    >
                      {emailFixSaving ? "…" : "Enregistrer"}
                    </button>
                    <button onClick={() => setShowEmailFix(false)} className="text-xs" style={{ color: "#DC2626" }}>✕</button>
                  </div>
                )}
              </div>
            )}
            {birthVoucher && (
              <div className="flex items-center justify-between gap-3 rounded-xl px-3 py-2.5" style={{ background: "#FFF0F6", border: "1px solid #FFBDD8" }}>
                <div className="min-w-0">
                  <p className="text-xs font-bold truncate" style={{ color: "#BE185D" }}>🎁 {birthVoucher.label}</p>
                  <p className="text-[10px]" style={{ color: "#DB2777" }}>
                    Expire le {new Date(birthVoucher.expires_at).toLocaleDateString("fr-FR", { day: "numeric", month: "short" })}
                  </p>
                </div>
                <button
                  onClick={handleUseBirthVoucher}
                  disabled={usingBirthVoucher}
                  className="shrink-0 rounded-lg px-2.5 py-1.5 text-[11px] font-semibold transition-all"
                  style={{ background: "#BE185D", color: "#fff", opacity: usingBirthVoucher ? 0.6 : 1 }}
                >
                  {usingBirthVoucher ? "…" : "Utiliser"}
                </button>
              </div>
            )}
          </div>
        ) : (
          <>
            <CustomerSearch onSelect={setPreSelected} />
            <button
              onClick={() => setShowNewCustomer(true)}
              className="flex w-full items-center justify-center gap-2 rounded-xl py-2.5 text-sm font-medium mt-2"
              style={{ background: T.bg, color: T.textSec, border: `1px solid ${T.border}` }}
            >
              <Plus className="h-4 w-4" />
              Créer un nouveau compte fidélité
            </button>
          </>
        )}
      </div>

      {/* Étape 1b : rachat de points (mode points uniquement) */}
      {preSelected && loyaltyMode === "points" && loyaltyRewards.length > 0 && (
        <div className="rounded-xl p-4 space-y-3" style={{ background: T.surface, border: `1px solid ${T.border}` }}>
          <div className="flex items-center justify-between">
            <p className="text-xs font-semibold uppercase tracking-widest" style={{ color: T.textTer }}>
              Utiliser des points ?
            </p>
            <span className="text-xs font-bold tabular-nums" style={{ color: T.accent }}>
              {customerBalance ?? 0} pts
            </span>
          </div>

          <div className="space-y-2">
            {loyaltyRewards.map((r) => {
              const balance = customerBalance ?? 0;
              const unlocked = balance >= r.points_cost;
              const remaining = r.points_cost - balance;
              const isConfirming = confirmRedeemId === r.id;
              const isRedeeming = redeemingId === r.id;

              return (
                <div
                  key={r.id}
                  className="flex items-center gap-3 rounded-xl px-3 py-2.5"
                  style={{
                    background: unlocked ? "#F0FDF4" : T.bg,
                    border: `1px solid ${unlocked ? "#BBF7D0" : T.border}`,
                    opacity: !unlocked ? 0.6 : 1,
                  }}
                >
                  <div className="flex-1 min-w-0">
                    <p className="text-sm font-semibold truncate" style={{ color: T.text }}>{r.name}</p>
                    <p className="text-xs" style={{ color: T.textTer }}>
                      {unlocked ? `${r.points_cost} pts` : `encore ${remaining} pts`}
                    </p>
                  </div>

                  {unlocked && (
                    isConfirming ? (
                      <div className="flex items-center gap-1.5 shrink-0">
                        <button
                          onClick={() => setConfirmRedeemId(null)}
                          className="rounded-lg px-2.5 py-1 text-xs font-semibold"
                          style={{ background: T.bg, color: T.textSec }}
                        >
                          Non
                        </button>
                        <button
                          onClick={() => handleRedeem(r)}
                          disabled={!!isRedeeming}
                          className="rounded-lg px-2.5 py-1 text-xs font-bold disabled:opacity-40"
                          style={{ background: "#22C55E", color: "#fff" }}
                        >
                          {isRedeeming ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : "Oui"}
                        </button>
                      </div>
                    ) : (
                      <button
                        onClick={() => setConfirmRedeemId(r.id)}
                        className="shrink-0 rounded-full px-3 py-1.5 text-xs font-bold transition-all"
                        style={{ background: "#22C55E", color: "#fff" }}
                      >
                        Utiliser
                      </button>
                    )
                  )}
                </div>
              );
            })}
          </div>
        </div>
      )}

      {/* Étape 2 : carte de confirmation quand la transaction arrive */}
      {pendingConfirm ? (
        <div className="rounded-xl overflow-hidden" style={{ border: `2px solid ${T.accent}` }}>
          <div className="px-4 py-3" style={{ background: T.accentLight }}>
            <p className="text-xs font-semibold uppercase tracking-widest" style={{ color: T.accent }}>
              Paiement reçu — confirmer l'attribution ?
            </p>
          </div>
          <div className="px-4 py-3 space-y-3" style={{ background: T.surface }}>
            {/* Montant */}
            <div className="flex items-center justify-between">
              <span className="text-2xl font-black" style={{ color: T.text }}>
                {(pendingConfirm.tx.amount_cents / 100).toLocaleString("fr-FR", { style: "currency", currency: pendingConfirm.tx.currency ?? "EUR" })}
              </span>
              <span className="text-xs" style={{ color: T.textTer }}>
                {new Date(pendingConfirm.tx.transacted_at).toLocaleTimeString("fr-FR", { hour: "2-digit", minute: "2-digit" })}
              </span>
            </div>
            {/* Produits */}
            {pendingConfirm.tx.items && pendingConfirm.tx.items.length > 0 && (
              <ul className="space-y-0.5">
                {pendingConfirm.tx.items.map((item, i) => (
                  <li key={i} className="text-sm" style={{ color: T.textSec }}>
                    {item.name}{item.quantity > 1 ? ` ×${item.quantity}` : ""}
                    {item.price_cents > 0 && (
                      <span className="ml-1" style={{ color: T.textTer }}>
                        — {(item.price_cents / 100).toLocaleString("fr-FR", { style: "currency", currency: "EUR" })}
                      </span>
                    )}
                  </li>
                ))}
              </ul>
            )}
            {/* Cliente */}
            <div className="flex items-center gap-2 rounded-lg px-3 py-2" style={{ background: T.bg }}>
              <div className="flex h-7 w-7 items-center justify-center rounded-full text-xs font-bold shrink-0" style={{ background: T.accent, color: "#fff" }}>
                {(pendingConfirm.customer.first_name?.[0] ?? pendingConfirm.customer.email[0]).toUpperCase()}
              </div>
              <p className="text-sm font-semibold truncate" style={{ color: T.text }}>{fullName(pendingConfirm.customer)}</p>
            </div>
            {/* Boutons */}
            <div className="flex gap-2">
              <button
                onClick={() => { setPendingConfirm(null); setPreSelected(null); }}
                className="flex-1 rounded-xl py-2.5 text-sm font-semibold"
                style={{ background: T.bg, color: T.textSec, border: `1px solid ${T.border}` }}
              >
                Annuler
              </button>
              <button
                onClick={handleConfirm}
                disabled={confirming}
                className="flex-1 flex items-center justify-center gap-2 rounded-xl py-2.5 text-sm font-bold disabled:opacity-50"
                style={{ background: T.accent, color: "#fff" }}
              >
                {confirming ? <Loader2 className="h-4 w-4 animate-spin" /> : <Check className="h-4 w-4" />}
                OK
              </button>
            </div>
          </div>
        </div>
      ) : preSelected && (
        <div className="rounded-xl p-4" style={{ background: T.bg, border: `1px solid ${T.border}` }}>
          <p className="text-xs font-semibold uppercase tracking-widest mb-1" style={{ color: T.textTer }}>
            2 · Encaissez sur le terminal SumUp
          </p>
          <p className="text-xs" style={{ color: T.textSec }}>
            Une carte de confirmation apparaîtra ici dès que le paiement sera reçu.
          </p>
        </div>
      )}

      {/* Remboursements en attente de confirmation */}
      {!loading && transactions.filter(tx => tx.type === "refund_full").length > 0 && (
        <div className="space-y-3">
          {transactions.filter(tx => tx.type === "refund_full").map((tx) => (
            <RefundCard
              key={tx.id}
              tx={tx}
              onAcknowledge={(id) => setTransactions(prev => prev.filter(t => t.id !== id))}
            />
          ))}
        </div>
      )}

      {/* Transactions normales en attente sans pré-sélection */}
      {!loading && transactions.filter(tx => tx.type !== "refund_full").length > 0 && (
        <div className="space-y-3">
          <p className="text-xs font-semibold uppercase tracking-widest" style={{ color: T.textTer }}>
            Transactions non attribuées
          </p>
          {transactions.filter(tx => tx.type !== "refund_full").map((tx) => (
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

      {loading && (
        <div className="flex items-center justify-center py-8">
          <Loader2 className="h-6 w-6 animate-spin" style={{ color: T.textTer }} />
        </div>
      )}

      {/* Transactions écartées (récupérables sous 24h) */}
      {dismissedTxs.length > 0 && (
        <div>
          <button
            onClick={() => setShowDismissed(v => !v)}
            className="flex w-full items-center justify-between rounded-xl px-4 py-3 text-sm font-medium transition-all"
            style={{ background: T.bg, color: T.textSec, border: `1px solid ${T.border}` }}
          >
            <span className="flex items-center gap-2">
              <RotateCcw className="h-4 w-4" />
              Transactions écartées
              <span className="rounded-full px-2 py-0.5 text-[10px] font-bold" style={{ background: "#FF9500", color: "#fff" }}>
                {dismissedTxs.length}
              </span>
            </span>
            <ChevronDown
              className="h-4 w-4 transition-transform"
              style={{ transform: showDismissed ? "rotate(180deg)" : "none" }}
            />
          </button>
          {showDismissed && (
            <div className="mt-2 space-y-2">
              <p className="px-1 text-xs" style={{ color: T.textTer }}>
                Ces transactions seront supprimées automatiquement après 24h si non réclamées.
              </p>
              {dismissedTxs.map(tx => {
                const amountEur = (tx.amount_cents / 100).toLocaleString("fr-FR", { style: "currency", currency: tx.currency ?? "EUR" });
                const hour = new Date(tx.transacted_at).toLocaleTimeString("fr-FR", { hour: "2-digit", minute: "2-digit" });
                const dismissedAt = tx.dismissed_at ? new Date(tx.dismissed_at) : null;
                const expiresInMs = dismissedAt ? (dismissedAt.getTime() + 24 * 60 * 60 * 1000) - Date.now() : null;
                const expiresInH = expiresInMs ? Math.max(0, Math.ceil(expiresInMs / 3_600_000)) : null;
                return (
                  <div
                    key={tx.id}
                    className="rounded-xl p-4"
                    style={{ background: T.surface, border: `1px solid ${T.border}`, opacity: 0.9 }}
                  >
                    <div className="flex items-start justify-between mb-2">
                      <span className="text-xl font-bold" style={{ color: T.text }}>{amountEur}</span>
                      <div className="flex items-center gap-2">
                        {expiresInH !== null && (
                          <span className="text-[10px] font-medium" style={{ color: "#FF9500" }}>
                            expire dans {expiresInH}h
                          </span>
                        )}
                        <span className="flex items-center gap-1 text-xs" style={{ color: T.textTer }}>
                          <Clock className="h-3.5 w-3.5" />{hour}
                        </span>
                      </div>
                    </div>
                    {tx.items && tx.items.length > 0 && (
                      <ul className="mb-3 space-y-0.5">
                        {tx.items.map((item, i) => (
                          <li key={i} className="text-sm" style={{ color: T.textSec }}>
                            {item.name} · {item.quantity} × {(item.price_cents / 100).toLocaleString("fr-FR", { style: "currency", currency: tx.currency ?? "EUR" })}
                          </li>
                        ))}
                      </ul>
                    )}
                    <button
                      onClick={() => setAssignTarget(tx)}
                      className="flex w-full items-center justify-center gap-2 rounded-lg py-2.5 text-sm font-semibold transition-all active:scale-95"
                      style={{ background: "#FF9500", color: "#FFFFFF" }}
                    >
                      <RotateCcw className="h-4 w-4" />
                      Récupérer et assigner
                    </button>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      )}

      {/* Fallback manuel */}
      <div className="space-y-2">
        <button
          onClick={() => setShowManual((v) => !v)}
          className="flex w-full items-center justify-center gap-2 rounded-xl py-3 text-sm font-medium transition-all"
          style={{ background: T.bg, color: T.textSec, border: `1px solid ${T.border}` }}
        >
          <Plus className="h-4 w-4" />
          {showManual ? "Masquer la saisie manuelle" : "Ajouter un passage manuellement"}
        </button>

        {showManual && (
          <div className="mt-2">
            <SellerSpeedBoard
              shopId={shopId}
              visitTags={visitTags}
              rewardThreshold={rewardThreshold}
              loyaltyMode={loyaltyMode}
              shopType="retail"
            />
          </div>
        )}

        {/* Forcer le mode manuel complet (bug POS) */}
        <button
          onClick={onForceManual}
          className="flex w-full items-center justify-center gap-2 rounded-xl py-2 text-xs font-medium transition-all"
          style={{ color: T.textTer }}
        >
          Problème avec le terminal ? Passer en mode manuel complet
        </button>
      </div>

      {/* Bottom sheet assignation (fallback) */}
      {assignTarget && (
        <AssignSheet
          tx={assignTarget}
          onClose={() => setAssignTarget(null)}
          onSuccess={(id) => {
            const isDismissed = dismissedTxs.some(t => t.id === id);
            if (isDismissed) handleDismissedAssignSuccess(id);
            else handleAssignSuccess(id);
          }}
        />
      )}

      {/* Créer un nouveau compte fidélité */}
      {showNewCustomer && (
        <NewCustomerModal
          shopId={shopId}
          onClose={() => setShowNewCustomer(false)}
          onCreated={(id) => {
            setShowNewCustomer(false);
            // Fetch the newly created customer and pre-select them
            fetch(`/api/admin/customers/${id}`)
              .then(r => r.json())
              .then(d => { if (d.customer) setPreSelected(d.customer); })
              .catch(() => {});
          }}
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
  loyaltyRewards = [],
}: Props) {
  const [forceManual, setForceManual] = useState(false);

  if (hasPosConnection && !forceManual) {
    return (
      <SumUpMode
        shopId={shopId}
        visitTags={visitTags}
        rewardThreshold={rewardThreshold}
        loyaltyMode={loyaltyMode}
        loyaltyRewards={loyaltyRewards}
        onForceManual={() => setForceManual(true)}
      />
    );
  }

  return (
    <div>
      {/* Bannière retour SumUp si on a forcé le manuel */}
      {hasPosConnection && forceManual && (
        <div
          className="mb-4 flex items-center justify-between rounded-xl px-4 py-3"
          style={{ background: T.bg, border: `1px solid ${T.border}` }}
        >
          <div className="flex items-center gap-2">
            <WifiOff className="h-4 w-4 shrink-0" style={{ color: T.textTer }} />
            <span className="text-sm font-medium" style={{ color: T.textSec }}>Mode manuel forcé</span>
          </div>
          <button
            onClick={() => setForceManual(false)}
            className="text-xs font-semibold"
            style={{ color: T.accent }}
          >
            Revenir à SumUp
          </button>
        </div>
      )}
      <ManualMode
        shopId={shopId}
        visitTags={visitTags}
        rewardThreshold={rewardThreshold}
        loyaltyMode={loyaltyMode}
      />
    </div>
  );
}
