"use client";

import { useState, useTransition, useRef, useCallback } from "react";
import { Search, Plus, X, Check, AlertCircle, Sparkles, ChevronDown, Gift, MailX, QrCode } from "lucide-react";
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
  { min: 4.5, label: "Ambassadrice", color: "#1C1C1E", bg: "#F2F2F7", border: "#E5E5EA" },
  { min: 2.5, label: "Précieuse", color: "#92610A", bg: "#FFF9E6", border: "#FDE68A" },
  { min: 0, label: "Flux", color: "#5865F2", bg: "#EEF0FF", border: "#C7CCFF" },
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

function getTagEmoji(tag: string): string {
  const t = tag.toLowerCase();
  if (/haut|top|shirt|pull|chemise|t-shirt|tshirt|blouse/.test(t)) return "👕";
  if (/robe|combinaison/.test(t)) return "👗";
  if (/bas|pantalon|jean|short|jupe/.test(t)) return "👖";
  if (/veste|manteau|blouson|cardigan|parka/.test(t)) return "🧥";
  if (/chaussure|botte|sneaker|escarpin|ballerine/.test(t)) return "👟";
  if (/sac|maroquin|pochette|cabas/.test(t)) return "👜";
  if (/bijou|collier|bracelet|bague|montre/.test(t)) return "💍";
  if (/accessoire|ceinture|foulard|écharpe|chapeau/.test(t)) return "🧣";
  if (/parfum|beauté|cosmétique|maquillage|soin/.test(t)) return "💄";
  if (/cadeau|gift|carte/.test(t)) return "🎁";
  if (/lingerie|sous-vêtement/.test(t)) return "👙";
  if (/sport|yoga|fitness/.test(t)) return "🏋️";
  return "🛍️";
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

// ─── Modal Nouvelle cliente ──────────────────────────────────────────────────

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
    <div className="fixed inset-0 z-50 flex items-end justify-center bg-black/40" onClick={onClose}>
      <div
        className="w-full max-w-lg space-y-4 rounded-t-3xl p-6 pb-10"
        style={{ background: "#FFFFFF", border: "1px solid #E5E5EA" }}
        onClick={(e) => e.stopPropagation()}
      >
        <div className="mx-auto h-1 w-10 rounded-full" style={{ background: "#E5E5EA" }} />
        <div className="flex items-center justify-between pt-1">
          <h2 className="text-lg font-semibold" style={{ color: "#1C1C1E" }}>Nouvelle cliente</h2>
          <button
            onClick={onClose}
            className="flex h-9 w-9 items-center justify-center rounded-full hover:bg-[#F2F2F7]"
            style={{ color: "#8E8E93" }}
          >
            <X className="h-4 w-4" />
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
              className="w-full rounded-xl px-4 py-4 text-base outline-none placeholder:text-[#AEAEB2]"
              style={{ background: "#FAFAFA", border: "1px solid #E5E5EA", color: "#1C1C1E" }}
            />
          ))}
        </div>
        {error && (
          <p className="flex items-center gap-2 text-sm" style={{ color: "#DC2626" }}>
            <AlertCircle className="h-4 w-4 shrink-0" /> {error}
          </p>
        )}
        <button
          onClick={handleSubmit}
          disabled={isPending}
          className="w-full rounded-full py-4 text-base font-bold transition-all disabled:opacity-60"
          style={{ background: "#E8FAF0", border: "1px solid #BBF7D0", color: "#15803D" }}
        >
          {isPending ? "Enregistrement…" : "Créer et sélectionner"}
        </button>
      </div>
    </div>
  );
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

  const isParentActive = (parent: string) =>
    selectedTags.some((t) => t === parent || t.startsWith(`${parent} > `));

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
      setSelectedSummary((prev) =>
        prev ? { ...prev, customer: { ...prev.customer, visit_count: newCount } } : prev
      );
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
  const progress = currentCount % rewardThreshold;
  const isReward = currentCount > 0 && currentCount % rewardThreshold === 0;
  const canRecord = !!selectedSummary && visitState.status !== "success" && visitState.status !== "requiresConfirmation";
  const hasVoucher = (selectedSummary?.activeVouchers.length ?? 0) > 0;

  // ─── Overlay récompense ──────────────────────────────────────────────────

  if (visitState.status === "success" && visitState.isReward) {
    return (
      <div
        className="fixed inset-0 z-50 flex flex-col items-center justify-center px-6 text-center"
        style={{ background: "#FFF9E6" }}
      >
        <div className="mb-6 flex h-24 w-24 items-center justify-center rounded-full text-5xl"
          style={{ background: "#FDE68A" }}>
          🎉
        </div>
        <h1 className="text-3xl font-black mb-2" style={{ color: "#92610A" }}>
          Récompense<br />débloquée !
        </h1>
        <p className="mb-12" style={{ color: "#B45309" }}>
          {visitState.visitCount} visites — le bon a été envoyé.
        </p>
        <button
          onClick={() => { setVisitState({ status: "idle" }); selectCustomer(selectedSummary!.customer.id); }}
          className="w-full max-w-xs rounded-full py-5 text-lg font-black text-white mb-4"
          style={{ background: "linear-gradient(90deg, #22C55E, #16A34A)" }}
        >
          APPLIQUER LA REMISE
        </button>
        <button
          onClick={() => setVisitState({ status: "idle" })}
          className="text-sm underline underline-offset-4"
          style={{ color: "#B45309" }}
        >
          Continuer sans appliquer
        </button>
      </div>
    );
  }

  return (
    <div className="relative flex h-full flex-col">
      {/* Décoration de fond */}
      <div className="pointer-events-none absolute inset-0 overflow-hidden">
        <svg className="absolute -top-16 -left-16 h-56 w-56 opacity-[0.05]" viewBox="0 0 224 224" fill="none">
          {[95, 72, 49, 26].map((r) => (
            <circle key={r} cx="112" cy="112" r={r} stroke="#1C1C1E" strokeWidth="1.5" />
          ))}
        </svg>
        <svg className="absolute -bottom-16 -right-16 h-56 w-56 opacity-[0.05]" viewBox="0 0 224 224" fill="none">
          {[95, 72, 49, 26].map((r) => (
            <circle key={r} cx="112" cy="112" r={r} stroke="#1C1C1E" strokeWidth="1.5" />
          ))}
        </svg>
      </div>

      {/* Zone scrollable */}
      <div className="relative z-10 flex-1 overflow-y-auto overscroll-none space-y-4 pb-6">

        {/* Barre de recherche + SCANNER */}
        <div className="relative flex items-center gap-2">
          <div className="relative flex-1">
            <Search
              className="absolute left-4 top-1/2 -translate-y-1/2 h-4 w-4 pointer-events-none"
              style={{ color: "#AEAEB2" }}
            />
            <input
              type="search"
              value={query}
              onChange={(e) => handleQueryChange(e.target.value)}
              onFocus={() => query.length >= 2 && setShowDropdown(true)}
              onBlur={() => setTimeout(() => setShowDropdown(false), 150)}
              placeholder="Rechercher un client…"
              autoComplete="off"
              className="w-full rounded-full py-3 pl-10 pr-4 text-sm outline-none placeholder:text-[#AEAEB2] bg-white"
              style={{ border: "1px solid #E5E5EA", color: "#1C1C1E" }}
            />
            {loadingSearch && (
              <span
                className="absolute right-4 top-1/2 -translate-y-1/2 h-4 w-4 animate-spin rounded-full border-2 border-t-transparent"
                style={{ borderColor: "#E5E5EA", borderTopColor: "#5865F2" }}
              />
            )}
          </div>

          {/* Bouton SCANNER */}
          <button
            onClick={() => setShowQR(true)}
            className="flex items-center gap-2 rounded-full px-4 py-3 text-sm font-bold text-white transition-all active:scale-95"
            style={{ background: "#1C1C1E" }}
          >
            <QrCode className="h-4 w-4" />
            <span className="hidden xs:inline">SCANNER</span>
          </button>

          {/* Dropdown résultats */}
          {showDropdown && searchResults.length > 0 && (
            <div
              className="absolute top-full left-0 z-40 mt-2 w-full rounded-2xl overflow-hidden"
              style={{ background: "#FFFFFF", border: "1px solid #E5E5EA", boxShadow: "0 8px 24px rgba(0,0,0,0.08)" }}
            >
              {searchResults.map((c, idx) => (
                <button
                  key={c.id}
                  onMouseDown={() => handleSelectFromSearch(c)}
                  className="flex w-full items-center gap-3 px-4 py-3.5 text-left transition-colors hover:bg-[#F2F2F7]"
                  style={idx > 0 ? { borderTop: "1px solid #F2F2F7" } : undefined}
                >
                  <div
                    className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full text-sm font-bold"
                    style={{ background: "#EEF0FF", color: "#5865F2" }}
                  >
                    {customerInitial(c)}
                  </div>
                  <div className="min-w-0 flex-1">
                    <p className="truncate text-sm font-semibold" style={{ color: "#1C1C1E" }}>{formatCustomerName(c)}</p>
                    <p className="truncate text-xs" style={{ color: "#8E8E93" }}>{c.email}</p>
                  </div>
                  <span
                    className="rounded-full px-2 py-0.5 text-[10px] font-bold"
                    style={{ background: "#EEF0FF", color: "#5865F2" }}
                  >
                    {c.visit_count}v
                  </span>
                </button>
              ))}
            </div>
          )}
          {showDropdown && searchResults.length === 0 && query.length >= 2 && !loadingSearch && (
            <div
              className="absolute top-full left-0 z-40 mt-2 w-full rounded-2xl px-4 py-3 text-sm bg-white"
              style={{ border: "1px solid #E5E5EA", color: "#8E8E93" }}
            >
              Aucun résultat — créer une nouvelle cliente ?
            </div>
          )}
        </div>

        {/* Chargement */}
        {loadingCustomer && (
          <div className="flex justify-center py-12">
            <span
              className="h-8 w-8 animate-spin rounded-full border-2 border-t-transparent"
              style={{ borderColor: "#E5E5EA", borderTopColor: "#5865F2" }}
            />
          </div>
        )}

        {/* État vide */}
        {!selectedSummary && !loadingCustomer && (
          <div className="flex flex-col items-center justify-center py-16 text-center">
            <div
              className="mb-4 flex h-16 w-16 items-center justify-center rounded-full"
              style={{ background: "#EEF0FF" }}
            >
              <Search className="h-7 w-7" style={{ color: "#5865F2" }} />
            </div>
            <p className="text-sm font-medium" style={{ color: "#8E8E93" }}>
              Recherchez ou scannez une cliente
            </p>
          </div>
        )}

        {/* ─── Contenu cliente ───────────────────────────────────────── */}
        {selectedSummary && !loadingCustomer && (
          <div className="space-y-4">

            {/* Ligne 1 : Carte cliente + Bon / Jauge points */}
            <div className="grid grid-cols-2 gap-3">

              {/* Carte cliente */}
              <div className="bento-card p-4">
                <div className="flex items-start justify-between mb-3">
                  <p className="text-[9px] font-semibold uppercase tracking-wider" style={{ color: "#AEAEB2" }}>
                    ID client
                  </p>
                  <button
                    onClick={() => { setSelectedSummary(null); setQuery(""); setVisitState({ status: "idle" }); }}
                    className="flex h-5 w-5 items-center justify-center rounded-full transition-colors hover:bg-[#F2F2F7] -mr-1 -mt-1"
                    style={{ color: "#AEAEB2" }}
                  >
                    <X className="h-3.5 w-3.5" />
                  </button>
                </div>

                <div className="flex flex-col items-center text-center gap-2">
                  <div
                    className="flex h-14 w-14 items-center justify-center rounded-full text-2xl font-black text-white"
                    style={{ background: "#5865F2" }}
                  >
                    {customerInitial(customer!)}
                  </div>
                  <div className="leading-tight">
                    {customer!.last_name && (
                      <p className="font-black text-base" style={{ color: "#1C1C1E" }}>
                        {customer!.last_name.toUpperCase()}
                      </p>
                    )}
                    <p className="font-semibold text-sm" style={{ color: "#48484A" }}>
                      {customer!.first_name ?? customer!.email.split("@")[0]}
                    </p>
                  </div>

                  {selectedSummary.avgValueScore != null && (() => {
                    const tier = getValueTier(selectedSummary.avgValueScore!);
                    return (
                      <span
                        className="inline-flex items-center gap-1 rounded-full px-2.5 py-0.5 text-[10px] font-bold"
                        style={{ background: tier.bg, color: tier.color, border: `1px solid ${tier.border}` }}
                      >
                        ◈ {tier.label}
                      </span>
                    );
                  })()}

                  {customer!.unsubscribed_at && (
                    <span
                      className="inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-[9px] font-medium"
                      style={{ background: "#FFE5E5", color: "#DC2626", border: "1px solid #FECACA" }}
                    >
                      <MailX className="h-2.5 w-2.5" /> Désinscrite
                    </span>
                  )}
                </div>
              </div>

              {/* Bon actif (dark navy) ou jauge points */}
              {hasVoucher ? (() => {
                const voucher = selectedSummary.activeVouchers[0];
                const label = voucher.discount_pct > 0
                  ? `-${voucher.discount_pct}% de réduction`
                  : voucher.reward_label ?? "Cadeau offert";
                const isConfirming = confirmRedeemId === voucher.id;
                const isRedeeming = redeemingVoucherId === voucher.id;
                return (
                  <div className="flex flex-col rounded-2xl p-4" style={{ background: "#0F172A" }}>
                    <div className="flex items-start justify-between mb-1">
                      <span className="text-2xl">🎁</span>
                    </div>
                    <p className="flex-1 text-sm font-black leading-tight text-white my-2">
                      {label} !
                    </p>
                    {isConfirming ? (
                      <div className="space-y-2">
                        <p className="text-[10px]" style={{ color: "rgba(255,255,255,0.4)" }}>Confirmer ?</p>
                        <div className="flex gap-1">
                          <button
                            onClick={() => setConfirmRedeemId(null)}
                            className="flex-1 rounded-full py-1.5 text-[10px] font-medium"
                            style={{ border: "1px solid rgba(255,255,255,0.2)", color: "rgba(255,255,255,0.5)" }}
                          >
                            Non
                          </button>
                          <button
                            onClick={async () => { setConfirmRedeemId(null); await handleRedeem(voucher.id); }}
                            disabled={isRedeeming}
                            className="flex-1 rounded-full py-1.5 text-[10px] font-black text-[#1C1C1E] disabled:opacity-50"
                            style={{ background: "#F59E0B" }}
                          >
                            Oui
                          </button>
                        </div>
                      </div>
                    ) : (
                      <button
                        onClick={() => setConfirmRedeemId(voucher.id)}
                        className="w-full rounded-full py-2.5 text-[11px] font-black uppercase tracking-wide text-[#1C1C1E]"
                        style={{ background: "#F59E0B" }}
                      >
                        MARQUER DONNÉ
                      </button>
                    )}
                  </div>
                );
              })() : (
                isReward ? (
                  <div
                    className="bento-card flex flex-col items-center justify-center gap-2 p-4 text-center"
                    style={{ background: "#FFF9E6", borderColor: "#FDE68A" }}
                  >
                    <Sparkles className="h-8 w-8" style={{ color: "#FF9500" }} />
                    <p className="text-sm font-black leading-tight" style={{ color: "#92610A" }}>
                      Remise<br />disponible !
                    </p>
                  </div>
                ) : (
                  <div className="bento-card flex flex-col p-4">
                    <p className="mb-1 text-[9px] font-semibold uppercase tracking-wider" style={{ color: "#AEAEB2" }}>
                      Points
                    </p>
                    <div className="flex items-baseline gap-0.5 mb-0.5">
                      <span className="text-4xl font-black tabular-nums leading-none" style={{ color: "#1C1C1E" }}>
                        {progress}
                      </span>
                      <span className="text-lg font-black" style={{ color: "#AEAEB2" }}>
                        /{rewardThreshold}
                      </span>
                    </div>
                    <p className="mb-3 text-xs" style={{ color: "#8E8E93" }}>points</p>
                    {(() => {
                      const blocks = Math.min(rewardThreshold, 10);
                      const filled = rewardThreshold <= 10
                        ? progress
                        : Math.round((progress / rewardThreshold) * blocks);
                      return (
                        <div className="mt-auto flex gap-0.5">
                          {Array.from({ length: blocks }).map((_, i) => (
                            <div
                              key={i}
                              className="h-2.5 flex-1 rounded-sm transition-colors"
                              style={{ background: i < filled ? "#5865F2" : "#E5E5EA" }}
                            />
                          ))}
                        </div>
                      );
                    })()}
                  </div>
                )
              )}
            </div>

            {/* Messages de statut */}
            {visitState.status === "success" && !visitState.isReward && (
              <div
                className="flex items-center gap-3 rounded-2xl px-4 py-3.5"
                style={{ background: "#E8FAF0", border: "1px solid #BBF7D0" }}
              >
                <Check className="h-5 w-5 shrink-0" style={{ color: "#34C759" }} />
                <div>
                  <p className="text-sm font-bold" style={{ color: "#15803D" }}>Passage enregistré</p>
                  <p className="text-xs" style={{ color: "#34C759" }}>{visitState.visitCount} visites au total</p>
                </div>
              </div>
            )}

            {visitState.status === "requiresConfirmation" && (
              <div
                className="rounded-2xl px-4 py-4 space-y-3"
                style={{ background: "#FFF9E6", border: "1px solid #FDE68A" }}
              >
                <div className="flex items-center gap-2">
                  <AlertCircle className="h-5 w-5 shrink-0" style={{ color: "#FF9500" }} />
                  <p className="text-sm font-semibold" style={{ color: "#92610A" }}>
                    Déjà enregistrée il y a {visitState.minutesAgo} min
                  </p>
                </div>
                <p className="text-xs" style={{ color: "#B45309" }}>Confirmer un 2ème passage ?</p>
                <div className="flex gap-2">
                  <button
                    onClick={() => setVisitState({ status: "idle" })}
                    className="flex-1 rounded-full py-2.5 text-sm font-medium"
                    style={{ background: "#FAFAFA", border: "1px solid #E5E5EA", color: "#8E8E93" }}
                  >
                    Annuler
                  </button>
                  <button
                    onClick={() => handleAddVisit(true)}
                    disabled={isPending}
                    className="flex-1 rounded-full py-2.5 text-sm font-bold disabled:opacity-60"
                    style={{ background: "#FDE68A", border: "1px solid #F59E0B", color: "#92610A" }}
                  >
                    {isPending ? "…" : "Confirmer"}
                  </button>
                </div>
              </div>
            )}

            {visitState.status === "error" && (
              <div
                className="flex items-center gap-3 rounded-2xl px-4 py-3.5"
                style={{ background: "#FFE5E5", border: "1px solid #FECACA" }}
              >
                <AlertCircle className="h-5 w-5 shrink-0" style={{ color: "#DC2626" }} />
                <p className="text-sm" style={{ color: "#DC2626" }}>{visitState.message}</p>
              </div>
            )}

            {/* Grille catégories */}
            {tagTree.length > 0 && (
              <div className="bento-card p-4">
                <div className="mb-3 flex items-center justify-between">
                  <p className="text-[10px] font-semibold uppercase tracking-wider" style={{ color: "#AEAEB2" }}>
                    Achats catégorisés
                  </p>
                  {selectedTags.length > 0 && (
                    <span
                      className="rounded-full px-2 py-0.5 text-[10px] font-bold"
                      style={{ background: "#EEF0FF", color: "#5865F2" }}
                    >
                      {selectedTags.length}
                    </span>
                  )}
                </div>

                {/* Niveau 1 — grille boutons carrés avec emoji */}
                <div className="grid grid-cols-3 gap-2">
                  {tagTree.map(({ parent, children }) => {
                    const active = isParentActive(parent);
                    const expanded = expandedParent === parent;
                    return (
                      <button
                        key={parent}
                        onClick={() => toggleParent(parent, children.length > 0)}
                        className="flex flex-col items-center justify-center gap-1 rounded-xl p-2.5 transition-all active:scale-95"
                        style={{
                          aspectRatio: "1",
                          background: active ? "#5865F2" : "#FAFAFA",
                          border: active ? "none" : "1px solid #E5E5EA",
                        }}
                      >
                        <span className="text-xl leading-none">{getTagEmoji(parent)}</span>
                        <span
                          className="w-full truncate px-0.5 text-center text-[10px] font-semibold leading-tight"
                          style={{ color: active ? "#FFFFFF" : "#1C1C1E" }}
                        >
                          {parent}
                        </span>
                        {children.length > 0 && (
                          <ChevronDown
                            className={cn("h-2.5 w-2.5 -mt-0.5 transition-transform", expanded && "rotate-180")}
                            style={{ color: active ? "rgba(255,255,255,0.6)" : "#AEAEB2" }}
                          />
                        )}
                      </button>
                    );
                  })}
                </div>

                {/* Niveau 2 — sous-catégories */}
                {expandedParent && (() => {
                  const parentNode = tagTree.find((n) => n.parent === expandedParent);
                  if (!parentNode?.children.length) return null;
                  return (
                    <div className="mt-3 pt-3" style={{ borderTop: "1px solid #F2F2F7" }}>
                      <p className="mb-2 text-[9px] font-medium" style={{ color: "#AEAEB2" }}>
                        {expandedParent} <span style={{ color: "#E5E5EA" }}>›</span>
                      </p>
                      <div className="flex flex-wrap gap-1.5">
                        {parentNode.children.map(({ name: child, grandchildren }) => {
                          const active = isChildActive(expandedParent, child);
                          return (
                            <button
                              key={child}
                              onClick={() => toggleChild(expandedParent, child, grandchildren.length > 0)}
                              className="rounded-full px-3 py-1.5 text-xs font-medium transition-all"
                              style={active
                                ? { background: "#EEF0FF", border: "1px solid #C7CCFF", color: "#5865F2" }
                                : { background: "#FAFAFA", border: "1px solid #E5E5EA", color: "#8E8E93" }}
                            >
                              {child}
                              {grandchildren.length > 0 && (
                                <ChevronDown
                                  className={cn("ml-1 inline h-2.5 w-2.5 transition-transform", expandedChild === child && "rotate-180")}
                                />
                              )}
                            </button>
                          );
                        })}
                      </div>
                    </div>
                  );
                })()}

                {/* Niveau 3 — petits-enfants */}
                {expandedParent && expandedChild && (() => {
                  const parentNode = tagTree.find((n) => n.parent === expandedParent);
                  const childNode = parentNode?.children.find((c) => c.name === expandedChild);
                  if (!childNode?.grandchildren.length) return null;
                  return (
                    <div className="mt-2 pt-2" style={{ borderTop: "1px solid #F2F2F7" }}>
                      <p className="mb-2 text-[9px] font-medium" style={{ color: "#AEAEB2" }}>
                        {expandedParent} <span style={{ color: "#E5E5EA" }}>›</span> {expandedChild} <span style={{ color: "#E5E5EA" }}>›</span>
                      </p>
                      <div className="flex flex-wrap gap-1.5">
                        {childNode.grandchildren.map((gc) => {
                          const active = isGrandchildActive(expandedParent, expandedChild, gc);
                          return (
                            <button
                              key={gc}
                              onClick={() => toggleGrandchild(expandedParent, expandedChild, gc)}
                              className="rounded-full px-2.5 py-1 text-[11px] font-medium transition-all"
                              style={active
                                ? { background: "#EEF0FF", border: "1px solid #C7CCFF", color: "#5865F2" }
                                : { background: "#FAFAFA", border: "1px solid #E5E5EA", color: "#8E8E93" }}
                            >
                              {gc}
                            </button>
                          );
                        })}
                      </div>
                    </div>
                  );
                })()}
              </div>
            )}

            {/* Panier estimé — pills ovales */}
            <div>
              <p className="mb-2 text-[10px] font-semibold uppercase tracking-wider" style={{ color: "#AEAEB2" }}>
                Panier estimé
              </p>
              <div className="flex gap-2">
                {SPEND_RANGES.map(({ value, label }) => (
                  <button
                    key={value}
                    onClick={() => setSpendRange(spendRange === value ? null : value)}
                    className="flex-1 rounded-full py-2.5 text-sm font-semibold transition-all active:scale-95 border-2"
                    style={spendRange === value
                      ? { background: "#1C1C1E", color: "#FFFFFF", borderColor: "#1C1C1E" }
                      : { background: "transparent", color: "#1C1C1E", borderColor: "#1C1C1E" }}
                  >
                    {label}
                  </button>
                ))}
              </div>
            </div>

            {/* Proposer une récompense */}
            <button
              onClick={() => setShowProposeModal(true)}
              className="flex w-full items-center justify-center gap-2 rounded-2xl py-3 text-sm font-medium transition-all hover:bg-[#F2F2F7]"
              style={{ background: "#FAFAFA", border: "1px solid #E5E5EA", color: "#8E8E93" }}
            >
              <Gift className="h-4 w-4" />
              Proposer une récompense à l&apos;admin
            </button>

          </div>
        )}
      </div>

      {/* ─── Barre CTA fixe en bas ────────────────────────────────────── */}
      <div
        className="relative z-10 pt-2"
        style={{ paddingBottom: "env(safe-area-inset-bottom, 0px)" }}
      >
        <div className="flex items-center gap-3">
          {/* Nouvelle cliente */}
          <button
            onClick={() => setShowNewCustomer(true)}
            className="flex h-14 w-14 shrink-0 items-center justify-center rounded-full transition-all active:scale-90"
            style={{ background: "#FFFFFF", border: "1px solid #E5E5EA" }}
            aria-label="Nouvelle cliente"
          >
            <Plus className="h-6 w-6" style={{ color: "#8E8E93" }} />
          </button>

          {/* +1 PASSAGE */}
          <button
            onClick={() => handleAddVisit()}
            disabled={!canRecord || isPending}
            className="flex h-14 flex-1 items-center justify-between rounded-full px-5 transition-all active:scale-[0.97]"
            style={canRecord && !isPending
              ? { background: "linear-gradient(90deg, #22C55E 0%, #16A34A 100%)", color: "#FFFFFF" }
              : { background: "#F2F2F7", color: "#AEAEB2", border: "1px solid #E5E5EA" }}
          >
            <span className="font-black text-sm">
              {isPending ? "Enregistrement…" : (
                <>
                  +1 PASSAGE
                  {selectedTags.length > 0 && (
                    <span className="ml-1 text-xs font-normal opacity-75">
                      (+ {selectedTags[0]}{selectedTags.length > 1 ? ` +${selectedTags.length - 1}` : ""})
                    </span>
                  )}
                </>
              )}
            </span>
            <div
              className="flex h-8 w-8 items-center justify-center rounded-full"
              style={{ background: canRecord && !isPending ? "rgba(255,255,255,0.25)" : "#E5E5EA" }}
            >
              {isPending
                ? <span
                    className="h-4 w-4 animate-spin rounded-full border-2 border-t-transparent"
                    style={{ borderColor: "rgba(255,255,255,0.3)", borderTopColor: "#FFFFFF" }}
                  />
                : <Plus className="h-4 w-4" style={{ color: canRecord ? "#FFFFFF" : "#AEAEB2" }} />
              }
            </div>
          </button>
        </div>
      </div>

      {/* ─── Modal proposer récompense ────────────────────────────────── */}
      {showProposeModal && selectedSummary && (
        <div
          className="fixed inset-0 z-50 flex items-end justify-center bg-black/40"
          onClick={() => !proposePending && setShowProposeModal(false)}
        >
          <div
            className="w-full max-w-lg space-y-4 rounded-t-3xl p-6 pb-10"
            style={{ background: "#FFFFFF", border: "1px solid #E5E5EA" }}
            onClick={(e) => e.stopPropagation()}
          >
            <div className="mx-auto h-1 w-10 rounded-full" style={{ background: "#E5E5EA" }} />
            <div className="flex items-center justify-between pt-1">
              <h2 className="text-base font-semibold" style={{ color: "#1C1C1E" }}>Proposer une récompense</h2>
              <button
                onClick={() => setShowProposeModal(false)}
                className="flex h-8 w-8 items-center justify-center rounded-full hover:bg-[#F2F2F7]"
                style={{ color: "#8E8E93" }}
              >
                <X className="h-4 w-4" />
              </button>
            </div>
            <p className="text-sm" style={{ color: "#8E8E93" }}>
              Pour <strong style={{ color: "#1C1C1E" }}>{formatCustomerName(selectedSummary.customer)}</strong>{" "}
              · {selectedSummary.customer.visit_count} visites
            </p>
            {proposeDone ? (
              <div
                className="flex items-center gap-3 rounded-xl px-4 py-4"
                style={{ background: "#E8FAF0", border: "1px solid #BBF7D0" }}
              >
                <Check className="h-5 w-5 shrink-0" style={{ color: "#34C759" }} />
                <p className="text-sm font-medium" style={{ color: "#15803D" }}>Demande envoyée à l&apos;admin !</p>
              </div>
            ) : (
              <>
                <textarea
                  value={proposeNote}
                  onChange={(e) => setProposeNote(e.target.value)}
                  placeholder="Pourquoi mérite-t-elle une récompense ? (optionnel)"
                  rows={3}
                  className="w-full resize-none rounded-xl px-4 py-3 text-sm outline-none placeholder:text-[#AEAEB2]"
                  style={{ background: "#FAFAFA", border: "1px solid #E5E5EA", color: "#1C1C1E" }}
                />
                <button
                  onClick={handlePropose}
                  disabled={proposePending}
                  className="w-full rounded-full py-4 text-base font-bold transition-all disabled:opacity-60"
                  style={{ background: "#EEF0FF", border: "1px solid #C7CCFF", color: "#5865F2" }}
                >
                  {proposePending ? "Envoi…" : "Envoyer la demande"}
                </button>
              </>
            )}
          </div>
        </div>
      )}

      {/* ─── QR Scanner ───────────────────────────────────────────────── */}
      {showQR && (
        <QRScanner
          onClose={() => setShowQR(false)}
          onScan={(customerId) => {
            selectCustomer(customerId);
            setQuery(customerId.slice(0, 8) + "…");
          }}
        />
      )}

      {/* ─── Modal nouvelle cliente ───────────────────────────────────── */}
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
