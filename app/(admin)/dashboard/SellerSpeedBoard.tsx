"use client";

import { useState, useTransition, useRef, useCallback } from "react";
import { Search, Camera, Plus, X, Check, AlertCircle, Sparkles, ChevronDown, Gift, MailX } from "lucide-react";
import { QRScanner } from "@/components/admin/QRScanner";
import { cn, formatCustomerName, customerInitial } from "@/lib/utils";

interface Customer {
  id: string;
  first_name: string | null;
  last_name: string | null;
  email: string;
  visit_count: number;
  opted_in: boolean;
  unsubscribed_at: string | null;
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
  reward_label: string | null;
}

interface CustomerSummary {
  customer: Customer;
  recentVisits: Visit[];
  activeVouchers: Voucher[];
  avgValueScore?: number | null;
}

const VALUE_TIER_MAP = [
  { min: 4.5, label: "Ambassadrice", color: "rgba(229,229,229,0.8)", bg: "rgba(229,229,229,0.08)", border: "rgba(229,229,229,0.18)" },
  { min: 2.5, label: "Précieuse", color: "rgba(234,179,8,0.85)", bg: "rgba(234,179,8,0.1)", border: "rgba(234,179,8,0.25)" },
  { min: 0, label: "Flux", color: "rgba(147,197,253,0.65)", bg: "rgba(147,197,253,0.06)", border: "rgba(147,197,253,0.15)" },
] as const;

function getValueTier(score: number) {
  return VALUE_TIER_MAP.find((t) => score >= t.min) ?? VALUE_TIER_MAP[VALUE_TIER_MAP.length - 1];
}

interface SellerSpeedBoardProps {
  shopId: string;
  visitTags?: string[];
  rewardThreshold?: number;
}

type VisitState =
  | { status: "idle" }
  | { status: "requiresConfirmation"; minutesAgo: number }
  | { status: "success"; visitCount: number; isReward: boolean }
  | { status: "error"; message: string };

const SPEND_RANGES = [
  { value: "<50", label: "< 50€" },
  { value: "50-100", label: "50–100€" },
  { value: "100-200", label: "100–200€" },
  { value: "200+", label: "200€ +" },
] as const;

// ─── Jauge passages ──────────────────────────────────────────────────────────

function VisitGauge({ count, threshold }: { count: number; threshold: number }) {
  const progress = count % threshold;
  const isReward = count > 0 && count % threshold === 0;
  const pct = isReward ? 100 : (progress / threshold) * 100;

  if (isReward) {
    return (
      <div
        className="flex items-center gap-3 rounded-xl px-4 py-3"
        style={{ background: "rgba(251,191,36,0.1)", border: "0.5px solid rgba(251,191,36,0.25)" }}
      >
        <Sparkles className="h-5 w-5 text-amber-400 shrink-0" />
        <div>
          <p className="text-sm font-semibold text-amber-300">Récompense débloquée !</p>
          <p className="text-xs text-amber-400/60">{count} visites atteintes</p>
        </div>
      </div>
    );
  }

  const remaining = threshold - progress;

  return (
    <div className="space-y-3">
      <div className="flex items-end justify-between">
        <div className="flex items-baseline gap-1.5">
          <span className="text-4xl font-black text-white tabular-nums leading-none">{count}</span>
          <span className="text-sm text-white/35 font-medium">/ {threshold}</span>
        </div>
        <span
          className="text-xs font-medium rounded-full px-2.5 py-1"
          style={{ background: "rgba(255,255,255,0.06)", color: "rgba(255,255,255,0.4)" }}
        >
          encore {remaining} passage{remaining > 1 ? "s" : ""}
        </span>
      </div>

      {/* Barre de progression */}
      <div className="relative h-3 rounded-full overflow-hidden" style={{ background: "rgba(255,255,255,0.08)" }}>
        <div
          className="absolute inset-y-0 left-0 rounded-full transition-all duration-500"
          style={{
            width: `${pct}%`,
            background: pct > 70
              ? "linear-gradient(90deg, #16a34a, #22c55e)"
              : "linear-gradient(90deg, rgba(255,255,255,0.2), rgba(255,255,255,0.45))",
          }}
        />
      </div>

      {/* Marqueurs */}
      <div className="flex gap-1">
        {Array.from({ length: threshold }).map((_, i) => (
          <div
            key={i}
            className="h-1.5 flex-1 rounded-full transition-all duration-300"
            style={{
              background: i < progress
                ? "rgba(34,197,94,0.7)"
                : "rgba(255,255,255,0.08)",
            }}
          />
        ))}
      </div>
    </div>
  );
}

// ─── Modal Nouveau client (bottom-sheet) ────────────────────────────────────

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
    <div
      className="fixed inset-0 z-50 flex items-end justify-center"
      style={{ background: "rgba(0,0,0,0.75)" }}
      onClick={onClose}
    >
      <div
        className="w-full max-w-lg space-y-4 rounded-t-3xl p-6 pb-10"
        style={{ background: "#0d0d14", border: "0.5px solid rgba(229,229,229,0.1)" }}
        onClick={(e) => e.stopPropagation()}
      >
        {/* Handle */}
        <div className="mx-auto h-1 w-10 rounded-full" style={{ background: "rgba(255,255,255,0.15)" }} />

        <div className="flex items-center justify-between pt-1">
          <h2 className="text-lg font-semibold text-white">Nouvelle cliente</h2>
          <button
            onClick={onClose}
            className="flex h-9 w-9 items-center justify-center rounded-full"
            style={{ background: "rgba(255,255,255,0.06)" }}
          >
            <X className="h-4 w-4 text-white/50" />
          </button>
        </div>

        <div className="space-y-3">
          {[
            { value: firstName, setter: setFirstName, placeholder: "Prénom", type: "text", autoFocus: true },
            { value: lastName, setter: setLastName, placeholder: "Nom de famille", type: "text", autoFocus: false },
            { value: email, setter: setEmail, placeholder: "Adresse email", type: "email", autoFocus: false },
          ].map(({ value, setter, placeholder, type, autoFocus }) => (
            <input
              key={placeholder}
              type={type}
              value={value}
              onChange={(e) => setter(e.target.value)}
              onKeyDown={(e) => e.key === "Enter" && placeholder === "Adresse email" && handleSubmit()}
              placeholder={placeholder}
              autoFocus={autoFocus}
              className="w-full rounded-xl px-4 py-4 text-base text-white placeholder:text-white/30 outline-none"
              style={{
                background: "rgba(255,255,255,0.05)",
                border: "0.5px solid rgba(229,229,229,0.12)",
              }}
            />
          ))}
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
          className="w-full rounded-xl py-4 text-base font-bold text-white transition-all active:scale-[0.98] disabled:opacity-60"
          style={{ background: "linear-gradient(135deg, #16a34a, #15803d)" }}
        >
          {isPending ? "Enregistrement…" : "Créer et sélectionner"}
        </button>
      </div>
    </div>
  );
}

// ─── Tag tree (3 niveaux) ────────────────────────────────────────────────────

interface TagChild {
  name: string;
  grandchildren: string[];
}

interface TagTreeNode {
  parent: string;
  children: TagChild[];
}

function parseTagTree(tags: string[]): TagTreeNode[] {
  const map = new Map<string, Map<string, string[]>>();
  for (const tag of tags) {
    const parts = tag.split(" > ").map((s) => s.trim()).filter(Boolean);
    if (!parts.length) continue;
    const p = parts[0];
    if (!map.has(p)) map.set(p, new Map());
    if (parts.length === 2) {
      const c = parts[1];
      if (!map.get(p)!.has(c)) map.get(p)!.set(c, []);
    } else if (parts.length >= 3) {
      const c = parts[1];
      const g = parts.slice(2).join(" > ");
      if (!map.get(p)!.has(c)) map.get(p)!.set(c, []);
      if (!map.get(p)!.get(c)!.includes(g)) map.get(p)!.get(c)!.push(g);
    }
  }
  return Array.from(map.entries()).map(([parent, childMap]) => ({
    parent,
    children: Array.from(childMap.entries()).map(([name, grandchildren]) => ({ name, grandchildren })),
  }));
}

// Tous les tags sous forme plate pour la recherche
function allLeafTags(tree: TagTreeNode[]): string[] {
  const result: string[] = [];
  for (const { parent, children } of tree) {
    if (children.length === 0) {
      result.push(parent);
    } else {
      for (const { name: child, grandchildren } of children) {
        if (grandchildren.length === 0) {
          result.push(`${parent} > ${child}`);
        } else {
          for (const gc of grandchildren) {
            result.push(`${parent} > ${child} > ${gc}`);
          }
        }
      }
    }
  }
  return result;
}

// ─── Main component ──────────────────────────────────────────────────────────

export function SellerSpeedBoard({ shopId, visitTags = [], rewardThreshold = 10 }: SellerSpeedBoardProps) {
  const [query, setQuery] = useState("");
  const [searchResults, setSearchResults] = useState<Customer[]>([]);
  const [showDropdown, setShowDropdown] = useState(false);
  const [loadingSearch, setLoadingSearch] = useState(false);
  const [selectedSummary, setSelectedSummary] = useState<CustomerSummary | null>(null);
  const [loadingCustomer, setLoadingCustomer] = useState(false);
  const [selectedTags, setSelectedTags] = useState<string[]>([]);
  const [spendRange, setSpendRange] = useState<string | null>(null);
  const [expandedParent, setExpandedParent] = useState<string | null>(null);
  const [expandedChild, setExpandedChild] = useState<string | null>(null);
  const [tagSearch, setTagSearch] = useState("");
  const [visitState, setVisitState] = useState<VisitState>({ status: "idle" });
  const [redeemingVoucherId, setRedeemingVoucherId] = useState<string | null>(null);
  const [confirmRedeemId, setConfirmRedeemId] = useState<string | null>(null);
  const [showProposeModal, setShowProposeModal] = useState(false);
  const [proposeNote, setProposeNote] = useState("");
  const [proposePending, setProposePending] = useState(false);
  const [proposeDone, setProposeDone] = useState(false);
  const [isPending, startTransition] = useTransition();
  const [showQR, setShowQR] = useState(false);
  const [showNewCustomer, setShowNewCustomer] = useState(false);
  const debounceRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  const search = useCallback(async (value: string) => {
    if (value.length < 2) { setSearchResults([]); setShowDropdown(false); return; }
    setLoadingSearch(true);
    try {
      const res = await fetch(`/api/customers/search?q=${encodeURIComponent(value)}`);
      setSearchResults(res.ok ? await res.json() : []);
    } catch { setSearchResults([]); }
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
    setExpandedParent(null);
    setExpandedChild(null);
    setTagSearch("");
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

  const tagTree = parseTagTree(visitTags);
  const allTags = allLeafTags(tagTree);
  const filteredTags = tagSearch.trim().length >= 1
    ? allTags.filter((t) => t.toLowerCase().includes(tagSearch.toLowerCase()))
    : [];

  const isTagActive = (tag: string) =>
    selectedTags.some((t) => t === tag || t.startsWith(`${tag} > `));

  const isParentActive = (parent: string) => isTagActive(parent);

  const isChildActive = (parent: string, child: string) => {
    const prefix = `${parent} > ${child}`;
    return selectedTags.some((t) => t === prefix || t.startsWith(`${prefix} > `));
  };

  const isGrandchildActive = (parent: string, child: string, gc: string) =>
    selectedTags.includes(`${parent} > ${child} > ${gc}`);

  const toggleParent = (parent: string, hasChildren: boolean) => {
    if (isParentActive(parent)) {
      setSelectedTags((prev) => prev.filter((t) => t !== parent && !t.startsWith(`${parent} > `)));
      if (expandedParent === parent) { setExpandedParent(null); setExpandedChild(null); }
    } else {
      setSelectedTags((prev) => [...prev, parent]);
      setExpandedParent(hasChildren ? parent : null);
      setExpandedChild(null);
    }
  };

  const toggleChild = (parent: string, child: string, hasGrandchildren: boolean) => {
    const fullTag = `${parent} > ${child}`;
    if (hasGrandchildren) {
      // Ouvre/ferme le panneau petits-enfants sans modifier la sélection
      setExpandedChild((prev) => (prev === child ? null : child));
    } else {
      const isActive = selectedTags.includes(fullTag);
      setSelectedTags((prev) =>
        isActive ? prev.filter((t) => t !== fullTag) : [...prev, fullTag]
      );
    }
  };

  const toggleGrandchild = (parent: string, child: string, gc: string) => {
    const fullTag = `${parent} > ${child} > ${gc}`;
    setSelectedTags((prev) =>
      prev.includes(fullTag) ? prev.filter((t) => t !== fullTag) : [...prev, fullTag]
    );
  };

  const selectTagDirect = (tag: string) => {
    setSelectedTags((prev) => {
      const isOn = prev.includes(tag);
      return isOn ? prev.filter((t) => t !== tag) : [...prev, tag];
    });
  };

  const handleAddVisit = (force = false) => {
    if (!selectedSummary) return;
    startTransition(async () => {
      const addedBy = sessionStorage.getItem("seller_name") ?? undefined;
      const storeLocation = sessionStorage.getItem("seller_location") ?? undefined;
      const res = await fetch("/api/visits", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          customerId: selectedSummary.customer.id,
          shopId, tags: selectedTags, addedBy, storeLocation,
          spendRange: spendRange ?? undefined,
          force,
        }),
      });
      const data = await res.json();
      if (!res.ok) { setVisitState({ status: "error", message: data.error ?? "Erreur" }); return; }
      if (data.requiresConfirmation) {
        setVisitState({ status: "requiresConfirmation", minutesAgo: data.minutesAgo ?? 0 });
        return;
      }
      if (navigator.vibrate) navigator.vibrate(200);
      const newCount = data.visitCount as number;
      const isReward = newCount % rewardThreshold === 0;
      setVisitState({ status: "success", visitCount: newCount, isReward });
      setSelectedTags([]);
      setSpendRange(null);
      setExpandedParent(null);
      setSelectedSummary((prev) => prev ? { ...prev, customer: { ...prev.customer, visit_count: newCount } } : prev);
    });
  };

  const handlePropose = async () => {
    if (!selectedSummary) return;
    setProposePending(true);
    await fetch("/api/custom-promos/request", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ customerId: selectedSummary.customer.id, note: proposeNote }),
    });
    setProposePending(false);
    setProposeDone(true);
    setTimeout(() => { setShowProposeModal(false); setProposeDone(false); setProposeNote(""); }, 2000);
  };

  const handleRedeem = async (voucherId: string) => {
    setRedeemingVoucherId(voucherId);
    const res = await fetch("/api/vouchers/redeem", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ voucherId }),
    });
    setRedeemingVoucherId(null);
    if (res.ok) {
      setSelectedSummary((prev) =>
        prev ? { ...prev, activeVouchers: prev.activeVouchers.filter((v) => v.id !== voucherId) } : prev
      );
    }
  };

  const customer = selectedSummary?.customer;
  const currentCount = customer?.visit_count ?? 0;

  // ─── Overlay récompense ──────────────────────────────────────────────────

  if (visitState.status === "success" && visitState.isReward) {
    return (
      <div className="fixed inset-0 z-50 flex flex-col items-center justify-center px-6 text-center"
        style={{ background: "linear-gradient(160deg, #14532d 0%, #052e16 100%)" }}>
        <div className="mb-6 flex h-24 w-24 items-center justify-center rounded-full"
          style={{ background: "rgba(255,255,255,0.12)", fontSize: 48 }}>
          🎉
        </div>
        <h1 className="text-3xl font-black text-white mb-2">Récompense<br />débloquée !</h1>
        <p className="text-green-300/70 mb-12 text-base">
          {visitState.visitCount} visites — le bon a été envoyé par email.
        </p>
        <button
          onClick={() => { setVisitState({ status: "idle" }); selectCustomer(selectedSummary!.customer.id); }}
          className="w-full max-w-xs rounded-2xl bg-white py-5 text-lg font-bold text-green-800 shadow-2xl active:scale-95 transition-all mb-4"
        >
          APPLIQUER LA REMISE
        </button>
        <button
          onClick={() => setVisitState({ status: "idle" })}
          className="text-green-300/50 text-sm underline underline-offset-4"
        >
          Continuer sans appliquer
        </button>
      </div>
    );
  }

  const canRecord = !!selectedSummary && visitState.status !== "success" && visitState.status !== "requiresConfirmation";

  return (
    <div className="flex h-full flex-col">
      {/* ─── Zone scrollable ─────────────────────────────────────────────── */}
      <div className="flex-1 space-y-4 overflow-y-auto overscroll-none pb-28 pt-1">

        {/* Barre de recherche */}
        <div className="relative flex items-center gap-2">
          <div className="relative flex-1">
            <Search className="absolute left-4 top-1/2 -translate-y-1/2 h-5 w-5 text-white/30 pointer-events-none" />
            <input
              type="search"
              value={query}
              onChange={(e) => handleQueryChange(e.target.value)}
              onFocus={() => query.length >= 2 && setShowDropdown(true)}
              onBlur={() => setTimeout(() => setShowDropdown(false), 150)}
              placeholder="Prénom ou email de la cliente…"
              autoComplete="off"
              className="w-full rounded-2xl py-4 pl-12 pr-4 text-base text-white placeholder:text-white/25 outline-none transition-colors"
              style={{
                background: "rgba(255,255,255,0.06)",
                border: "0.5px solid rgba(255,255,255,0.1)",
              }}
            />
            {loadingSearch && (
              <span className="absolute right-4 top-1/2 -translate-y-1/2 h-4 w-4 animate-spin rounded-full border-2 border-white/20 border-t-green-500" />
            )}
          </div>

          {/* QR */}
          <button
            onClick={() => setShowQR(true)}
            className="flex h-14 w-14 shrink-0 items-center justify-center rounded-2xl transition-colors active:scale-95"
            style={{ background: "rgba(255,255,255,0.06)", border: "0.5px solid rgba(255,255,255,0.1)" }}
            aria-label="Scanner QR Code"
          >
            <Camera className="h-6 w-6 text-white/50" />
          </button>

          {/* Dropdown résultats */}
          {showDropdown && searchResults.length > 0 && (
            <div
              className="absolute top-full left-0 z-40 mt-2 w-[calc(100%-64px)] rounded-2xl overflow-hidden shadow-2xl"
              style={{ background: "#0d0d14", border: "0.5px solid rgba(255,255,255,0.1)" }}
            >
              {searchResults.map((c) => (
                <button
                  key={c.id}
                  onMouseDown={() => handleSelectFromSearch(c)}
                  className="flex w-full items-center gap-3 px-4 py-3.5 text-left transition-colors hover:bg-white/5 active:bg-white/10"
                  style={{ borderTop: "0.5px solid rgba(255,255,255,0.06)" }}
                >
                  <div
                    className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full text-sm font-bold"
                    style={{ background: "rgba(34,197,94,0.15)", color: "rgba(134,239,172,0.9)" }}
                  >
                    {customerInitial(c)}
                  </div>
                  <div className="min-w-0">
                    <p className="truncate text-sm font-semibold text-white">{formatCustomerName(c)}</p>
                    <p className="truncate text-xs text-white/35">{c.email}</p>
                  </div>
                  <span
                    className="ml-auto shrink-0 rounded-full px-2 py-0.5 text-xs font-bold"
                    style={{ background: "rgba(34,197,94,0.1)", color: "rgba(134,239,172,0.8)" }}
                  >
                    {c.visit_count}v
                  </span>
                </button>
              ))}
            </div>
          )}
          {showDropdown && searchResults.length === 0 && query.length >= 2 && !loadingSearch && (
            <div
              className="absolute top-full left-0 z-40 mt-2 w-[calc(100%-64px)] rounded-2xl px-4 py-3 text-sm text-white/30"
              style={{ background: "#0d0d14", border: "0.5px solid rgba(255,255,255,0.1)" }}
            >
              Aucun résultat — créer une nouvelle cliente ?
            </div>
          )}
        </div>

        {/* Chargement */}
        {loadingCustomer && (
          <div className="flex items-center justify-center py-16">
            <span className="h-8 w-8 animate-spin rounded-full border-2 border-white/10 border-t-green-500" />
          </div>
        )}

        {/* ─── Carte cliente ─────────────────────────────────────────────── */}
        {selectedSummary && !loadingCustomer && (
          <div className="space-y-3">

            {/* En-tête + jauge */}
            <div
              className="rounded-2xl overflow-hidden"
              style={{ background: "rgba(255,255,255,0.04)", border: "0.5px solid rgba(255,255,255,0.1)" }}
            >
              {/* Identité */}
              <div className="flex items-center gap-4 px-5 pt-5 pb-4">
                <div
                  className="flex h-14 w-14 shrink-0 items-center justify-center rounded-full text-xl font-black"
                  style={{ background: "rgba(34,197,94,0.15)", color: "rgba(134,239,172,0.9)" }}
                >
                  {customerInitial(customer!)}
                </div>
                <div className="min-w-0 flex-1">
                  <p className="text-lg font-bold text-white truncate leading-tight">{formatCustomerName(customer!)}</p>
                  <p className="text-xs text-white/35 truncate mt-0.5">{customer!.email}</p>
                </div>
                <button
                  onClick={() => { setSelectedSummary(null); setQuery(""); }}
                  className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full"
                  style={{ background: "rgba(255,255,255,0.06)" }}
                >
                  <X className="h-4 w-4 text-white/40" />
                </button>
              </div>
              {(customer!.unsubscribed_at || selectedSummary.avgValueScore != null) && (
                <div className="px-5 pb-3 flex flex-wrap gap-1.5">
                  {customer!.unsubscribed_at && (
                    <span
                      className="inline-flex items-center gap-1 rounded px-2 py-0.5 text-[10px] font-medium"
                      style={{ background: "rgba(239,68,68,0.1)", color: "rgba(252,165,165,0.75)", border: "0.5px solid rgba(239,68,68,0.2)" }}
                    >
                      <MailX className="h-3 w-3" />
                      Désinscrite — aucun email ne sera envoyé
                    </span>
                  )}
                  {selectedSummary.avgValueScore != null && (() => {
                    const tier = getValueTier(selectedSummary.avgValueScore!);
                    return (
                      <span
                        className="inline-flex items-center rounded px-2 py-0.5 text-[10px] font-semibold"
                        style={{ background: tier.bg, color: tier.color, border: `0.5px solid ${tier.border}` }}
                      >
                        {tier.label}
                      </span>
                    );
                  })()}
                </div>
              )}

              {/* Séparateur */}
              <div style={{ borderTop: "0.5px solid rgba(255,255,255,0.07)" }} />

              {/* Jauge */}
              <div className="px-5 py-4">
                <VisitGauge count={currentCount} threshold={rewardThreshold} />
              </div>

              {/* Bons actifs */}
              {selectedSummary.activeVouchers.map((voucher) => {
                const label = voucher.discount_pct > 0
                  ? `-${voucher.discount_pct}% de réduction`
                  : voucher.reward_label ?? "Cadeau offert";
                const isConfirming = confirmRedeemId === voucher.id;
                const isRedeeming = redeemingVoucherId === voucher.id;
                const daysLeft = Math.ceil((new Date(voucher.expires_at).getTime() - Date.now()) / 86400000);
                return (
                  <div key={voucher.id}>
                    <div style={{ borderTop: "0.5px solid rgba(255,255,255,0.07)" }} />
                    <div
                      className="px-5 py-4 space-y-3"
                      style={{ background: "rgba(251,191,36,0.07)" }}
                    >
                      {/* Ligne titre */}
                      <div className="flex items-start gap-3">
                        <Sparkles className="h-4 w-4 text-amber-400 shrink-0 mt-0.5" />
                        <div className="min-w-0 flex-1">
                          <p className="text-sm font-bold text-amber-300 leading-snug">{label}</p>
                          <p className="text-xs text-amber-500/60 mt-0.5">
                            {daysLeft <= 1 ? "Expire demain" : `Valable encore ${daysLeft} jours`}
                          </p>
                        </div>
                      </div>
                      {/* Boutons */}
                      {isConfirming ? (
                        <div className="flex gap-2 pl-7">
                          <button
                            onClick={() => setConfirmRedeemId(null)}
                            className="flex-1 rounded-xl py-2 text-xs transition-all"
                            style={{ background: "rgba(255,255,255,0.05)", border: "0.5px solid rgba(255,255,255,0.1)", color: "rgba(229,229,229,0.45)" }}
                          >
                            Annuler
                          </button>
                          <button
                            onClick={async () => { setConfirmRedeemId(null); await handleRedeem(voucher.id); }}
                            disabled={isRedeeming}
                            className="flex-1 rounded-xl py-2 text-xs font-bold transition-all disabled:opacity-50"
                            style={{ background: "rgba(251,191,36,0.2)", border: "0.5px solid rgba(251,191,36,0.4)", color: "rgba(253,224,71,0.95)" }}
                          >
                            {isRedeeming ? "…" : "Confirmer l'utilisation"}
                          </button>
                        </div>
                      ) : (
                        <button
                          onClick={() => setConfirmRedeemId(voucher.id)}
                          className="ml-7 w-[calc(100%-1.75rem)] rounded-xl py-2 text-xs font-semibold transition-all active:scale-95"
                          style={{ background: "rgba(251,191,36,0.13)", border: "0.5px solid rgba(251,191,36,0.3)", color: "rgba(253,224,71,0.85)" }}
                        >
                          Marquer comme utilisé
                        </button>
                      )}
                    </div>
                  </div>
                );
              })}
            </div>

            {/* Succès (non-reward) */}
            {visitState.status === "success" && !visitState.isReward && (
              <div
                className="flex items-center gap-3 rounded-2xl px-5 py-4"
                style={{ background: "rgba(34,197,94,0.1)", border: "0.5px solid rgba(34,197,94,0.2)" }}
              >
                <Check className="h-6 w-6 text-green-400 shrink-0" />
                <div>
                  <p className="text-sm font-bold text-green-300">Passage enregistré</p>
                  <p className="text-xs text-green-400/60">{visitState.visitCount} visites au total</p>
                </div>
              </div>
            )}

            {/* Confirmation doublon */}
            {visitState.status === "requiresConfirmation" && (
              <div
                className="rounded-2xl px-5 py-4 space-y-3"
                style={{ background: "rgba(234,179,8,0.1)", border: "0.5px solid rgba(234,179,8,0.3)" }}
              >
                <div className="flex items-center gap-2">
                  <AlertCircle className="h-5 w-5 text-amber-400 shrink-0" />
                  <p className="text-sm font-semibold text-amber-300">
                    Déjà enregistrée il y a {visitState.minutesAgo} min
                  </p>
                </div>
                <p className="text-xs text-amber-400/60">
                  Vous êtes sûr de vouloir comptabiliser un deuxième passage ?
                </p>
                <div className="flex gap-2 pt-1">
                  <button
                    onClick={() => setVisitState({ status: "idle" })}
                    className="flex-1 rounded-xl py-3 text-sm font-medium transition-all active:scale-95"
                    style={{ background: "rgba(255,255,255,0.06)", color: "rgba(255,255,255,0.5)" }}
                  >
                    Annuler
                  </button>
                  <button
                    onClick={() => handleAddVisit(true)}
                    disabled={isPending}
                    className="flex-1 rounded-xl py-3 text-sm font-bold transition-all active:scale-95 disabled:opacity-60"
                    style={{ background: "rgba(234,179,8,0.2)", border: "0.5px solid rgba(234,179,8,0.4)", color: "rgba(253,224,71,0.95)" }}
                  >
                    {isPending ? "…" : "Confirmer"}
                  </button>
                </div>
              </div>
            )}

            {/* Erreur */}
            {visitState.status === "error" && (
              <div
                className="flex items-center gap-3 rounded-2xl px-5 py-4"
                style={{ background: "rgba(239,68,68,0.1)", border: "0.5px solid rgba(239,68,68,0.2)" }}
              >
                <AlertCircle className="h-5 w-5 text-red-400 shrink-0" />
                <p className="text-sm text-red-300">{visitState.message}</p>
              </div>
            )}

            {/* ─── Catégorie d'achat (méga-menu 3 niveaux) ─────────────── */}
            {tagTree.length > 0 && (
              <div
                className="rounded-2xl overflow-hidden"
                style={{ background: "rgba(255,255,255,0.04)", border: "0.5px solid rgba(255,255,255,0.1)" }}
              >
                {/* Header */}
                <div className="flex items-center justify-between px-5 py-3.5">
                  <div className="flex items-center gap-2">
                    <p className="text-[11px] font-semibold uppercase tracking-widest text-white/40">
                      Catégorie d&apos;achat
                    </p>
                    {selectedTags.length > 0 && (
                      <span
                        className="rounded-full px-2 py-0.5 text-[10px] font-bold"
                        style={{ background: "rgba(34,197,94,0.15)", color: "rgba(134,239,172,0.9)" }}
                      >
                        {selectedTags.length}
                      </span>
                    )}
                  </div>
                  <span className="text-[10px] text-white/20">optionnel</span>
                </div>

                {/* Barre de recherche */}
                <div className="px-4 pb-3">
                  <input
                    type="text"
                    value={tagSearch}
                    onChange={(e) => setTagSearch(e.target.value)}
                    placeholder="Rechercher une catégorie…"
                    className="w-full rounded-xl px-3.5 py-2.5 text-sm outline-none"
                    style={{
                      background: "rgba(255,255,255,0.05)",
                      border: "0.5px solid rgba(255,255,255,0.1)",
                      color: "rgba(255,255,255,0.7)",
                    }}
                  />
                </div>

                {/* Mode recherche : liste plate filtrée */}
                {tagSearch.trim().length >= 1 ? (
                  <div
                    className="px-4 pb-4"
                    style={{ borderTop: "0.5px solid rgba(255,255,255,0.07)" }}
                  >
                    {filteredTags.length === 0 ? (
                      <p className="text-xs text-white/25 py-2">Aucun résultat</p>
                    ) : (
                      <div className="flex flex-wrap gap-2 pt-3">
                        {filteredTags.map((tag) => {
                          const active = selectedTags.includes(tag);
                          return (
                            <button
                              key={tag}
                              onClick={() => selectTagDirect(tag)}
                              className="rounded-full px-3 py-1.5 text-xs font-medium transition-all active:scale-95"
                              style={
                                active
                                  ? { background: "rgba(34,197,94,0.2)", border: "0.5px solid rgba(34,197,94,0.45)", color: "rgba(134,239,172,0.95)" }
                                  : { background: "rgba(255,255,255,0.05)", border: "0.5px solid rgba(255,255,255,0.1)", color: "rgba(255,255,255,0.55)" }
                              }
                            >
                              {tag}
                            </button>
                          );
                        })}
                      </div>
                    )}
                  </div>
                ) : (
                  <>
                    {/* Niveau 1 : Grille parents */}
                    <div className="grid grid-cols-2 gap-2 px-4 pb-3 sm:grid-cols-3">
                      {tagTree.map(({ parent, children }) => {
                        const active = isParentActive(parent);
                        const expanded = expandedParent === parent;
                        return (
                          <button
                            key={parent}
                            onClick={() => toggleParent(parent, children.length > 0)}
                            className="flex items-center justify-between rounded-xl px-3.5 py-3 text-sm font-medium transition-all active:scale-95"
                            style={
                              active
                                ? { background: "rgba(34,197,94,0.18)", border: "0.5px solid rgba(34,197,94,0.4)", color: "rgba(134,239,172,0.95)" }
                                : { background: "rgba(255,255,255,0.04)", border: "0.5px solid rgba(255,255,255,0.1)", color: "rgba(255,255,255,0.55)" }
                            }
                          >
                            <span className="truncate">{parent}</span>
                            {children.length > 0 && (
                              <ChevronDown
                                className={cn(
                                  "h-3.5 w-3.5 shrink-0 ml-1.5 transition-transform duration-200",
                                  expanded && "rotate-180"
                                )}
                              />
                            )}
                          </button>
                        );
                      })}
                    </div>

                    {/* Niveau 2 : Sous-catégories */}
                    {expandedParent && (() => {
                      const parentNode = tagTree.find((n) => n.parent === expandedParent);
                      if (!parentNode || !parentNode.children.length) return null;
                      return (
                        <div className="px-4 pb-3 pt-3" style={{ borderTop: "0.5px solid rgba(255,255,255,0.07)" }}>
                          <p className="mb-2.5 text-[10px] font-medium text-white/30">
                            {expandedParent} <span className="text-white/20">›</span>
                          </p>
                          <div className="flex flex-wrap gap-2">
                            {parentNode.children.map(({ name: child, grandchildren }) => {
                              const active = isChildActive(expandedParent, child);
                              const expanded2 = expandedChild === child;
                              return (
                                <button
                                  key={child}
                                  onClick={() => toggleChild(expandedParent, child, grandchildren.length > 0)}
                                  className="flex items-center gap-1 rounded-full px-3.5 py-1.5 text-sm font-medium transition-all active:scale-95"
                                  style={
                                    active
                                      ? { background: "rgba(34,197,94,0.22)", border: "0.5px solid rgba(34,197,94,0.5)", color: "rgba(134,239,172,0.95)" }
                                      : { background: "rgba(255,255,255,0.06)", border: "0.5px solid rgba(255,255,255,0.12)", color: "rgba(255,255,255,0.55)" }
                                  }
                                >
                                  {child}
                                  {grandchildren.length > 0 && (
                                    <ChevronDown className={cn("h-3 w-3 shrink-0 transition-transform duration-200", expanded2 && "rotate-180")} />
                                  )}
                                </button>
                              );
                            })}
                          </div>
                        </div>
                      );
                    })()}

                    {/* Niveau 3 : Petits-enfants */}
                    {expandedParent && expandedChild && (() => {
                      const parentNode = tagTree.find((n) => n.parent === expandedParent);
                      const childNode = parentNode?.children.find((c) => c.name === expandedChild);
                      if (!childNode || !childNode.grandchildren.length) return null;
                      return (
                        <div className="px-4 pb-4 pt-3" style={{ borderTop: "0.5px solid rgba(255,255,255,0.07)" }}>
                          <p className="mb-2.5 text-[10px] font-medium text-white/25">
                            {expandedParent} <span className="text-white/15">›</span> {expandedChild} <span className="text-white/15">›</span>
                          </p>
                          <div className="flex flex-wrap gap-2">
                            {childNode.grandchildren.map((gc) => {
                              const active = isGrandchildActive(expandedParent, expandedChild, gc);
                              return (
                                <button
                                  key={gc}
                                  onClick={() => toggleGrandchild(expandedParent, expandedChild, gc)}
                                  className="rounded-full px-3 py-1 text-xs font-medium transition-all active:scale-95"
                                  style={
                                    active
                                      ? { background: "rgba(34,197,94,0.2)", border: "0.5px solid rgba(34,197,94,0.45)", color: "rgba(134,239,172,0.95)" }
                                      : { background: "rgba(255,255,255,0.05)", border: "0.5px solid rgba(255,255,255,0.1)", color: "rgba(255,255,255,0.45)" }
                                  }
                                >
                                  {gc}
                                </button>
                              );
                            })}
                          </div>
                        </div>
                      );
                    })()}
                  </>
                )}
              </div>
            )}

            {/* ─── Panier estimé ────────────────────────────────────────── */}
            <div
              className="rounded-2xl overflow-hidden"
              style={{ background: "rgba(255,255,255,0.04)", border: "0.5px solid rgba(255,255,255,0.1)" }}
            >
              <div className="px-5 pt-4 pb-3">
                <p className="text-[11px] font-semibold uppercase tracking-widest text-white/40">
                  Panier estimé{" "}
                  <span style={{ color: "rgba(255,255,255,0.2)", fontWeight: 400, textTransform: "none", letterSpacing: 0 }}>
                    — optionnel
                  </span>
                </p>
              </div>
              <div className="grid grid-cols-2 gap-2 px-4 pb-4 sm:grid-cols-4">
                {SPEND_RANGES.map(({ value, label }) => (
                  <button
                    key={value}
                    onClick={() => setSpendRange(spendRange === value ? null : value)}
                    className="flex items-center justify-center rounded-xl py-3.5 text-sm font-semibold transition-all active:scale-95"
                    style={
                      spendRange === value
                        ? { background: "rgba(234,179,8,0.15)", border: "0.5px solid rgba(234,179,8,0.35)", color: "rgba(253,224,71,0.9)" }
                        : { background: "rgba(255,255,255,0.04)", border: "0.5px solid rgba(255,255,255,0.1)", color: "rgba(255,255,255,0.45)" }
                    }
                  >
                    {label}
                  </button>
                ))}
              </div>
            </div>

            {/* Proposer une récompense */}
            <button
              onClick={() => setShowProposeModal(true)}
              className="flex w-full items-center justify-center gap-2 rounded-2xl py-3 text-sm font-medium transition-all active:scale-95"
              style={{ background: "rgba(255,255,255,0.03)", border: "0.5px solid rgba(229,229,229,0.1)", color: "rgba(229,229,229,0.4)" }}
            >
              <Gift className="h-4 w-4" />
              Proposer une récompense à l'admin
            </button>

            {/* 3 derniers passages (collapsé) */}
            {selectedSummary.recentVisits.length > 0 && (
              <div
                className="rounded-2xl px-5 py-4 space-y-2"
                style={{ background: "rgba(255,255,255,0.02)", border: "0.5px solid rgba(255,255,255,0.07)" }}
              >
                <p className="text-[10px] font-semibold uppercase tracking-widest text-white/25">
                  Derniers passages
                </p>
                <div className="space-y-1.5">
                  {selectedSummary.recentVisits.map((v) => (
                    <div key={v.id} className="flex items-center justify-between gap-3">
                      <span className="text-xs text-white/40 truncate">
                        {v.tags && v.tags.length > 0 ? v.tags.join(", ") : "—"}
                      </span>
                      <span className="text-xs text-white/20 shrink-0">
                        {new Date(v.created_at).toLocaleDateString("fr-FR", { day: "numeric", month: "short" })}
                      </span>
                    </div>
                  ))}
                </div>
              </div>
            )}
          </div>
        )}
      </div>

      {/* ─── Barre d'action sticky (toujours visible) ───────────────────── */}
      <div
        className="fixed bottom-0 left-0 right-0 z-20 flex items-center gap-3 px-4 py-4"
        style={{
          background: "linear-gradient(0deg, rgba(5,5,10,0.98) 70%, transparent 100%)",
          paddingBottom: "calc(1rem + env(safe-area-inset-bottom))",
        }}
      >
        {/* Nouvelle cliente */}
        <button
          onClick={() => setShowNewCustomer(true)}
          className="flex h-14 w-14 shrink-0 items-center justify-center rounded-2xl transition-all active:scale-90"
          style={{ background: "rgba(255,255,255,0.06)", border: "0.5px solid rgba(255,255,255,0.12)" }}
          aria-label="Nouvelle cliente"
        >
          <Plus className="h-6 w-6 text-white/60" />
        </button>

        {/* +1 PASSAGE */}
        <button
          onClick={() => handleAddVisit()}
          disabled={!canRecord || isPending}
          className="flex h-14 flex-1 items-center justify-center gap-2.5 rounded-2xl text-base font-black tracking-wide transition-all active:scale-[0.97]"
          style={
            canRecord && !isPending
              ? { background: "linear-gradient(135deg, #16a34a, #15803d)", color: "#fff", boxShadow: "0 4px 24px rgba(22,163,74,0.35)" }
              : { background: "rgba(255,255,255,0.06)", color: "rgba(255,255,255,0.25)", border: "0.5px solid rgba(255,255,255,0.08)" }
          }
        >
          {isPending ? (
            <span className="h-5 w-5 animate-spin rounded-full border-2 border-white/30 border-t-white" />
          ) : (
            "+1 PASSAGE"
          )}
        </button>
      </div>

      {/* ─── Modal proposer récompense ──────────────────────────────────── */}
      {showProposeModal && selectedSummary && (
        <div
          className="fixed inset-0 z-50 flex items-end justify-center"
          style={{ background: "rgba(0,0,0,0.75)" }}
          onClick={() => !proposePending && setShowProposeModal(false)}
        >
          <div
            className="w-full max-w-lg space-y-4 rounded-t-3xl p-6 pb-10"
            style={{ background: "#0d0d14", border: "0.5px solid rgba(229,229,229,0.1)" }}
            onClick={(e) => e.stopPropagation()}
          >
            <div className="mx-auto h-1 w-10 rounded-full" style={{ background: "rgba(255,255,255,0.15)" }} />
            <div className="flex items-center justify-between pt-1">
              <h2 className="text-base font-semibold text-white">Proposer une récompense</h2>
              <button
                onClick={() => setShowProposeModal(false)}
                className="flex h-8 w-8 items-center justify-center rounded-full"
                style={{ background: "rgba(255,255,255,0.06)" }}
              >
                <X className="h-4 w-4 text-white/50" />
              </button>
            </div>
            <p className="text-sm text-white/40">
              Pour <strong className="text-white/70">{formatCustomerName(selectedSummary.customer)}</strong> · {selectedSummary.customer.visit_count} visites
            </p>
            {proposeDone ? (
              <div
                className="flex items-center gap-3 rounded-xl px-4 py-4"
                style={{ background: "rgba(34,197,94,0.08)", border: "0.5px solid rgba(34,197,94,0.2)" }}
              >
                <Check className="h-5 w-5 text-emerald-400 shrink-0" />
                <p className="text-sm font-medium text-emerald-300/80">Demande envoyée à l'admin !</p>
              </div>
            ) : (
              <>
                <textarea
                  value={proposeNote}
                  onChange={(e) => setProposeNote(e.target.value)}
                  placeholder="Pourquoi mérite-t-elle une récompense ? (optionnel)"
                  rows={3}
                  className="w-full resize-none rounded-xl px-4 py-3 text-sm text-white placeholder:text-white/25 outline-none"
                  style={{ background: "rgba(255,255,255,0.05)", border: "0.5px solid rgba(229,229,229,0.12)" }}
                />
                <button
                  onClick={handlePropose}
                  disabled={proposePending}
                  className="w-full rounded-xl py-4 text-base font-bold text-white transition-all active:scale-[0.98] disabled:opacity-60"
                  style={{ background: "linear-gradient(135deg, rgba(229,229,229,0.12), rgba(229,229,229,0.06))", border: "0.5px solid rgba(229,229,229,0.2)" }}
                >
                  {proposePending ? "Envoi…" : "Envoyer la demande"}
                </button>
              </>
            )}
          </div>
        </div>
      )}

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
          onCreated={(customerId) => { setShowNewCustomer(false); selectCustomer(customerId); }}
        />
      )}
    </div>
  );
}
