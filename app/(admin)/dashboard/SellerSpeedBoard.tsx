"use client";

import { useState, useTransition, useRef, useCallback } from "react";
import { Search, Camera, Plus, X, Check, AlertCircle, Sparkles } from "lucide-react";
import { QRScanner } from "@/components/admin/QRScanner";
import { cn, formatCustomerName, customerInitial } from "@/lib/utils";

interface Customer {
  id: string;
  first_name: string | null;
  last_name: string | null;
  email: string;
  visit_count: number;
  opted_in: boolean;
}

interface Visit {
  id: string;
  visit_count: number;
  tags: string[] | null;
  created_at: string;
}

interface Voucher {
  id: string;
  code: string;
  discount_pct: number;
  expires_at: string;
}

interface CustomerSummary {
  customer: Customer;
  recentVisits: Visit[];
  activeVouchers: Voucher[];
}

interface SellerSpeedBoardProps {
  shopId: string;
  visitTags?: string[];
  rewardThreshold?: number;
}

type VisitState =
  | { status: "idle" }
  | { status: "success"; visitCount: number; isReward: boolean }
  | { status: "error"; message: string };

// Jauge visuelle 0-10 avec ronds colorés
function VisitDots({ count, threshold }: { count: number; threshold: number }) {
  const progress = count % threshold;
  const isReward = count > 0 && count % threshold === 0;

  if (isReward) {
    return (
      <div className="flex items-center gap-2">
        <Sparkles className="h-5 w-5 text-amber-400" />
        <span className="text-sm font-semibold text-amber-300">Remise -20% disponible !</span>
      </div>
    );
  }

  return (
    <div className="space-y-2">
      <div className="flex items-center justify-between">
        <span className="text-3xl font-bold text-white tabular-nums">{count}</span>
        <span className="text-sm text-white/40">encore {threshold - progress} avant -20%</span>
      </div>
      <div className="flex gap-1.5">
        {Array.from({ length: threshold }).map((_, i) => (
          <div
            key={i}
            className={cn(
              "h-3 flex-1 rounded-full transition-all duration-300",
              i < progress
                ? "bg-green-500"
                : "bg-white/15"
            )}
          />
        ))}
      </div>
    </div>
  );
}

// Modal Nouveau client
function NewCustomerModal({
  shopId,
  onClose,
  onCreated,
}: {
  shopId: string;
  onClose: () => void;
  onCreated: (customerId: string) => void;
}) {
  const [firstName, setFirstName] = useState("");
  const [lastName, setLastName] = useState("");
  const [email, setEmail] = useState("");
  const [isPending, startTransition] = useTransition();
  const [error, setError] = useState<string | null>(null);

  const handleSubmit = () => {
    if (!email) { setError("L'email est requis"); return; }
    setError(null);
    startTransition(async () => {
      const res = await fetch("/api/customers/register", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ firstName, lastName, email, marketingAccepted: true }),
      });
      const data = await res.json();
      if (!res.ok) { setError(data.error ?? "Erreur"); return; }
      onCreated(data.customerId);
    });
  };

  return (
    <div className="fixed inset-0 z-50 flex items-end justify-center bg-black/70" onClick={onClose}>
      <div
        className="w-full max-w-md rounded-t-2xl bg-gray-900 border-t border-white/10 p-5 pb-8 space-y-4"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center justify-between">
          <h2 className="text-base font-semibold text-white">Nouvelle cliente</h2>
          <button onClick={onClose} className="text-white/40 hover:text-white/70">
            <X className="h-5 w-5" />
          </button>
        </div>

        <div className="space-y-3">
          <input
            type="text"
            value={firstName}
            onChange={(e) => setFirstName(e.target.value)}
            placeholder="Prénom"
            autoFocus
            className="w-full rounded-lg border border-white/10 bg-white/5 px-4 py-3 text-base text-white placeholder:text-white/30 focus:border-green-500 focus:outline-none"
          />
          <input
            type="text"
            value={lastName}
            onChange={(e) => setLastName(e.target.value)}
            placeholder="Nom de famille"
            className="w-full rounded-lg border border-white/10 bg-white/5 px-4 py-3 text-base text-white placeholder:text-white/30 focus:border-green-500 focus:outline-none"
          />
          <input
            type="email"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            placeholder="Email"
            onKeyDown={(e) => e.key === "Enter" && handleSubmit()}
            className="w-full rounded-lg border border-white/10 bg-white/5 px-4 py-3 text-base text-white placeholder:text-white/30 focus:border-green-500 focus:outline-none"
          />
        </div>

        {error && (
          <p className="flex items-center gap-2 text-sm text-red-400">
            <AlertCircle className="h-4 w-4 shrink-0" />
            {error}
          </p>
        )}

        <button
          onClick={handleSubmit}
          disabled={isPending}
          className="w-full rounded-xl bg-green-600 py-3.5 text-base font-semibold text-white transition-all active:scale-95 disabled:opacity-60"
        >
          {isPending ? "Enregistrement..." : "Créer et sélectionner"}
        </button>
      </div>
    </div>
  );
}

export function SellerSpeedBoard({ shopId, visitTags = [], rewardThreshold = 10 }: SellerSpeedBoardProps) {
  const [query, setQuery] = useState("");
  const [searchResults, setSearchResults] = useState<Customer[]>([]);
  const [showDropdown, setShowDropdown] = useState(false);
  const [loadingSearch, setLoadingSearch] = useState(false);
  const [selectedSummary, setSelectedSummary] = useState<CustomerSummary | null>(null);
  const [loadingCustomer, setLoadingCustomer] = useState(false);
  const [selectedTags, setSelectedTags] = useState<string[]>([]);
  const [spendRange, setSpendRange] = useState<string | null>(null);
  const [visitState, setVisitState] = useState<VisitState>({ status: "idle" });
  const [isPending, startTransition] = useTransition();
  const [showQR, setShowQR] = useState(false);
  const [showNewCustomer, setShowNewCustomer] = useState(false);
  const debounceRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  const search = useCallback(async (value: string) => {
    if (value.length < 2) {
      setSearchResults([]);
      setShowDropdown(false);
      return;
    }
    setLoadingSearch(true);
    try {
      const res = await fetch(`/api/customers/search?q=${encodeURIComponent(value)}`);
      if (!res.ok) {
        const err = await res.json().catch(() => ({}));
        console.error("[search] HTTP", res.status, err);
        setSearchResults([]);
      } else {
        setSearchResults(await res.json());
      }
    } catch (e) {
      console.error("[search] fetch error", e);
      setSearchResults([]);
    }
    setShowDropdown(true);
    setLoadingSearch(false);
  }, []);

  const handleQueryChange = (value: string) => {
    setQuery(value);
    if (debounceRef.current) clearTimeout(debounceRef.current);
    debounceRef.current = setTimeout(() => search(value), 260);
  };

  const selectCustomer = useCallback(async (customerId: string) => {
    setShowDropdown(false);
    setLoadingCustomer(true);
    setSelectedSummary(null);
    setSelectedTags([]);
    setSpendRange(null);
    setVisitState({ status: "idle" });

    const res = await fetch(`/api/customers/${customerId}/summary`);
    const data = await res.json();
    if (res.ok) setSelectedSummary(data);
    setLoadingCustomer(false);
  }, []);

  const handleSelectFromSearch = (customer: Customer) => {
    setQuery(formatCustomerName(customer));
    selectCustomer(customer.id);
  };

  const toggleTag = (tag: string) => {
    setSelectedTags((prev) =>
      prev.includes(tag) ? prev.filter((t) => t !== tag) : [...prev, tag]
    );
  };

  const handleAddVisit = () => {
    if (!selectedSummary) return;
    startTransition(async () => {
      const addedBy = sessionStorage.getItem("seller_name") ?? undefined;
      const storeLocation = sessionStorage.getItem("seller_location") ?? undefined;
      const res = await fetch("/api/visits", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          customerId: selectedSummary.customer.id,
          shopId,
          tags: selectedTags,
          addedBy,
          storeLocation,
          spendRange: spendRange ?? undefined,
        }),
      });
      const data = await res.json();

      if (!res.ok) {
        setVisitState({ status: "error", message: data.error ?? "Erreur" });
        return;
      }

      // Vibration haptique
      if (navigator.vibrate) navigator.vibrate(200);

      const newCount = data.visitCount as number;
      const isReward = newCount % rewardThreshold === 0;
      setVisitState({ status: "success", visitCount: newCount, isReward });
      setSelectedTags([]);
      setSpendRange(null);

      // Mettre à jour le compteur local
      setSelectedSummary((prev) =>
        prev
          ? {
              ...prev,
              customer: { ...prev.customer, visit_count: newCount },
            }
          : prev
      );
    });
  };

  const handleRewardApply = () => {
    if (!selectedSummary) return;
    // Réinitialiser l'état et laisser la vendeuse continuer
    setVisitState({ status: "idle" });
    // Rafraîchir le résumé client
    selectCustomer(selectedSummary.customer.id);
  };

  const handleDismissSuccess = () => {
    setVisitState({ status: "idle" });
  };

  const customer = selectedSummary?.customer;
  const currentCount = customer?.visit_count ?? 0;
  const threshold = rewardThreshold;
  const hasActiveVoucher = (selectedSummary?.activeVouchers?.length ?? 0) > 0;

  // Overlay récompense
  if (visitState.status === "success" && visitState.isReward) {
    return (
      <div className="fixed inset-0 z-50 flex flex-col items-center justify-center bg-green-600 px-6 text-center">
        <div className="text-7xl mb-6">🎉</div>
        <h1 className="text-3xl font-bold text-white mb-2">Remise -20%<br />activée !</h1>
        <p className="text-green-200 mb-12">
          {visitState.visitCount} visites atteintes — le bon a été envoyé par email.
        </p>
        <button
          onClick={handleRewardApply}
          className="w-full max-w-xs rounded-2xl bg-white py-5 text-lg font-bold text-green-700 shadow-xl active:scale-95 transition-all"
        >
          APPLIQUER LA REMISE
        </button>
        <button
          onClick={handleDismissSuccess}
          className="mt-4 text-green-200 text-sm underline underline-offset-2"
        >
          Continuer sans appliquer
        </button>
      </div>
    );
  }

  return (
    <div className="relative flex flex-col gap-5 pb-24">
      {/* ─── Barre de recherche ─────────────────────────────────────────── */}
      <div className="relative flex items-center gap-2">
        <div className="relative flex-1">
          <Search className="absolute left-3.5 top-1/2 -translate-y-1/2 h-4 w-4 text-white/30 pointer-events-none" />
          <input
            type="search"
            value={query}
            onChange={(e) => handleQueryChange(e.target.value)}
            onFocus={() => query.length >= 2 && setShowDropdown(true)}
            onBlur={() => setTimeout(() => setShowDropdown(false), 150)}
            placeholder="Prénom ou email de la cliente…"
            autoComplete="off"
            className="w-full rounded-xl border border-white/10 bg-white/8 py-3.5 pl-10 pr-4 text-base text-white placeholder:text-white/25 focus:border-green-500 focus:outline-none focus:bg-white/10 transition-colors"
          />
          {loadingSearch && (
            <span className="absolute right-3.5 top-1/2 -translate-y-1/2 h-4 w-4 animate-spin rounded-full border-2 border-white/20 border-t-green-500" />
          )}
        </div>

        {/* Bouton QR Code */}
        <button
          onClick={() => setShowQR(true)}
          className="flex h-12 w-12 shrink-0 items-center justify-center rounded-xl border border-white/10 bg-white/8 text-white/50 transition-colors hover:bg-white/15 hover:text-white active:scale-95"
          aria-label="Scanner QR Code"
        >
          <Camera className="h-5 w-5" />
        </button>

        {/* Dropdown résultats */}
        {showDropdown && searchResults.length > 0 && (
          <div className="absolute top-full left-0 z-40 mt-1 w-[calc(100%-56px)] rounded-xl border border-white/10 bg-gray-900 shadow-2xl overflow-hidden">
            {searchResults.map((c) => (
              <button
                key={c.id}
                onMouseDown={() => handleSelectFromSearch(c)}
                className="flex w-full items-center gap-3 px-4 py-3 text-left transition-colors hover:bg-white/5 active:bg-white/10"
              >
                <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-green-800 text-sm font-semibold text-green-200">
                  {customerInitial(c)}
                </div>
                <div className="min-w-0">
                  <p className="truncate text-sm font-medium text-white">
                    {formatCustomerName(c)}
                  </p>
                  <p className="truncate text-xs text-white/40">{c.email}</p>
                </div>
                <span className="ml-auto shrink-0 text-xs font-semibold text-green-400">
                  {c.visit_count} vis.
                </span>
              </button>
            ))}
          </div>
        )}
        {showDropdown && searchResults.length === 0 && query.length >= 2 && !loadingSearch && (
          <div className="absolute top-full left-0 z-40 mt-1 w-[calc(100%-56px)] rounded-xl border border-white/10 bg-gray-900 px-4 py-3 text-sm text-white/30">
            Aucun résultat — créer une nouvelle cliente ?
          </div>
        )}
      </div>

      {/* ─── Chargement client ─────────────────────────────────────────── */}
      {loadingCustomer && (
        <div className="flex items-center justify-center py-12">
          <span className="h-7 w-7 animate-spin rounded-full border-2 border-white/10 border-t-green-500" />
        </div>
      )}

      {/* ─── Carte Client ──────────────────────────────────────────────── */}
      {selectedSummary && !loadingCustomer && (
        <div className="rounded-2xl border border-white/10 bg-white/5 overflow-hidden">
          {/* En-tête client */}
          <div className="flex items-center gap-3 border-b border-white/8 px-5 py-4">
            <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full bg-green-800 text-lg font-bold text-green-200">
              {customerInitial(customer!)}
            </div>
            <div className="min-w-0">
              <p className="text-base font-semibold text-white truncate">
                {formatCustomerName(customer!)}
              </p>
              <p className="text-xs text-white/40 truncate">{customer!.email}</p>
            </div>
            <button
              onClick={() => { setSelectedSummary(null); setQuery(""); }}
              className="ml-auto shrink-0 text-white/20 hover:text-white/50"
            >
              <X className="h-4 w-4" />
            </button>
          </div>

          {/* Jauge */}
          <div className="px-5 py-4">
            <VisitDots count={currentCount} threshold={threshold} />
          </div>

          {/* 3 derniers achats */}
          {selectedSummary.recentVisits.length > 0 && (
            <div className="border-t border-white/8 px-5 py-3">
              <p className="mb-2 text-[10px] font-semibold uppercase tracking-wider text-white/30">
                3 derniers passages
              </p>
              <div className="space-y-1.5">
                {selectedSummary.recentVisits.map((v) => (
                  <div key={v.id} className="flex items-center justify-between">
                    <span className="text-xs text-white/50">
                      {v.tags && v.tags.length > 0 ? v.tags.join(", ") : "Sans tag"}
                    </span>
                    <span className="text-xs text-white/25">
                      {new Date(v.created_at).toLocaleDateString("fr-FR", { day: "numeric", month: "short" })}
                    </span>
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* Bon actif */}
          {hasActiveVoucher && (
            <div className="border-t border-white/8 bg-amber-950/40 px-5 py-3">
              <div className="flex items-center gap-2">
                <Sparkles className="h-4 w-4 text-amber-400 shrink-0" />
                <p className="text-sm font-semibold text-amber-300">
                  Remise -{selectedSummary.activeVouchers[0].discount_pct}% disponible
                </p>
                <span className="ml-auto text-xs text-amber-500 font-mono">
                  {selectedSummary.activeVouchers[0].code}
                </span>
              </div>
            </div>
          )}

          {/* Tags */}
          {visitTags.length > 0 && (
            <div className="border-t border-white/8 px-5 py-4">
              <p className="mb-3 text-[10px] font-semibold uppercase tracking-wider text-white/30">
                Catégorie d&apos;achat
              </p>
              <div className="flex flex-wrap gap-2">
                {visitTags.map((tag) => (
                  <button
                    key={tag}
                    onClick={() => toggleTag(tag)}
                    className={cn(
                      "rounded-full border px-3 py-1.5 text-sm font-medium transition-all active:scale-95",
                      selectedTags.includes(tag)
                        ? "border-green-500 bg-green-600 text-white"
                        : "border-white/15 bg-white/5 text-white/60 hover:border-white/30"
                    )}
                  >
                    {tag}
                  </button>
                ))}
              </div>
            </div>
          )}

          {/* Panier estimé */}
          <div className="border-t border-white/8 px-5 py-4">
            <p className="mb-3 text-[10px] font-semibold uppercase tracking-wider text-white/30">
              Panier estimé (optionnel)
            </p>
            <div className="flex flex-wrap gap-2">
              {([
                { value: "<50", label: "< 50€" },
                { value: "50-100", label: "50–100€" },
                { value: "100-200", label: "100–200€" },
                { value: "200+", label: "200€ +" },
              ] as const).map(({ value, label }) => (
                <button
                  key={value}
                  onClick={() => setSpendRange(spendRange === value ? null : value)}
                  className={cn(
                    "rounded-full border px-3 py-1.5 text-sm font-medium transition-all active:scale-95",
                    spendRange === value
                      ? "border-yellow-500/70 bg-yellow-600/30 text-yellow-300"
                      : "border-white/15 bg-white/5 text-white/60 hover:border-white/30"
                  )}
                >
                  {label}
                </button>
              ))}
            </div>
          </div>

          {/* Erreur */}
          {visitState.status === "error" && (
            <div className="border-t border-white/8 bg-red-950/40 px-5 py-3">
              <p className="flex items-center gap-2 text-sm text-red-400">
                <AlertCircle className="h-4 w-4 shrink-0" />
                {visitState.message}
              </p>
            </div>
          )}

          {/* Bouton +1 PASSAGE */}
          <div className="px-4 pb-4">
            {visitState.status === "success" && !visitState.isReward ? (
              <div className="flex items-center justify-center gap-2 rounded-2xl bg-green-800/40 py-5">
                <Check className="h-6 w-6 text-green-400" />
                <span className="text-base font-semibold text-green-300">
                  Passage enregistré · {visitState.visitCount} visites
                </span>
              </div>
            ) : (
              <button
                onClick={handleAddVisit}
                disabled={isPending || visitState.status === "success"}
                className={cn(
                  "w-full rounded-2xl py-5 text-lg font-bold tracking-wide transition-all active:scale-95",
                  "bg-green-600 text-white shadow-lg shadow-green-900/40",
                  "disabled:opacity-60 disabled:active:scale-100",
                  isPending && "animate-pulse"
                )}
              >
                {isPending ? "Enregistrement…" : "+1 PASSAGE"}
              </button>
            )}
          </div>
        </div>
      )}

      {/* ─── Bouton flottant Nouveau client ─────────────────────────────── */}
      <button
        onClick={() => setShowNewCustomer(true)}
        className="fixed bottom-6 right-5 flex h-14 w-14 items-center justify-center rounded-full bg-green-600 text-white shadow-2xl shadow-green-900/50 transition-all active:scale-90 hover:bg-green-500 z-30"
        aria-label="Nouvelle cliente"
      >
        <Plus className="h-6 w-6" />
      </button>

      {/* ─── Modals ─────────────────────────────────────────────────────── */}
      {showQR && (
        <QRScanner
          onClose={() => setShowQR(false)}
          onScan={(customerId) => {
            selectCustomer(customerId);
            setQuery(customerId.slice(0, 8) + "…");
          }}
        />
      )}

      {showNewCustomer && (
        <NewCustomerModal
          shopId={shopId}
          onClose={() => setShowNewCustomer(false)}
          onCreated={(customerId) => {
            setShowNewCustomer(false);
            selectCustomer(customerId);
          }}
        />
      )}
    </div>
  );
}
