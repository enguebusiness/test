"use client";

import { useState, useTransition, useRef, useCallback, useEffect } from "react";
import { Search, Plus, X, Check, AlertCircle, Sparkles, ChevronRight, ChevronLeft, Gift, MailX, QrCode, Dices } from "lucide-react";
import { QRScanner } from "@/components/admin/QRScanner";
import { cn, formatCustomerName, customerInitial } from "@/lib/utils";
import { useSeller } from "@/hooks/useSeller";
import { getSupabaseBrowserClient } from "@/lib/supabase/client";
import { useRouter } from "next/navigation";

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

interface WheelPrize {
  id: string;
  prize_label: string | null;
  prize_description: string | null;
  spun_at: string;
}

interface CustomerSummary {
  customer: Customer;
  recentVisits: Visit[];
  activeVouchers: Voucher[];
  avgValueScore?: number | null;
  activeWheelPrize?: WheelPrize | null;
}

const VALUE_TIER_MAP = [
  { min: 3.5, label: "Diamant", color: "#005DB2", bg: "#E5F0FC", border: "#A8CBF0" },
  { min: 2.5, label: "Or",      color: "#92610A", bg: "#FFF9E6", border: "#FDE68A" },
  { min: 1.5, label: "Argent",  color: "#6E6E73", bg: "#F2F2F7", border: "#C7C7CC" },
  { min: 0,   label: "Bronze",  color: "#A0522D", bg: "#FEF3E8", border: "#F3C99A" },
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
  { value: "<50",     label: "< 50€"    },
  { value: "50-100",  label: "50–100€"  },
  { value: "100-200", label: "100–200€" },
  { value: "200+",    label: "200€ +"   },
] as const;

// ─── Tag tree ────────────────────────────────────────────────────────────────

interface TagChild { name: string; grandchildren: string[]; }
interface TagTreeNode { parent: string; children: TagChild[]; }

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

// ─── Modal Nouveau(elle) client(e) ───────────────────────────────────────────────────

const MONTHS_FR = ["Janvier","Février","Mars","Avril","Mai","Juin","Juillet","Août","Septembre","Octobre","Novembre","Décembre"];

function NewCustomerModal({ shopId, onClose, onCreated }: {
  shopId: string; onClose: () => void; onCreated: (id: string) => void;
}) {
  const [firstName, setFirstName] = useState("");
  const [lastName, setLastName]   = useState("");
  const [email, setEmail]         = useState("");
  const [birthDay, setBirthDay]   = useState("");
  const [birthMonth, setBirthMonth] = useState("");
  const [isPending, startTransition] = useTransition();
  const [error, setError] = useState<string | null>(null);

  const handleSubmit = () => {
    if (!email) { setError("L'email est requis"); return; }
    setError(null);
    const birthMonthDay = (birthDay && birthMonth)
      ? `${birthMonth.padStart(2, "0")}-${birthDay.padStart(2, "0")}`
      : undefined;
    startTransition(async () => {
      const res = await fetch("/api/customers/register", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ firstName, lastName, email, marketingAccepted: true, birthMonthDay }),
      });
      const data = await res.json();
      if (!res.ok) { setError(data.error ?? "Erreur"); return; }
      onCreated(data.customerId);
    });
  };

  const inputStyle = { background: "#F8F9FA", border: "1px solid #EBEBED", color: "#1C1C1E" };

  return (
    <div className="fixed inset-0 z-50 flex items-end justify-center bg-black/40" onClick={onClose}>
      <div
        className="w-full max-w-lg space-y-4 rounded-t-[32px] p-6 pb-10"
        style={{ background: "#FFFFFF", border: "1px solid #EBEBED" }}
        onClick={(e) => e.stopPropagation()}
      >
        <div className="mx-auto h-1 w-10 rounded-full" style={{ background: "#E5E5EA" }} />
        <div className="flex items-center justify-between pt-1">
          <h2 className="text-lg font-bold" style={{ color: "#1C1C1E" }}>Nouveau(elle) client(e)</h2>
          <button onClick={onClose} className="flex h-9 w-9 items-center justify-center rounded-full hover:bg-[#F2F2F7]" style={{ color: "#8E8E93" }}>
            <X className="h-4 w-4" />
          </button>
        </div>
        <div className="space-y-3">
          {[
            { value: firstName, setter: setFirstName, placeholder: "Prénom", type: "text", autoFocus: true },
            { value: lastName,  setter: setLastName,  placeholder: "Nom",    type: "text", autoFocus: false },
            { value: email,     setter: setEmail,     placeholder: "Email",  type: "email",autoFocus: false },
          ].map(({ value, setter, placeholder, type, autoFocus }) => (
            <input
              key={placeholder} type={type} value={value} autoFocus={autoFocus}
              onChange={(e) => setter(e.target.value)}
              onKeyDown={(e) => e.key === "Enter" && placeholder === "Email" && handleSubmit()}
              placeholder={placeholder}
              className="w-full rounded-2xl px-4 py-3.5 text-base outline-none placeholder:text-[#AEAEB2]"
              style={inputStyle}
            />
          ))}

          {/* Anniversaire — facultatif */}
          <div>
            <p className="mb-1.5 px-1 text-[11px]" style={{ color: "#AEAEB2" }}>
              Anniversaire <span className="italic">(facultatif — jour et mois uniquement)</span>
            </p>
            <div className="grid grid-cols-2 gap-2">
              <select
                value={birthDay}
                onChange={(e) => setBirthDay(e.target.value)}
                className="rounded-2xl px-4 py-3.5 text-base outline-none"
                style={birthDay ? inputStyle : { ...inputStyle, color: "#AEAEB2" }}
              >
                <option value="">Jour</option>
                {Array.from({ length: 31 }, (_, i) => i + 1).map((d) => (
                  <option key={d} value={String(d)}>{d}</option>
                ))}
              </select>
              <select
                value={birthMonth}
                onChange={(e) => setBirthMonth(e.target.value)}
                className="rounded-2xl px-4 py-3.5 text-base outline-none"
                style={birthMonth ? inputStyle : { ...inputStyle, color: "#AEAEB2" }}
              >
                <option value="">Mois</option>
                {MONTHS_FR.map((m, i) => (
                  <option key={m} value={String(i + 1)}>{m}</option>
                ))}
              </select>
            </div>
          </div>
        </div>
        {error && <p className="flex items-center gap-2 text-sm" style={{ color: "#DC2626" }}><AlertCircle className="h-4 w-4 shrink-0" />{error}</p>}
        <button
          onClick={handleSubmit} disabled={isPending}
          className="w-full rounded-full py-4 text-base font-bold transition-all disabled:opacity-60"
          style={{ background: "#5865F2", color: "#FFFFFF" }}
        >
          {isPending ? "Enregistrement…" : "Créer et sélectionner"}
        </button>
      </div>
    </div>
  );
}

// ─── Main ────────────────────────────────────────────────────────────────────

export function SellerSpeedBoard({ shopId, visitTags = [], rewardThreshold = 10 }: SellerSpeedBoardProps) {
  const [query, setQuery]                           = useState("");
  const [searchResults, setSearchResults]           = useState<Customer[]>([]);
  const [showDropdown, setShowDropdown]             = useState(false);
  const [loadingSearch, setLoadingSearch]           = useState(false);
  const [selectedSummary, setSelectedSummary]       = useState<CustomerSummary | null>(null);
  const [loadingCustomer, setLoadingCustomer]       = useState(false);
  const [selectedTags, setSelectedTags]             = useState<string[]>([]);
  const [spendRange, setSpendRange]                 = useState<string | null>(null);
  const [drillPath, setDrillPath]                   = useState<string[]>([]);
  const [visitState, setVisitState]                 = useState<VisitState>({ status: "idle" });
  const [redeemingVoucherId, setRedeemingVoucherId] = useState<string | null>(null);
  const [confirmRedeemId, setConfirmRedeemId]       = useState<string | null>(null);
  const [confirmRedeemPrize, setConfirmRedeemPrize] = useState(false);
  const [redeemingPrize, setRedeemingPrize]         = useState(false);
  const [showProposeModal, setShowProposeModal]     = useState(false);
  const [proposeNote, setProposeNote]               = useState("");
  const [proposePending, setProposePending]         = useState(false);
  const [proposeDone, setProposeDone]               = useState(false);
  const [isPending, startTransition]                = useTransition();
  const [showQR, setShowQR]                         = useState(false);
  const [showNewCustomer, setShowNewCustomer]       = useState(false);

  const sellerName = useSeller();
  const router = useRouter();

  // ── QR tablette persistant ────────────────────────────────────────────────
  const [tabletQRUrl, setTabletQRUrl]         = useState<string | null>(null);
  const [tabletQRStatus, setTabletQRStatus]   = useState<"loading" | "ready" | "claimed">("loading");
  const tabletQRPollRef                        = useRef<ReturnType<typeof setInterval> | null>(null);
  const tabletQRRenewRef                       = useRef<ReturnType<typeof setTimeout> | null>(null);
  const tabletQRClaimedRef                     = useRef(false);
  const tabletQRMountedRef                     = useRef(true);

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
    setShowDropdown(false); setLoadingCustomer(true); setSelectedSummary(null);
    setSelectedTags([]); setSpendRange(null); setDrillPath([]);
    setVisitState({ status: "idle" });
    const res  = await fetch(`/api/customers/${customerId}/summary`);
    const data = await res.json();
    if (res.ok) setSelectedSummary(data);
    setLoadingCustomer(false);
  }, []);

  const handleSelectFromSearch = (c: Customer) => { setQuery(formatCustomerName(c)); selectCustomer(c.id); };

  // ── Initialiser le QR tablette au montage, renouvellement auto ────────────
  useEffect(() => {
    tabletQRMountedRef.current = true;

    const init = async () => {
      if (!tabletQRMountedRef.current) return;
      setTabletQRStatus("loading");
      setTabletQRUrl(null);
      tabletQRClaimedRef.current = false;
      if (tabletQRPollRef.current) clearInterval(tabletQRPollRef.current);
      if (tabletQRRenewRef.current) clearTimeout(tabletQRRenewRef.current);

      try {
        const res = await fetch("/api/scan-session", { method: "POST" });
        if (!res.ok || !tabletQRMountedRef.current) return;
        const { sessionToken, qrDataUrl } = await res.json() as { sessionToken: string; qrDataUrl: string };
        if (!tabletQRMountedRef.current) return;
        setTabletQRUrl(qrDataUrl);
        setTabletQRStatus("ready");

        // Polling toutes les 2s
        tabletQRPollRef.current = setInterval(async () => {
          if (tabletQRClaimedRef.current || !tabletQRMountedRef.current) return;
          const pr = await fetch(`/api/scan-session/${sessionToken}`);
          if (!pr.ok) return;
          const data = await pr.json() as { status: string; customerId?: string };
          if (data.status === "claimed" && !tabletQRClaimedRef.current) {
            tabletQRClaimedRef.current = true;
            clearInterval(tabletQRPollRef.current!);
            setTabletQRStatus("claimed");
            if (data.customerId) selectCustomer(data.customerId);
            // Renouveler le QR 3s après le scan
            setTimeout(() => { if (tabletQRMountedRef.current) init(); }, 3000);
          } else if (data.status === "expired") {
            clearInterval(tabletQRPollRef.current!);
            if (tabletQRMountedRef.current) init();
          }
        }, 2000);

        // Renouvellement automatique toutes les 9 min
        tabletQRRenewRef.current = setTimeout(() => {
          if (tabletQRMountedRef.current) init();
        }, 9 * 60 * 1000);
      } catch {
        // silently fail
      }
    };

    init();

    return () => {
      tabletQRMountedRef.current = false;
      if (tabletQRPollRef.current) clearInterval(tabletQRPollRef.current);
      if (tabletQRRenewRef.current) clearTimeout(tabletQRRenewRef.current);
    };
  }, [selectCustomer]);

  const tagTree = parseTagTree(visitTags);

  const isParentActive = (p: string) => selectedTags.some((t) => t === p || t.startsWith(`${p} > `));
  const isChildActive  = (p: string, c: string) => {
    const pfx = `${p} > ${c}`;
    return selectedTags.some((t) => t === pfx || t.startsWith(`${pfx} > `));
  };
  const isGrandchildActive = (p: string, c: string, g: string) => selectedTags.includes(`${p} > ${c} > ${g}`);

  const toggleParent = (parent: string) => {
    if (isParentActive(parent)) {
      setSelectedTags((prev) => prev.filter((t) => t !== parent && !t.startsWith(`${parent} > `)));
    } else {
      setSelectedTags((prev) => [...prev, parent]);
    }
  };

  const toggleChild = (parent: string, child: string) => {
    const full = `${parent} > ${child}`;
    setSelectedTags((prev) => prev.includes(full) ? prev.filter((t) => t !== full) : [...prev, full]);
  };

  const toggleGrandchild = (p: string, c: string, g: string) => {
    const full = `${p} > ${c} > ${g}`;
    setSelectedTags((prev) => prev.includes(full) ? prev.filter((t) => t !== full) : [...prev, full]);
  };

  const drillInto = (name: string) => setDrillPath((prev) => [...prev, name]);
  const drillBack  = ()            => setDrillPath((prev) => prev.slice(0, -1));

  const handleAddVisit = (force = false) => {
    if (!selectedSummary) return;
    startTransition(async () => {
      const addedBy       = sessionStorage.getItem("seller_name")     ?? undefined;
      const storeLocation = sessionStorage.getItem("seller_location") ?? undefined;
      const res = await fetch("/api/visits", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ customerId: selectedSummary.customer.id, shopId, tags: selectedTags, addedBy, storeLocation, spendRange: spendRange ?? undefined, force }),
      });
      const data = await res.json();
      if (!res.ok) { setVisitState({ status: "error", message: data.error ?? "Erreur" }); return; }
      if (data.requiresConfirmation) { setVisitState({ status: "requiresConfirmation", minutesAgo: data.minutesAgo ?? 0 }); return; }
      if (navigator.vibrate) navigator.vibrate(200);
      const newCount = data.visitCount as number;
      setVisitState({ status: "success", visitCount: newCount, isReward: newCount % rewardThreshold === 0 });
      setSelectedTags([]); setSpendRange(null); setDrillPath([]);
      setSelectedSummary((prev) => prev ? { ...prev, customer: { ...prev.customer, visit_count: newCount } } : prev);
    });
  };

  const handlePropose = async () => {
    if (!selectedSummary) return;
    setProposePending(true);
    await fetch("/api/custom-promos/request", {
      method: "POST", headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ customerId: selectedSummary.customer.id, note: proposeNote }),
    });
    setProposePending(false); setProposeDone(true);
    setTimeout(() => { setShowProposeModal(false); setProposeDone(false); setProposeNote(""); }, 2000);
  };

  const handleRedeem = async (voucherId: string) => {
    setRedeemingVoucherId(voucherId);
    const res = await fetch("/api/vouchers/redeem", {
      method: "POST", headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ voucherId }),
    });
    setRedeemingVoucherId(null);
    if (res.ok) setSelectedSummary((prev) => prev ? { ...prev, activeVouchers: prev.activeVouchers.filter((v) => v.id !== voucherId) } : prev);
  };

  const handleRedeemPrize = async (spinId: string) => {
    setRedeemingPrize(true);
    const res = await fetch(`/api/wheel/spins/${spinId}/redeem`, { method: "POST" });
    setRedeemingPrize(false);
    setConfirmRedeemPrize(false);
    if (res.ok) setSelectedSummary((prev) => prev ? { ...prev, activeWheelPrize: null } : prev);
  };

  // Fermer le profil 2.5s après une visite réussie (non-récompense)
  useEffect(() => {
    if (visitState.status === "success" && !visitState.isReward) {
      const t = setTimeout(() => {
        setSelectedSummary(null);
        setQuery("");
        setVisitState({ status: "idle" });
      }, 2500);
      return () => clearTimeout(t);
    }
  }, [visitState]);

  const customer     = selectedSummary?.customer;
  const currentCount = customer?.visit_count ?? 0;
  const progress     = currentCount % rewardThreshold;
  const isReward     = currentCount > 0 && currentCount % rewardThreshold === 0;
  const canRecord    = !!selectedSummary && visitState.status !== "success" && visitState.status !== "requiresConfirmation";
  const hasVoucher   = (selectedSummary?.activeVouchers.length ?? 0) > 0;
  const hasGifts     = hasVoucher || !!selectedSummary?.activeWheelPrize;

  // ── Overlay récompense ────────────────────────────────────────────────────
  if (visitState.status === "success" && visitState.isReward) {
    return (
      <div className="fixed inset-0 z-50 flex flex-col items-center justify-center px-6 text-center" style={{ background: "#FFF9E6" }}>
        <div className="mb-6 flex h-24 w-24 items-center justify-center rounded-full" style={{ background: "#FDE68A" }}>
          <Sparkles className="h-12 w-12" style={{ color: "#92610A" }} />
        </div>
        <h1 className="mb-2 text-3xl font-black" style={{ color: "#92610A" }}>Récompense<br />débloquée !</h1>
        <p className="mb-12" style={{ color: "#B45309" }}>{visitState.visitCount} visites — le bon a été envoyé.</p>
        <button
          onClick={() => { setVisitState({ status: "idle" }); selectCustomer(selectedSummary!.customer.id); }}
          className="mb-4 w-full max-w-xs rounded-full py-5 text-lg font-black text-white"
          style={{ background: "linear-gradient(90deg, #22C55E, #16A34A)" }}
        >
          APPLIQUER LA REMISE
        </button>
        <button onClick={() => setVisitState({ status: "idle" })} className="text-sm underline underline-offset-4" style={{ color: "#B45309" }}>
          Continuer sans appliquer
        </button>
      </div>
    );
  }

  return (
    <div className="flex h-full flex-col gap-3 min-[900px]:flex-row min-[900px]:gap-5 min-[900px]:p-5" style={{ background: "inherit" }}>

      {/* ══════════════════════ LEFT PANEL ══════════════════════════════════ */}
      <div className="flex flex-col gap-3 min-[900px]:flex-1 min-[900px]:overflow-y-auto">

        {/* ── Recherche + SCANNER ─────────────────────────────────────── */}
        <div className="relative shrink-0 flex items-center gap-2">
          <div className="relative flex-1">
            <Search className="absolute left-4 top-1/2 -translate-y-1/2 h-4 w-4 pointer-events-none" style={{ color: "#AEAEB2" }} />
            <input
              type="search" value={query}
              onChange={(e) => handleQueryChange(e.target.value)}
              onFocus={() => query.length >= 2 && setShowDropdown(true)}
              onBlur={() => setTimeout(() => setShowDropdown(false), 150)}
              placeholder="Chercher une cliente…"
              autoComplete="off"
              className="w-full rounded-full py-3 pl-10 pr-4 text-sm outline-none placeholder:text-[#AEAEB2]"
              style={{ background: "#FFFFFF", border: "1px solid #EBEBED", color: "#1C1C1E" }}
            />
            {loadingSearch && (
              <span className="absolute right-4 top-1/2 -translate-y-1/2 h-4 w-4 animate-spin rounded-full border-2 border-t-transparent" style={{ borderColor: "#EBEBED", borderTopColor: "#5865F2" }} />
            )}
          </div>

          {/* Scanner la carte client */}
          <button
            onClick={() => setShowQR(true)}
            className="flex items-center gap-2 rounded-full px-4 py-3 text-sm font-bold text-white transition-all active:scale-95"
            style={{ background: "#1C1C1E" }}
          >
            <QrCode className="h-4 w-4" />
            <span className="hidden min-[900px]:inline">Scanner sa carte</span>
            <span className="min-[900px]:hidden">SCANNER</span>
          </button>

          {/* Dropdown */}
          {showDropdown && searchResults.length > 0 && (
            <div className="absolute top-full left-0 z-40 mt-2 w-full overflow-hidden rounded-[24px]"
              style={{ background: "#FFFFFF", border: "1px solid #EBEBED", boxShadow: "0 8px 32px rgba(0,0,0,0.08)" }}>
              {searchResults.map((c, idx) => (
                <button key={c.id} onMouseDown={() => handleSelectFromSearch(c)}
                  className="flex w-full items-center gap-3 px-4 py-3.5 text-left transition-colors hover:bg-[#F8F9FA]"
                  style={idx > 0 ? { borderTop: "1px solid #F2F2F7" } : undefined}>
                  <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full text-sm font-bold" style={{ background: "#EEF0FF", color: "#5865F2" }}>
                    {customerInitial(c)}
                  </div>
                  <div className="min-w-0 flex-1">
                    <p className="truncate text-sm font-semibold" style={{ color: "#1C1C1E" }}>{formatCustomerName(c)}</p>
                    <p className="truncate text-xs" style={{ color: "#8E8E93" }}>{c.email}</p>
                  </div>
                  <span className="rounded-full px-2 py-0.5 text-[10px] font-bold" style={{ background: "#EEF0FF", color: "#5865F2" }}>{c.visit_count}v</span>
                </button>
              ))}
            </div>
          )}
          {showDropdown && searchResults.length === 0 && query.length >= 2 && !loadingSearch && (
            <div className="absolute top-full left-0 z-40 mt-2 w-full rounded-2xl px-4 py-3 text-sm" style={{ background: "#FFFFFF", border: "1px solid #EBEBED", color: "#8E8E93" }}>
              Aucun résultat — créer un(e) nouveau(elle) client(e) ?
            </div>
          )}
        </div>

        {/* ── Zone centrale ──────────────────────────────────────────── */}
        <div className="flex-1 overflow-y-auto space-y-3 min-[900px]:overflow-hidden min-[900px]:flex min-[900px]:flex-col min-[900px]:space-y-0 min-[900px]:gap-3 min-[900px]:min-h-0">

        {/* Chargement */}
        {loadingCustomer && (
          <div className="flex h-40 items-center justify-center">
            <span className="h-8 w-8 animate-spin rounded-full border-2 border-t-transparent" style={{ borderColor: "#EBEBED", borderTopColor: "#5865F2" }} />
          </div>
        )}

        {/* État vide */}
        {!selectedSummary && !loadingCustomer && (
          <div className="flex min-h-[240px] flex-1 flex-col items-center justify-center gap-5 text-center">
            <div className="flex h-24 w-24 items-center justify-center rounded-[32px] min-[900px]:h-28 min-[900px]:w-28" style={{ background: "#FFFFFF", border: "1px solid #EBEBED" }}>
              <Search className="h-10 w-10 min-[900px]:h-12 min-[900px]:w-12" style={{ color: "#5865F2" }} />
            </div>
            <div className="space-y-2">
              <p className="text-base font-semibold min-[900px]:text-xl" style={{ color: "#1C1C1E" }}>En attente d'une cliente</p>
              <p className="text-sm min-[900px]:text-base" style={{ color: "#AEAEB2" }}>Recherchez, scannez sa carte ou son QR</p>
            </div>
          </div>
        )}

        {/* Bento grid client(e) */}
        {selectedSummary && !loadingCustomer && (
          <div className="min-[900px]:flex min-[900px]:flex-col min-[900px]:flex-1 min-[900px]:min-h-0 min-[900px]:gap-3">
            {/* Ligne 1 : Fiche client + Bon (dark) ou Jauge points */}
            <div className="grid grid-cols-2 gap-3 min-[900px]:shrink-0">

              {/* Carte client(e) */}
              <div className="seller-card flex flex-col p-4">
                <div className="mb-3 flex items-start justify-between">
                  <p className="text-[9px] font-bold uppercase tracking-wider" style={{ color: "#AEAEB2" }}>ID CLIENT</p>
                  <button
                    onClick={() => { setSelectedSummary(null); setQuery(""); setVisitState({ status: "idle" }); }}
                    className="flex h-5 w-5 -mr-1 -mt-1 items-center justify-center rounded-full transition-colors hover:bg-[#F2F2F7]"
                    style={{ color: "#AEAEB2" }}
                  >
                    <X className="h-3.5 w-3.5" />
                  </button>
                </div>
                <div className="flex flex-1 flex-col items-center justify-center gap-2 text-center">
                  {/* Avatar massif */}
                  <div className="flex h-16 w-16 items-center justify-center rounded-full text-3xl font-black text-white" style={{ background: "#5865F2" }}>
                    {customerInitial(customer!)}
                  </div>
                  <div className="leading-tight">
                    {customer!.last_name && (
                      <p className="text-lg font-black uppercase leading-none" style={{ color: "#1C1C1E" }}>
                        {customer!.last_name}
                      </p>
                    )}
                    <p className="text-sm font-semibold" style={{ color: "#48484A" }}>
                      {customer!.first_name ?? customer!.email.split("@")[0]}
                    </p>
                  </div>
                  {selectedSummary.avgValueScore != null && (() => {
                    const tier = getValueTier(selectedSummary.avgValueScore!);
                    return (
                      <span className="inline-flex items-center gap-1 rounded-full px-2.5 py-0.5 text-[10px] font-bold"
                        style={{ background: tier.bg, color: tier.color, border: `1px solid ${tier.border}` }}>
                        ◈ {tier.label}
                      </span>
                    );
                  })()}
                  {customer!.unsubscribed_at && (
                    <span className="inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-[9px] font-medium" style={{ background: "#FFE5E5", color: "#DC2626", border: "1px solid #FECACA" }}>
                      <MailX className="h-2.5 w-2.5" /> Désinscrit(e)
                    </span>
                  )}
                </div>
              </div>

              {/* Cadeaux actifs (dark) — ou jauge points */}
              {hasGifts ? (() => {
                const prize = selectedSummary.activeWheelPrize ?? null;
                const prizeExpiry = prize
                  ? new Date(new Date(prize.spun_at).getTime() + 7 * 86_400_000).toLocaleDateString("fr-FR", { day: "numeric", month: "short" })
                  : null;
                return (
                  <div className="flex flex-col rounded-[32px] p-4 gap-3" style={{ background: "#0F172A" }}>
                    {/* Bons de réduction fidélité — tous affichés */}
                    {selectedSummary.activeVouchers.map((voucher, i) => {
                      const voucherLabel = voucher.discount_pct > 0
                        ? `-${voucher.discount_pct}% de réduction`
                        : voucher.reward_label ?? "Cadeau offert";
                      const isConfirmingVoucher = confirmRedeemId === voucher.id;
                      const isRedeemingVoucher  = redeemingVoucherId === voucher.id;
                      return (
                        <div key={voucher.id}>
                          {i > 0 && <div style={{ height: "1px", background: "rgba(255,255,255,0.08)", marginBottom: "12px" }} />}
                          <Gift className="mb-2 h-5 w-5" style={{ color: "#FF6B00" }} />
                          <p className="text-sm font-black leading-snug text-white mb-2">{voucherLabel} !</p>
                          {isConfirmingVoucher ? (
                            <div className="space-y-2">
                              <p className="text-[10px]" style={{ color: "rgba(255,255,255,0.4)" }}>Confirmer ?</p>
                              <div className="flex gap-1.5">
                                <button onClick={() => setConfirmRedeemId(null)} className="flex-1 rounded-full py-2 text-[11px] font-semibold" style={{ border: "1px solid rgba(255,255,255,0.15)", color: "rgba(255,255,255,0.5)" }}>Non</button>
                                <button onClick={async () => { setConfirmRedeemId(null); await handleRedeem(voucher.id); }} disabled={!!isRedeemingVoucher} className="flex-1 rounded-full py-2 text-[11px] font-black text-[#0F172A] disabled:opacity-50" style={{ background: "#FF6B00" }}>
                                  {isRedeemingVoucher ? "…" : "Oui"}
                                </button>
                              </div>
                            </div>
                          ) : (
                            <button onClick={() => setConfirmRedeemId(voucher.id)} className="w-full rounded-full py-2 text-xs font-black uppercase tracking-wider" style={{ background: "#FF6B00", color: "#FFFFFF" }}>
                              MARQUER DONNÉ
                            </button>
                          )}
                        </div>
                      );
                    })}
                    {/* Séparateur bons / roue */}
                    {selectedSummary.activeVouchers.length > 0 && prize && (
                      <div style={{ height: "1px", background: "rgba(255,255,255,0.08)" }} />
                    )}
                    {/* Lot roue de la fortune */}
                    {prize && (
                      <div>
                        <div className="flex items-center justify-between mb-1">
                          <div className="flex items-center gap-1.5">
                            <Dices className="h-3.5 w-3.5 shrink-0" style={{ color: "#C084FC" }} />
                            <span className="text-[9px] font-bold uppercase tracking-wider" style={{ color: "#C084FC" }}>Roue Fortune</span>
                          </div>
                          <span className="text-[9px]" style={{ color: "rgba(192,132,252,0.5)" }}>exp. {prizeExpiry}</span>
                        </div>
                        <p className="text-sm font-black leading-snug text-white mb-2">{prize.prize_label ?? "Lot gagné"}</p>
                        {confirmRedeemPrize ? (
                          <div className="space-y-2">
                            <p className="text-[10px]" style={{ color: "rgba(255,255,255,0.4)" }}>Confirmer ?</p>
                            <div className="flex gap-1.5">
                              <button onClick={() => setConfirmRedeemPrize(false)} className="flex-1 rounded-full py-2 text-[11px] font-semibold" style={{ border: "1px solid rgba(255,255,255,0.15)", color: "rgba(255,255,255,0.5)" }}>Non</button>
                              <button onClick={() => handleRedeemPrize(prize.id)} disabled={redeemingPrize} className="flex-1 rounded-full py-2 text-[11px] font-black disabled:opacity-50" style={{ background: "#9333EA", color: "#FFFFFF" }}>
                                {redeemingPrize ? "…" : "Oui"}
                              </button>
                            </div>
                          </div>
                        ) : (
                          <button onClick={() => setConfirmRedeemPrize(true)} className="w-full rounded-full py-2 text-xs font-black uppercase tracking-wider" style={{ background: "#9333EA", color: "#FFFFFF" }}>
                            MARQUER UTILISÉ
                          </button>
                        )}
                      </div>
                    )}
                  </div>
                );
              })() : (
                /* Jauge points */
                isReward ? (
                  <div className="seller-card flex flex-col items-center justify-center gap-2 p-4 text-center" style={{ background: "#FFF9E6", borderColor: "#FDE68A" }}>
                    <Sparkles className="h-8 w-8" style={{ color: "#FF9500" }} />
                    <p className="text-base font-black leading-tight" style={{ color: "#92610A" }}>Remise<br />disponible !</p>
                  </div>
                ) : (
                  <div className="seller-card flex flex-col p-4">
                    <p className="mb-1 text-[9px] font-bold uppercase tracking-wider" style={{ color: "#AEAEB2" }}>POINTS</p>
                    <div className="flex flex-1 flex-col justify-center">
                      <div className="flex items-baseline gap-0.5 mb-0.5">
                        <span className="text-5xl font-black tabular-nums leading-none" style={{ color: "#1C1C1E" }}>{progress}</span>
                        <span className="text-xl font-black" style={{ color: "#AEAEB2" }}>/{rewardThreshold}</span>
                      </div>
                      <p className="mb-4 text-xs" style={{ color: "#8E8E93" }}>points</p>
                      {(() => {
                        const blocks = Math.min(rewardThreshold, 10);
                        const filled = rewardThreshold <= 10 ? progress : Math.round((progress / rewardThreshold) * blocks);
                        return (
                          <div className="flex gap-1">
                            {Array.from({ length: blocks }).map((_, i) => (
                              <div key={i} className="h-2.5 flex-1 rounded-full transition-colors" style={{ background: i < filled ? "#5865F2" : "#EBEBED" }} />
                            ))}
                          </div>
                        );
                      })()}
                    </div>
                  </div>
                )
              )}
            </div>

            {/* Ligne 2 : Points (si cadeau affiché) + Catégories — ou Catégories seules */}
            {(hasGifts || tagTree.length > 0) && (
              <div className={cn(hasGifts && tagTree.length > 0 ? "grid grid-cols-2 gap-3" : "", "min-[900px]:flex-1 min-[900px]:min-h-0")}>
                {/* Points si cadeau présent */}
                {hasGifts && (
                  isReward ? (
                    <div className="seller-card flex flex-col items-center justify-center gap-2 p-4 text-center" style={{ background: "#FFF9E6", borderColor: "#FDE68A" }}>
                      <Sparkles className="h-7 w-7" style={{ color: "#FF9500" }} />
                      <p className="text-sm font-black" style={{ color: "#92610A" }}>Remise !</p>
                    </div>
                  ) : (
                    <div className="seller-card flex flex-col p-4">
                      <p className="mb-1 text-[9px] font-bold uppercase tracking-wider" style={{ color: "#AEAEB2" }}>POINTS</p>
                      <div className="flex flex-1 flex-col justify-center">
                        <div className="flex items-baseline gap-0.5 mb-0.5">
                          <span className="text-4xl font-black tabular-nums leading-none" style={{ color: "#1C1C1E" }}>{progress}</span>
                          <span className="text-lg font-black" style={{ color: "#AEAEB2" }}>/{rewardThreshold}</span>
                        </div>
                        <p className="mb-3 text-xs" style={{ color: "#8E8E93" }}>points</p>
                        {(() => {
                          const blocks = Math.min(rewardThreshold, 10);
                          const filled = rewardThreshold <= 10 ? progress : Math.round((progress / rewardThreshold) * blocks);
                          return (
                            <div className="flex gap-0.5">
                              {Array.from({ length: blocks }).map((_, i) => (
                                <div key={i} className="h-2 flex-1 rounded-full transition-colors" style={{ background: i < filled ? "#5865F2" : "#EBEBED" }} />
                              ))}
                            </div>
                          );
                        })()}
                      </div>
                    </div>
                  )
                )}

                {/* Catégories — drill-down */}
                {tagTree.length > 0 && (
                  <div className="seller-card overflow-hidden min-[900px]:overflow-y-auto min-[900px]:flex min-[900px]:flex-col">
                    {/* En-tête de carte */}
                    <div className="flex items-center px-4 py-3" style={{ borderBottom: "1px solid #F2F2F7" }}>
                      {drillPath.length > 0 ? (
                        <button onClick={drillBack} className="flex items-center gap-1 -ml-1" style={{ color: "#5865F2" }}>
                          <ChevronLeft className="h-4 w-4" />
                          <span className="text-sm font-bold">{drillPath[drillPath.length - 1]}</span>
                        </button>
                      ) : (
                        <p className="text-[9px] font-bold uppercase tracking-wider" style={{ color: "#AEAEB2" }}>CATÉGORIES</p>
                      )}
                      {selectedTags.length > 0 && (
                        <span className="ml-auto rounded-full px-2 py-0.5 text-[10px] font-bold" style={{ background: "#EEF0FF", color: "#5865F2" }}>{selectedTags.length}</span>
                      )}
                    </div>

                    {/* Niveau 0 — liste uniforme */}
                    {drillPath.length === 0 && tagTree.map(({ parent, children }, i) => {
                      const active = isParentActive(parent);
                      return (
                        <button
                          key={parent}
                          onClick={() => children.length > 0 ? drillInto(parent) : toggleParent(parent)}
                          className="flex w-full items-center gap-3 px-4 transition-colors hover:bg-[#F8F9FA] active:bg-[#F2F2F7]"
                          style={{ minHeight: "48px", borderTop: i > 0 ? "1px solid #F2F2F7" : "none" }}
                        >
                          {active && <span className="h-1.5 w-1.5 shrink-0 rounded-full" style={{ background: "#5865F2" }} />}
                          <span className="flex-1 text-left text-sm font-medium truncate" style={{ color: active ? "#5865F2" : "#1C1C1E" }}>{parent}</span>
                          {children.length > 0
                            ? <ChevronRight className="h-4 w-4 shrink-0" style={{ color: "#AEAEB2" }} />
                            : active
                            ? <Check className="h-4 w-4 shrink-0" style={{ color: "#5865F2" }} />
                            : null}
                        </button>
                      );
                    })}

                    {/* Niveau 1 — liste enfants */}
                    {drillPath.length === 1 && (() => {
                      const pn = tagTree.find((n) => n.parent === drillPath[0]);
                      return (pn?.children ?? []).map(({ name: child, grandchildren }, i) => {
                        const active = isChildActive(drillPath[0], child);
                        const hasGc  = grandchildren.length > 0;
                        return (
                          <button
                            key={child}
                            onClick={() => hasGc ? drillInto(child) : toggleChild(drillPath[0], child)}
                            className="flex w-full items-center gap-3 px-4 transition-colors hover:bg-[#F8F9FA]"
                            style={{ minHeight: "48px", borderTop: i > 0 ? "1px solid #F2F2F7" : "none" }}
                          >
                            <span className="flex-1 text-left text-sm font-medium" style={{ color: active ? "#5865F2" : "#1C1C1E" }}>{child}</span>
                            {hasGc
                              ? <ChevronRight className="h-4 w-4 shrink-0" style={{ color: "#AEAEB2" }} />
                              : active
                              ? <Check className="h-4 w-4 shrink-0" style={{ color: "#5865F2" }} />
                              : null}
                          </button>
                        );
                      });
                    })()}

                    {/* Niveau 2 — liste petits-enfants */}
                    {drillPath.length === 2 && (() => {
                      const pn  = tagTree.find((n) => n.parent === drillPath[0]);
                      const cn2 = pn?.children.find((c) => c.name === drillPath[1]);
                      return (cn2?.grandchildren ?? []).map((gc, i) => {
                        const active = isGrandchildActive(drillPath[0], drillPath[1], gc);
                        return (
                          <button
                            key={gc}
                            onClick={() => toggleGrandchild(drillPath[0], drillPath[1], gc)}
                            className="flex w-full items-center gap-3 px-4 transition-colors hover:bg-[#F8F9FA]"
                            style={{ minHeight: "48px", borderTop: i > 0 ? "1px solid #F2F2F7" : "none" }}
                          >
                            <span className="flex-1 text-left text-sm font-medium" style={{ color: active ? "#5865F2" : "#1C1C1E" }}>{gc}</span>
                            {active && <Check className="h-4 w-4 shrink-0" style={{ color: "#5865F2" }} />}
                          </button>
                        );
                      });
                    })()}
                  </div>
                )}
              </div>
            )}

            {/* Ligne 3 : Panier — pills ovales */}
            <div className="min-[900px]:shrink-0">
              <p className="mb-2 text-[9px] font-bold uppercase tracking-wider" style={{ color: "#AEAEB2" }}>PANIER ESTIMÉ</p>
              <div className="flex gap-2">
                {SPEND_RANGES.map(({ value, label }) => (
                  <button
                    key={value}
                    onClick={() => setSpendRange(spendRange === value ? null : value)}
                    className="flex-1 rounded-full py-2.5 text-sm font-bold transition-all active:scale-95 border-2"
                    style={spendRange === value
                      ? { background: "#1C1C1E", color: "#FFFFFF", borderColor: "#1C1C1E" }
                      : { background: "transparent", color: "#1C1C1E", borderColor: "#1C1C1E" }}
                  >
                    {label}
                  </button>
                ))}
              </div>
            </div>

            {/* Messages de statut + proposer — shrink-0 sur tablette */}
            <div className="min-[900px]:shrink-0 space-y-3">
            {visitState.status === "success" && !visitState.isReward && (
              <div className="flex items-center gap-3 rounded-2xl px-4 py-3.5" style={{ background: "#E8FAF0", border: "1px solid #BBF7D0" }}>
                <Check className="h-5 w-5 shrink-0" style={{ color: "#34C759" }} />
                <div>
                  <p className="text-sm font-bold" style={{ color: "#15803D" }}>Passage enregistré</p>
                  <p className="text-xs" style={{ color: "#34C759" }}>{visitState.visitCount} visites au total</p>
                </div>
              </div>
            )}

            {visitState.status === "requiresConfirmation" && (
              <div className="rounded-2xl px-4 py-4 space-y-3" style={{ background: "#FFF9E6", border: "1px solid #FDE68A" }}>
                <div className="flex items-center gap-2">
                  <AlertCircle className="h-5 w-5 shrink-0" style={{ color: "#FF9500" }} />
                  <p className="text-sm font-semibold" style={{ color: "#92610A" }}>Déjà enregistrée il y a {visitState.minutesAgo} min</p>
                </div>
                <div className="flex gap-2">
                  <button onClick={() => setVisitState({ status: "idle" })} className="flex-1 rounded-full py-2.5 text-sm font-medium" style={{ background: "#FAFAFA", border: "1px solid #E5E5EA", color: "#8E8E93" }}>Annuler</button>
                  <button onClick={() => handleAddVisit(true)} disabled={isPending} className="flex-1 rounded-full py-2.5 text-sm font-bold disabled:opacity-60" style={{ background: "#FDE68A", border: "1px solid #F59E0B", color: "#92610A" }}>
                    {isPending ? "…" : "Confirmer"}
                  </button>
                </div>
              </div>
            )}

            {visitState.status === "error" && (
              <div className="flex items-center gap-3 rounded-2xl px-4 py-3.5" style={{ background: "#FFE5E5", border: "1px solid #FECACA" }}>
                <AlertCircle className="h-5 w-5 shrink-0" style={{ color: "#DC2626" }} />
                <p className="text-sm" style={{ color: "#DC2626" }}>{visitState.message}</p>
              </div>
            )}

            {/* Proposer une récompense */}
            <button onClick={() => setShowProposeModal(true)} className="flex w-full items-center justify-center gap-2 rounded-2xl py-3 text-sm font-medium transition-all hover:bg-[#F2F2F7]" style={{ background: "#FFFFFF", border: "1px solid #EBEBED", color: "#8E8E93" }}>
              <Gift className="h-4 w-4" /> Proposer une récompense au gérant du magasin
            </button>
            </div>{/* fin statut+proposer */}
          </div>{/* fin customer flex */}
        )}

        </div>{/* fin zone scrollable */}

        {/* ── Boutons action ───────────────────────────────────────────── */}
        <div className="shrink-0 pt-1" style={{ paddingBottom: "env(safe-area-inset-bottom, 0px)" }}>
          <div className="flex items-center gap-3">
            {/* Nouvelle cliente */}
            <button
              onClick={() => setShowNewCustomer(true)}
              className="flex h-16 shrink-0 items-center justify-center gap-2 rounded-[20px] px-4 min-[900px]:px-5 transition-all active:scale-90"
              style={{ background: "#FFFFFF", border: "1px solid #EBEBED" }}
              aria-label="Nouvelle cliente"
            >
              <Plus className="h-5 w-5" style={{ color: "#8E8E93" }} />
              <span className="hidden min-[900px]:inline text-sm font-semibold" style={{ color: "#8E8E93" }}>Nouvelle cliente</span>
            </button>

            {/* Valider la visite */}
            <button
              onClick={() => handleAddVisit()}
              disabled={!canRecord || isPending}
              className="flex h-16 flex-1 items-center justify-between rounded-[20px] px-5 transition-all active:scale-[0.97]"
              style={canRecord && !isPending
                ? { background: "linear-gradient(90deg, #22C55E 0%, #16A34A 100%)", color: "#FFFFFF" }
                : { background: "#F2F2F7", color: "#AEAEB2", border: "1px solid #EBEBED" }}
            >
              <span className="font-black text-base">
                {isPending ? "Enregistrement…" : (
                  <>
                    <span className="hidden min-[900px]:inline">VALIDER LA VISITE</span>
                    <span className="min-[900px]:hidden">+1 PASSAGE</span>
                    {selectedTags.length > 0 && (
                      <span className="ml-1 text-xs font-normal opacity-75">
                        (+ {selectedTags[0].split(" > ").at(-1)}{selectedTags.length > 1 ? ` +${selectedTags.length - 1}` : ""})
                      </span>
                    )}
                  </>
                )}
              </span>
              <div className="flex h-9 w-9 items-center justify-center rounded-full" style={{ background: canRecord && !isPending ? "rgba(255,255,255,0.25)" : "#E5E5EA" }}>
                {isPending
                  ? <span className="h-4 w-4 animate-spin rounded-full border-2 border-t-transparent" style={{ borderColor: "rgba(255,255,255,0.3)", borderTopColor: "#FFFFFF" }} />
                  : <Plus className="h-5 w-5" style={{ color: canRecord ? "#FFFFFF" : "#AEAEB2" }} />
                }
              </div>
            </button>
          </div>
        </div>

      </div>{/* fin left panel */}

      {/* ══════════════════════ RIGHT PANEL — tablette uniquement ════════════ */}
      <div className="hidden min-[900px]:flex flex-col shrink-0 rounded-3xl overflow-hidden"
        style={{
          width: "38%",
          maxWidth: "400px",
          minWidth: "280px",
          background: "#FFFFFF",
          border: "1px solid #EBEBED",
          boxShadow: "0 4px 32px rgba(0,0,0,0.06)",
        }}>

        {/* Header */}
        <div className="flex items-center justify-between px-6 py-4 shrink-0" style={{ borderBottom: "1px solid #F2F2F7" }}>
          <div className="flex items-center gap-2">
            <QrCode className="h-4 w-4" style={{ color: "#5865F2" }} />
            <span className="text-sm font-bold" style={{ color: "#1C1C1E" }}>Scan cliente</span>
          </div>
          <span className="rounded-full px-2 py-0.5 text-[10px] font-medium" style={{ background: "#F2F2F7", color: "#AEAEB2" }}>
            renouvellement auto
          </span>
        </div>

        {/* QR zone — centrée verticalement */}
        <div className="flex flex-1 flex-col items-center justify-center gap-4 p-6">
          {tabletQRStatus === "loading" && (
            <div className="flex flex-col items-center gap-4">
              <span className="h-10 w-10 animate-spin rounded-full border-2 border-t-transparent" style={{ borderColor: "#EBEBED", borderTopColor: "#5865F2" }} />
              <p className="text-sm" style={{ color: "#AEAEB2" }}>Génération du QR…</p>
            </div>
          )}

          {tabletQRStatus === "ready" && tabletQRUrl && (
            <div className="flex flex-col items-center gap-4 w-full">
              <div className="rounded-3xl p-3" style={{ background: "#F8F9FA", border: "1px solid #EBEBED" }}>
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img src={tabletQRUrl} alt="QR code" width={240} height={240} className="rounded-2xl block" />
              </div>
              <div className="text-center space-y-1">
                <p className="text-base font-bold" style={{ color: "#1C1C1E" }}>Scannez pour vous identifier</p>
                <p className="text-sm" style={{ color: "#AEAEB2" }}>Valide 10 min · usage unique</p>
              </div>
            </div>
          )}

          {tabletQRStatus === "claimed" && (
            <div className="flex flex-col items-center gap-4">
              <div className="flex h-20 w-20 items-center justify-center rounded-full" style={{ background: "#E8FAF0" }}>
                <Check className="h-10 w-10" style={{ color: "#34C759" }} />
              </div>
              <div className="text-center space-y-1">
                <p className="text-xl font-bold" style={{ color: "#15803D" }}>Cliente connectée !</p>
                <p className="text-sm" style={{ color: "#AEAEB2" }}>Nouveau QR dans 3s…</p>
              </div>
            </div>
          )}
        </div>

        {/* Footer — vendeur(euse) + déconnexion */}
        <div className="shrink-0 px-6 py-4 flex items-center justify-between" style={{ borderTop: "1px solid #F2F2F7" }}>
          {sellerName ? (
            <div className="flex items-center gap-2">
              <div className="flex h-7 w-7 items-center justify-center rounded-full text-xs font-black" style={{ background: "#EEF0FF", color: "#5865F2" }}>
                {sellerName[0].toUpperCase()}
              </div>
              <div>
                <p className="text-xs font-semibold leading-none" style={{ color: "#1C1C1E" }}>{sellerName}</p>
                <p className="text-[10px]" style={{ color: "#AEAEB2" }}>Vendeur(euse)</p>
              </div>
            </div>
          ) : (
            <div />
          )}
          <button
            onClick={async () => {
              const supabase = getSupabaseBrowserClient();
              await supabase.auth.signOut();
              sessionStorage.removeItem("seller_name");
              sessionStorage.removeItem("seller_last_activity");
              router.push("/login");
            }}
            className="text-xs font-medium underline underline-offset-2"
            style={{ color: "#AEAEB2" }}
          >
            Déconnexion
          </button>
        </div>
      </div>

      {/* ── Modal proposer récompense ─────────────────────────────────────── */}
      {showProposeModal && selectedSummary && (
        <div className="fixed inset-0 z-50 flex items-end justify-center bg-black/40" onClick={() => !proposePending && setShowProposeModal(false)}>
          <div className="w-full max-w-lg space-y-4 rounded-t-[32px] p-6 pb-10" style={{ background: "#FFFFFF", border: "1px solid #EBEBED" }} onClick={(e) => e.stopPropagation()}>
            <div className="mx-auto h-1 w-10 rounded-full" style={{ background: "#E5E5EA" }} />
            <div className="flex items-center justify-between pt-1">
              <h2 className="text-base font-bold" style={{ color: "#1C1C1E" }}>Proposer une récompense</h2>
              <button onClick={() => setShowProposeModal(false)} className="flex h-8 w-8 items-center justify-center rounded-full hover:bg-[#F8F9FA]" style={{ color: "#8E8E93" }}><X className="h-4 w-4" /></button>
            </div>
            <p className="text-sm" style={{ color: "#8E8E93" }}>
              Pour <strong style={{ color: "#1C1C1E" }}>{formatCustomerName(selectedSummary.customer)}</strong> · {selectedSummary.customer.visit_count} visites
            </p>
            {proposeDone ? (
              <div className="flex items-center gap-3 rounded-2xl px-4 py-4" style={{ background: "#E8FAF0", border: "1px solid #BBF7D0" }}>
                <Check className="h-5 w-5 shrink-0" style={{ color: "#34C759" }} />
                <p className="text-sm font-medium" style={{ color: "#15803D" }}>Demande envoyée au gérant !</p>
              </div>
            ) : (
              <>
                <textarea value={proposeNote} onChange={(e) => setProposeNote(e.target.value)} placeholder="Pourquoi mérite-t-elle une récompense ? (optionnel)" rows={3} className="w-full resize-none rounded-2xl px-4 py-3 text-sm outline-none placeholder:text-[#AEAEB2]" style={{ background: "#F8F9FA", border: "1px solid #EBEBED", color: "#1C1C1E" }} />
                <button onClick={handlePropose} disabled={proposePending} className="w-full rounded-full py-4 text-base font-bold transition-all disabled:opacity-60" style={{ background: "#5865F2", color: "#FFFFFF" }}>
                  {proposePending ? "Envoi…" : "Envoyer la demande"}
                </button>
              </>
            )}
          </div>
        </div>
      )}

      {showQR && <QRScanner onClose={() => setShowQR(false)} onScan={(id) => { selectCustomer(id); setQuery(id.slice(0, 8) + "…"); }} />}
      {showNewCustomer && <NewCustomerModal shopId={shopId} onClose={() => setShowNewCustomer(false)} onCreated={(id) => { setShowNewCustomer(false); selectCustomer(id); }} />}
    </div>
  );
}
