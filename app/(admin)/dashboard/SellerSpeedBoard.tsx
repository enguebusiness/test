"use client";

import { useState, useTransition, useRef, useCallback, useEffect } from "react";
import { motion } from "framer-motion";
import { listContainer, listItem } from "@/lib/motion";
import { Search, Plus, X, Check, AlertCircle, Sparkles, Gift, MailX, QrCode, Dices, Tag, CalendarDays, Pencil, ChevronDown, ChevronUp, Cake } from "lucide-react";
import Link from "next/link";
import { formatCustomerName, customerInitial } from "@/lib/utils";
import { useSeller } from "@/hooks/useSeller";
import { useRouter } from "next/navigation";

interface Customer {
  id: string;
  first_name: string | null;
  last_name: string | null;
  email: string;
  visit_count: number;
  points_balance: number | null;
  opted_in: boolean;
  unsubscribed_at: string | null;
}

interface LoyaltyReward {
  id: string;
  name: string;
  points_cost: number;
  sort_order: number;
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

interface PendingTagItem {
  visitId: string;
  customerName: string;
  visitCount: number;
  createdAt: string;
}

interface CustomerSummary {
  customer: Customer;
  recentVisits: Visit[];
  activeVouchers: Voucher[];
  avgValueScore?: number | null;
  activeWheelPrize?: WheelPrize | null;
}


interface Pet {
  id: string;
  name: string;
  breed: string | null;
  coat_type: string | null;
  notes: string | null;
  birth_date: string | null;
}

interface Product {
  id: string;
  name: string;
  description: string | null;
  price_cents: number | null;
  trigger_needs: string[] | null;
  active?: boolean;
}


interface TodayAppointment {
  id: string;
  customer_id: string | null;
  starts_at: string;
  status: string;
  service: string | null;
  customer: { first_name: string | null; last_name: string | null } | null;
  pet: { name: string; breed: string | null } | null;
}

function useSwipeDismiss(onDismiss: () => void) {
  const startYRef = useRef(0);
  return {
    onTouchStart: (e: React.TouchEvent) => { startYRef.current = e.touches[0].clientY; },
    onTouchMove: (e: React.TouchEvent) => { if (e.touches[0].clientY - startYRef.current > 80) onDismiss(); },
  };
}

function NewPetModal({ customerId, onClose, onCreated }: {
  customerId: string;
  onClose: () => void;
  onCreated: (pet: Pet) => void;
}) {
  const [name, setName]   = useState("");
  const [breed, setBreed] = useState("");
  const [notes, setNotes] = useState("");
  const [isPending, startTransition] = useTransition();
  const [error, setError] = useState<string | null>(null);
  const swipe = useSwipeDismiss(onClose);

  const handleSubmit = () => {
    if (!name.trim()) { setError("Le nom est requis"); return; }
    setError(null);
    startTransition(async () => {
      const res = await fetch("/api/pets", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ customerId, name: name.trim(), breed: breed.trim() || null, notes: notes.trim() || null }),
      });
      const data = await res.json();
      if (!res.ok) { setError(data.error ?? "Erreur"); return; }
      onCreated(data);
    });
  };

  return (
    <div className="fixed inset-0 z-50 flex items-end justify-center bg-black/40" onClick={onClose}>
      <div className="w-full max-w-lg space-y-4 rounded-t-[32px] p-6 pb-10" style={{ background: "#FFFFFF", border: "1px solid #EBEBED" }} onClick={(e) => e.stopPropagation()} aria-modal="true" {...swipe}>
        <div className="mx-auto h-1 w-10 rounded-full" style={{ background: "#E5E5EA" }} />
        <div className="flex items-center justify-between pt-1">
          <h2 className="text-lg font-bold" style={{ color: "#1C1C1E" }}>Ajouter un animal</h2>
          <button onClick={onClose} className="flex h-9 w-9 items-center justify-center rounded-full hover:bg-[#F2F2F7]" style={{ color: "#8E8E93" }}>
            <X className="h-4 w-4" />
          </button>
        </div>
        <p className="text-sm" style={{ color: "#8E8E93" }}>Compte créé — ajoutez l'animal pour compléter le dossier.</p>
        <div className="space-y-3">
          <input type="text" value={name} autoFocus
            onChange={(e) => setName(e.target.value)}
            onKeyDown={(e) => e.key === "Enter" && handleSubmit()}
            placeholder="Nom de l'animal *"
            className="w-full rounded-2xl px-4 py-4 text-base outline-none placeholder:text-[#AEAEB2]"
            style={{ background: "#F8F9FA", border: "1px solid #E5E5EA", color: "#1C1C1E" }}
          />
          <input type="text" value={breed}
            onChange={(e) => setBreed(e.target.value)}
            placeholder="Race (optionnel)"
            className="w-full rounded-2xl px-4 py-4 text-base outline-none placeholder:text-[#AEAEB2]"
            style={{ background: "#F8F9FA", border: "1px solid #E5E5EA", color: "#1C1C1E" }}
          />
          <textarea value={notes} onChange={(e) => setNotes(e.target.value)}
            placeholder="Notes pro : anxieux au séchage, peau sensible… (optionnel)"
            rows={2}
            className="w-full resize-none rounded-2xl px-4 py-3.5 text-base outline-none placeholder:text-[#AEAEB2]"
            style={{ background: "#F8F9FA", border: "1px solid #E5E5EA", color: "#1C1C1E" }}
          />
        </div>
        {error && <p className="flex items-center gap-2 text-sm" style={{ color: "#DC2626" }}><AlertCircle className="h-4 w-4 shrink-0" />{error}</p>}
        <div className="flex gap-3">
          <button onClick={onClose} className="flex-1 rounded-full py-4 text-base font-semibold" style={{ background: "#F2F2F7", color: "#8E8E93" }}>
            Passer
          </button>
          <button onClick={handleSubmit} disabled={isPending}
            className="flex-1 rounded-full py-4 text-base font-bold disabled:opacity-60"
            style={{ background: "#5865F2", color: "#FFFFFF" }}
          >
            {isPending ? "Enregistrement…" : "Ajouter l'animal"}
          </button>
        </div>
      </div>
    </div>
  );
}

const COAT_TYPES = [
  { value: "court",      label: "Court" },
  { value: "long",       label: "Long" },
  { value: "frisé",      label: "Frisé" },
  { value: "fil_de_fer", label: "Fil de fer" },
  { value: "autre",      label: "Autre" },
];

function PetFormModal({ customerId, pet, onClose, onSaved }: {
  customerId: string;
  pet: Pet | null; // null = création
  onClose: () => void;
  onSaved: (pet: Pet) => void;
}) {
  const [name,      setName]      = useState(pet?.name ?? "");
  const [breed,     setBreed]     = useState(pet?.breed ?? "");
  const [coatType,  setCoatType]  = useState(pet?.coat_type ?? "");
  const [notes,     setNotes]     = useState(pet?.notes ?? "");
  const [birthDate, setBirthDate] = useState(pet?.birth_date?.slice(0, 10) ?? "");
  const [saving,    setSaving]    = useState(false);
  const [error,     setError]     = useState<string | null>(null);
  const swipe = useSwipeDismiss(onClose);

  const handleSave = async () => {
    if (!name.trim()) { setError("Le nom est requis"); return; }
    setSaving(true); setError(null);
    try {
      const url    = pet ? `/api/pets/${pet.id}` : "/api/pets";
      const method = pet ? "PATCH" : "POST";
      const res = await fetch(url, {
        method,
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          customerId,
          name: name.trim(),
          breed: breed.trim() || null,
          coat_type: coatType || null,
          notes: notes.trim() || null,
          birth_date: birthDate || null,
        }),
      });
      const data = await res.json();
      if (!res.ok) { setError(data.error ?? "Erreur"); return; }
      onSaved(data);
    } catch {
      setError("Erreur réseau");
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-end justify-center bg-black/40" onClick={onClose}>
      <div className="w-full max-w-lg rounded-t-[32px] overflow-hidden" style={{ background: "#FFFFFF" }} onClick={(e) => e.stopPropagation()} aria-modal="true" {...swipe}>
        <div className="px-6 pt-6 pb-4 space-y-4">
          <div className="flex items-center justify-between">
            <h2 className="text-lg font-bold" style={{ color: "#1C1C1E" }}>{pet ? "Modifier l'animal" : "Ajouter un animal"}</h2>
            <button onClick={onClose} className="flex h-9 w-9 items-center justify-center rounded-full hover:bg-[#F2F2F7]">
              <X className="h-4 w-4" style={{ color: "#8E8E93" }} />
            </button>
          </div>

          <input type="text" value={name} autoFocus
            onChange={(e) => setName(e.target.value)}
            placeholder="Nom de l'animal *"
            className="w-full rounded-2xl px-4 py-3.5 text-base outline-none placeholder:text-[#AEAEB2]"
            style={{ background: "#F8F9FA", border: "1px solid #E5E5EA", color: "#1C1C1E" }}
          />

          <input type="text" value={breed}
            onChange={(e) => setBreed(e.target.value)}
            placeholder="Race (ex: Golden Retriever)"
            className="w-full rounded-2xl px-4 py-3.5 text-base outline-none placeholder:text-[#AEAEB2]"
            style={{ background: "#F8F9FA", border: "1px solid #E5E5EA", color: "#1C1C1E" }}
          />

          <div>
            <p className="text-xs font-semibold mb-2" style={{ color: "#8E8E93" }}>Type de poil</p>
            <div className="flex gap-2 flex-wrap">
              {COAT_TYPES.map(c => (
                <button key={c.value}
                  onClick={() => setCoatType(coatType === c.value ? "" : c.value)}
                  className="rounded-full px-3 py-1.5 text-sm font-medium transition-all"
                  style={coatType === c.value
                    ? { background: "#5865F2", color: "#FFFFFF" }
                    : { background: "#F2F2F7", color: "#48484A" }}
                >{c.label}</button>
              ))}
            </div>
          </div>

          <div>
            <p className="flex items-center gap-1.5 text-xs font-semibold mb-1.5" style={{ color: "#8E8E93" }}><Cake className="h-3.5 w-3.5" /> Date d'anniversaire</p>
            <input type="date" value={birthDate}
              onChange={(e) => setBirthDate(e.target.value)}
              className="w-full rounded-2xl px-4 py-3.5 text-base outline-none"
              style={{ background: "#F8F9FA", border: "1px solid #E5E5EA", color: "#1C1C1E" }}
            />
          </div>

          <textarea value={notes} onChange={(e) => setNotes(e.target.value)}
            placeholder="Notes pro : anxieux au séchage, peau sensible… (optionnel)"
            rows={2}
            className="w-full resize-none rounded-2xl px-4 py-3.5 text-base outline-none placeholder:text-[#AEAEB2]"
            style={{ background: "#F8F9FA", border: "1px solid #E5E5EA", color: "#1C1C1E" }}
          />

          {error && <p className="flex items-center gap-2 text-sm" style={{ color: "#DC2626" }}><AlertCircle className="h-4 w-4 shrink-0" />{error}</p>}

          <div className="flex gap-3 pb-6">
            <button onClick={onClose} className="flex-1 rounded-full py-4 text-base font-semibold" style={{ background: "#F2F2F7", color: "#8E8E93" }}>
              Annuler
            </button>
            <button onClick={handleSave} disabled={saving}
              className="flex-1 rounded-full py-4 text-base font-bold disabled:opacity-60"
              style={{ background: "#5865F2", color: "#FFFFFF" }}
            >
              {saving ? "Enregistrement…" : (pet ? "Enregistrer" : "Ajouter")}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}

interface SellerSpeedBoardProps {
  shopId: string;
  visitTags?: string[];
  rewardThreshold?: number;
  shopType?: string;
  hasPosConnection?: boolean;
  loyaltyMode?: "visits" | "points";
}

type VisitState =
  | { status: "idle" }
  | { status: "requiresConfirmation"; minutesAgo: number }
  | { status: "success"; visitCount: number; isReward: boolean }
  | { status: "tagging"; visitId: string; visitCount: number; isReward: boolean }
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

// ─── Modal Nouveau client ─────────────────────────────────────────────────────

const MONTHS_FR = ["Janvier","Février","Mars","Avril","Mai","Juin","Juillet","Août","Septembre","Octobre","Novembre","Décembre"];

export function NewCustomerModal({ shopId, onClose, onCreated, initialFirstName }: {
  shopId: string; onClose: () => void; onCreated: (id: string) => void; initialFirstName?: string;
}) {
  const [firstName, setFirstName] = useState(initialFirstName ?? "");
  const [lastName, setLastName]   = useState("");
  const [email, setEmail]         = useState("");
  const [birthDay, setBirthDay]   = useState("");
  const [birthMonth, setBirthMonth] = useState("");
  const [marketingAccepted, setMarketingAccepted] = useState(false);
  const [isPending, startTransition] = useTransition();
  const [error, setError] = useState<string | null>(null);
  const swipe = useSwipeDismiss(onClose);

  const handleSubmit = () => {
    if (!email) { setError("L'email est requis"); return; }
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) { setError("Format d'email invalide"); return; }
    if (!marketingAccepted) { setError("Le consentement est requis pour créer un compte"); return; }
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
        className="w-full max-w-lg overflow-y-auto rounded-t-[32px] p-6 pb-10"
        style={{ background: "#FFFFFF", border: "1px solid #EBEBED", maxHeight: "90dvh" }}
        onClick={(e) => e.stopPropagation()}
        aria-modal="true"
        {...swipe}
      >
        <div className="mx-auto h-1 w-10 rounded-full" style={{ background: "#E5E5EA" }} />
        <div className="flex items-center justify-between pt-1">
          <h2 className="text-lg font-bold" style={{ color: "#1C1C1E" }}>Nouveau client</h2>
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
              onFocus={(e) => setTimeout(() => e.target.scrollIntoView({ behavior: "smooth", block: "nearest" }), 300)}
              onKeyDown={(e) => e.key === "Enter" && placeholder === "Email" && handleSubmit()}
              placeholder={placeholder}
              className="w-full rounded-2xl px-4 py-3.5 text-base outline-none placeholder:text-[#AEAEB2]"
              style={inputStyle}
            />
          ))}

          {/* Anniversaire — facultatif */}
          <div>
            <p className="mb-1.5 px-1 text-xs" style={{ color: "#AEAEB2" }}>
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
        {/* Consentement RGPD */}
        <button
          type="button"
          onClick={() => setMarketingAccepted(!marketingAccepted)}
          className="flex items-start gap-3 text-left w-full"
        >
          <div
            className="mt-0.5 flex h-5 w-5 shrink-0 items-center justify-center rounded-md transition-all"
            style={marketingAccepted
              ? { background: "#5865F2", border: "2px solid #5865F2" }
              : { background: "transparent", border: "2px solid #EBEBED" }}
          >
            {marketingAccepted && <Check className="h-3 w-3 text-white" />}
          </div>
          <p className="text-xs leading-relaxed" style={{ color: "#8E8E93" }}>
            J'accepte de recevoir des communications de la boutique par email. Je peux me désabonner à tout moment.
          </p>
        </button>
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

export function SellerSpeedBoard({ shopId, visitTags = [], rewardThreshold = 10, shopType = "retail", hasPosConnection = false, loyaltyMode = "visits" }: SellerSpeedBoardProps) {
  const [query, setQuery]                           = useState("");
  const [searchResults, setSearchResults]           = useState<Customer[]>([]);
  const [showDropdown, setShowDropdown]             = useState(false);
  const [loadingSearch, setLoadingSearch]           = useState(false);
  const [selectedSummary, setSelectedSummary]       = useState<CustomerSummary | null>(null);
  const [loadingCustomer, setLoadingCustomer]       = useState(false);
  const [selectedTags, setSelectedTags]             = useState<string[]>([]);
  const [spendRange, setSpendRange]                 = useState<string | null>(null);
  const [visitState, setVisitState]                 = useState<VisitState>({ status: "idle" });
  const [pendingCount, setPendingCount]             = useState(0);
  const [showBatchTagModal, setShowBatchTagModal]   = useState(false);
  const [batchItems, setBatchItems]                 = useState<PendingTagItem[]>([]);
  const [batchTags, setBatchTags]                   = useState<string[]>([]);
  const [expandedTagParent, setExpandedTagParent]   = useState<string | null>(null);
  const [expandedTagChild, setExpandedTagChild]     = useState<string | null>(null);
  const [batchExpandedParent, setBatchExpandedParent] = useState<string | null>(null);
  const [batchExpandedChild, setBatchExpandedChild]   = useState<string | null>(null);
  const [redeemingVoucherId, setRedeemingVoucherId] = useState<string | null>(null);
  const [confirmRedeemId, setConfirmRedeemId]       = useState<string | null>(null);
  const [confirmRedeemPrize, setConfirmRedeemPrize] = useState(false);
  const [redeemingPrize, setRedeemingPrize]         = useState(false);
  const [showProposeModal, setShowProposeModal]     = useState(false);
  const [proposeNote, setProposeNote]               = useState("");
  const [proposePending, setProposePending]         = useState(false);
  const [proposeDone, setProposeDone]               = useState(false);
  const [isPending, startTransition]                = useTransition();
  const [showNewCustomer, setShowNewCustomer]       = useState(false);

  // ── Points mode ───────────────────────────────────────────────────────────
  const [loyaltyRewards, setLoyaltyRewards]             = useState<LoyaltyReward[]>([]);
  const [confirmRedeemRewardId, setConfirmRedeemRewardId] = useState<string | null>(null);
  const [redeemingRewardId, setRedeemingRewardId]       = useState<string | null>(null);

  // ── Undo, recent clients, spend toggle ───────────────────────────────────
  const [undoVisitId, setUndoVisitId]     = useState<string | null>(null);
  const [undoSecsLeft, setUndoSecsLeft]   = useState(0);
  const [recentCustomers, setRecentCustomers] = useState<{ id: string; name: string; visitCount: number }[]>([]);
  const [spendRangeVisible, setSpendRangeVisible] = useState(false);

  // ── Grooming mode ─────────────────────────────────────────────────────────
  const [pets, setPets]                             = useState<Pet[]>([]);
  const [selectedPetId, setSelectedPetId]           = useState<string | null>(null);
  const [successPetName, setSuccessPetName]         = useState<string | null>(null);
  const [showNewPet, setShowNewPet]                 = useState(false);
  const [newPetCustomerId, setNewPetCustomerId]     = useState<string | null>(null);
  const [editingPet, setEditingPet]                 = useState<Pet | null>(null);
  const [showPetForm, setShowPetForm]               = useState(false); // add/edit pet on demand
  const [todayAppointments, setTodayAppointments]   = useState<TodayAppointment[]>([]);
  const [loadingTodayAppts, setLoadingTodayAppts]   = useState(false);

  const sellerName = useSeller();
  const router = useRouter();

  // ── QR tablette persistant ────────────────────────────────────────────────
  const [tabletQRUrl, setTabletQRUrl]         = useState<string | null>(null);
  const [tabletQRStatus, setTabletQRStatus]   = useState<"loading" | "ready" | "claimed">("loading");
  const tabletQRPollRef                        = useRef<ReturnType<typeof setInterval> | null>(null);
  const tabletQRRenewRef                       = useRef<ReturnType<typeof setTimeout> | null>(null);
  const tabletQRClaimedRef                     = useRef(false);
  const tabletQRMountedRef                     = useRef(true);
  const tabletQRInitRef                        = useRef<() => void>(() => {});
  // Ref to avoid stale closure in QR polling without adding selectCustomer to effect deps
  const selectCustomerRef                      = useRef<(id: string) => void>(() => {});

  const debounceRef    = useRef<ReturnType<typeof setTimeout> | null>(null);
  const leftPanelRef   = useRef<HTMLDivElement>(null); // conteneur zone milieu
  const leftContentRef = useRef<HTMLDivElement>(null); // contenu zoommable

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
    setSelectedTags([]); setSpendRange(null);
    setVisitState({ status: "idle" });
    setSelectedPetId(null); setPets([]);
    const [summaryRes, petsRes] = await Promise.all([
      fetch(`/api/customers/${customerId}/summary`),
      shopType === "grooming" ? fetch(`/api/pets?customerId=${customerId}`) : Promise.resolve(null),
    ]);
    if (summaryRes.ok) setSelectedSummary(await summaryRes.json());
    if (petsRes?.ok) setPets(await petsRes.json());
    setLoadingCustomer(false);
  }, [shopType]);
  // Keep ref in sync so QR polling always calls the latest version
  selectCustomerRef.current = selectCustomer;

  const handleSelectFromSearch = (c: Customer) => { setQuery(formatCustomerName(c)); selectCustomer(c.id); };

  // ── Initialiser le QR tablette au montage, renouvellement auto ────────────
  useEffect(() => {
    tabletQRMountedRef.current = true;

    const init = async () => {
      tabletQRInitRef.current = init;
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
            if (data.customerId) selectCustomerRef.current(data.customerId);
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
  }, []); // eslint-disable-line react-hooks/exhaustive-deps

  const tagTree = parseTagTree(visitTags);

  const toggleTagChip = (parent: string) => {
    setSelectedTags((prev) => prev.includes(parent) ? prev.filter((t) => t !== parent) : [...prev, parent]);
  };

  const handleAddVisit = (force = false) => {
    if (!selectedSummary) return;
    startTransition(async () => {
      const addedBy       = sessionStorage.getItem("seller_name")     ?? undefined;
      const storeLocation = sessionStorage.getItem("seller_location") ?? undefined;
      const body: Record<string, unknown> = {
        customerId: selectedSummary.customer.id, shopId, addedBy, storeLocation,
        spendRange: spendRange ?? undefined, force,
      };
      if (shopType === "grooming") {
        if (selectedPetId) body.petId = selectedPetId;
      }
      const res = await fetch("/api/visits", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(body),
      });
      const data = await res.json();
      if (!res.ok) { setVisitState({ status: "error", message: data.error ?? "Erreur" }); return; }
      if (data.requiresConfirmation) { setVisitState({ status: "requiresConfirmation", minutesAgo: data.minutesAgo ?? 0 }); return; }
      const newVisitId  = data.visitId as string;
      const newCount    = data.visitCount as number;
      const newIsReward = data.isReward as boolean;
      if (navigator.vibrate) navigator.vibrate(newIsReward ? [100, 60, 100, 60, 250] : 50);
      setSpendRange(null);
      setSpendRangeVisible(false);
      setSelectedTags([]);
      setExpandedTagParent(null);
      setExpandedTagChild(null);
      setSelectedSummary((prev) => {
        if (!prev) return prev;
        const updates: Partial<typeof prev.customer> = { visit_count: newCount };
        if (typeof data.newPointsBalance === "number") updates.points_balance = data.newPointsBalance;
        return { ...prev, customer: { ...prev.customer, ...updates } };
      });

      // Capture nom animal pour le message de succès
      if (shopType === "grooming") {
        const petName = pets.find((p) => p.id === selectedPetId)?.name ?? null;
        setSuccessPetName(petName);
      }

      // Sauvegarder dans les clientes récentes
      try {
        const recentKey = `recurrence_recent_${shopId}`;
        const existing: { id: string; name: string; visitCount: number }[] = JSON.parse(sessionStorage.getItem(recentKey) ?? "[]");
        const customerName = formatCustomerName(selectedSummary.customer);
        const filtered = existing.filter(c => c.id !== selectedSummary.customer.id);
        const next = [{ id: selectedSummary.customer.id, name: customerName, visitCount: newCount }, ...filtered].slice(0, 4);
        sessionStorage.setItem(recentKey, JSON.stringify(next));
        setRecentCustomers(next);
      } catch { /* */ }

      // Undo
      setUndoVisitId(newVisitId);
      setUndoSecsLeft(5);

      // Event pour le compteur SellerNav
      if (typeof window !== "undefined") window.dispatchEvent(new Event("sellerVisitAdded"));

      // En mode SumUp, pas besoin de catégoriser (le POS s'en charge)
      if (tagTree.length > 0 && !hasPosConnection) {
        setVisitState({ status: "tagging", visitId: newVisitId, visitCount: newCount, isReward: newIsReward });
      } else {
        setVisitState({ status: "success", visitCount: newCount, isReward: newIsReward });
      }
    });
  };

  const handleSaveTags = () => {
    if (visitState.status !== "tagging") return;
    const { visitId, visitCount, isReward } = visitState;
    if (selectedTags.length > 0) {
      fetch(`/api/visits/${visitId}/tags`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ tags: selectedTags }),
      }).catch(console.error);
    }
    setSelectedTags([]);
    if (isReward) {
      setVisitState({ status: "success", visitCount, isReward: true });
    } else {
      setSelectedSummary(null);
      setQuery("");
      setVisitState({ status: "idle" });
    }
  };

  const handleDeferTags = () => {
    if (visitState.status !== "tagging" || !selectedSummary) return;
    const { visitId, visitCount, isReward } = visitState;
    const key = `recurrence_pending_tags_${shopId}`;
    try {
      const existing: PendingTagItem[] = JSON.parse(localStorage.getItem(key) ?? "[]");
      const newItem: PendingTagItem = {
        visitId,
        customerName: formatCustomerName(selectedSummary.customer),
        visitCount,
        createdAt: new Date().toISOString(),
      };
      const updated = [...existing, newItem];
      localStorage.setItem(key, JSON.stringify(updated));
      setPendingCount(updated.length);
    } catch { /* silently fail */ }
    setSelectedTags([]);
    if (isReward) {
      setVisitState({ status: "success", visitCount, isReward: true });
    } else {
      setSelectedSummary(null);
      setQuery("");
      setVisitState({ status: "idle" });
    }
  };

  const openBatchModal = () => {
    const key = `recurrence_pending_tags_${shopId}`;
    try {
      const stored: PendingTagItem[] = JSON.parse(localStorage.getItem(key) ?? "[]");
      setBatchItems(Array.isArray(stored) ? stored : []);
    } catch { setBatchItems([]); }
    setBatchTags([]);
    setBatchExpandedParent(null);
    setBatchExpandedChild(null);
    setShowBatchTagModal(true);
  };

  const processCurrentBatchItem = (tags: string[] | null) => {
    const [current, ...rest] = batchItems;
    if (!current) return;
    if (tags && tags.length > 0) {
      fetch(`/api/visits/${current.visitId}/tags`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ tags }),
      }).catch(console.error);
    }
    const key = `recurrence_pending_tags_${shopId}`;
    localStorage.setItem(key, JSON.stringify(rest));
    setPendingCount(rest.length);
    setBatchItems(rest);
    setBatchTags([]);
    setBatchExpandedParent(null);
    setBatchExpandedChild(null);
    if (rest.length === 0) setShowBatchTagModal(false);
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

  const handleRedeemLoyaltyReward = async (rewardId: string) => {
    if (!selectedSummary) return;
    setRedeemingRewardId(rewardId);
    const res = await fetch("/api/admin/loyalty/redeem", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ customerId: selectedSummary.customer.id, rewardId }),
    });
    setRedeemingRewardId(null);
    setConfirmRedeemRewardId(null);
    if (res.ok) {
      const data = await res.json();
      setSelectedSummary(prev => {
        if (!prev) return prev;
        return {
          ...prev,
          customer: { ...prev.customer, points_balance: data.newBalance },
          activeVouchers: data.voucher ? [...prev.activeVouchers, data.voucher] : prev.activeVouchers,
        };
      });
    }
  };

  // Fetch today's appointments for grooming right panel
  useEffect(() => {
    if (shopType !== "grooming") return;
    const todayStart = new Date(); todayStart.setHours(0, 0, 0, 0);
    const todayEnd   = new Date(); todayEnd.setHours(23, 59, 59, 999);
    setLoadingTodayAppts(true);
    fetch(`/api/appointments?from=${encodeURIComponent(todayStart.toISOString())}&to=${encodeURIComponent(todayEnd.toISOString())}`)
      .then(r => r.ok ? r.json() : [])
      .then(data => setTodayAppointments(data))
      .catch(() => {})
      .finally(() => setLoadingTodayAppts(false));
  }, [shopType]);

  // Charger le catalogue récompenses (mode points uniquement)
  useEffect(() => {
    if (loyaltyMode !== "points") return;
    fetch("/api/admin/loyalty/rewards")
      .then(r => r.ok ? r.json() : [])
      .then(data => setLoyaltyRewards(Array.isArray(data) ? data : []))
      .catch(() => {});
  }, [loyaltyMode]);

  // Init badge depuis localStorage + clientes récentes depuis sessionStorage
  useEffect(() => {
    try {
      const key = `recurrence_pending_tags_${shopId}`;
      const stored: PendingTagItem[] = JSON.parse(localStorage.getItem(key) ?? "[]");
      setPendingCount(Array.isArray(stored) ? stored.length : 0);
    } catch { /* */ }
    try {
      const recentKey = `recurrence_recent_${shopId}`;
      const stored: { id: string; name: string; visitCount: number }[] = JSON.parse(sessionStorage.getItem(recentKey) ?? "[]");
      setRecentCustomers(Array.isArray(stored) ? stored.slice(0, 4) : []);
    } catch { /* */ }
  }, [shopId]);

  // Countdown undo
  useEffect(() => {
    if (undoSecsLeft <= 0) return;
    const t = setTimeout(() => setUndoSecsLeft(s => s - 1), 1000);
    return () => clearTimeout(t);
  }, [undoSecsLeft]);

  // Fermer le profil 6s après une visite réussie (non-récompense, sans catégories)
  useEffect(() => {
    if (visitState.status === "success" && !visitState.isReward) {
      const t = setTimeout(() => {
        setSelectedSummary(null);
        setQuery("");
        setVisitState({ status: "idle" });
      }, 6000);
      return () => clearTimeout(t);
    }
  }, [visitState]);

  // Auto-scale SVG-like : zoom le contenu pour tenir sans scroll sur tablette
  useEffect(() => {
    const container = leftPanelRef.current;
    const content   = leftContentRef.current;
    if (!container || !content) return;
    const measure = () => {
      if (window.innerWidth < 900) { content.style.zoom = ""; return; }
      content.style.zoom = "";
      void container.offsetHeight;
      const availH   = container.clientHeight;
      const naturalH = content.scrollHeight;
      if (naturalH > availH && availH > 0) {
        const s = Math.max(availH / naturalH, 0.4);
        content.style.zoom = s.toFixed(4);
      }
    };
    const ro = new ResizeObserver(measure);
    ro.observe(container);
    measure();
    return () => ro.disconnect();
  }, [selectedSummary, visitState.status]);

  const customer     = selectedSummary?.customer;
  const currentCount = customer?.visit_count ?? 0;
  const progress     = currentCount % rewardThreshold;
  const isReward     = currentCount > 0 && currentCount % rewardThreshold === 0;
  const canRecord    = !!selectedSummary && visitState.status !== "success" && visitState.status !== "requiresConfirmation" && visitState.status !== "tagging";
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
          style={{ background: "#16A34A" }}
        >
          Voir le bon →
        </button>
        <button
          onClick={() => { setVisitState({ status: "idle" }); setSelectedSummary(null); setQuery(""); }}
          className="rounded-full px-6 py-3 text-sm font-semibold transition-all active:scale-95"
          style={{ background: "rgba(146,97,10,0.12)", color: "#92610A", border: "1px solid rgba(146,97,10,0.2)" }}
        >
          Fermer
        </button>
      </div>
    );
  }

  return (
    <motion.div
      className="flex h-full flex-col gap-3 min-[900px]:flex-row min-[900px]:gap-5 min-[900px]:p-5"
      style={{ background: "inherit" }}
      initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.3, ease: [0.16, 1, 0.3, 1] }}
    >

      {/* ══════════════════════ LEFT PANEL ══════════════════════════════════ */}
      <div ref={leftPanelRef} className="flex flex-col gap-3 overflow-y-auto min-[900px]:flex-1 min-[900px]:overflow-hidden">
        <div ref={leftContentRef} className="flex flex-col gap-3 w-full min-[900px]:shrink-0" style={{ transformOrigin: "top left" }}>

        {visitState.status === "tagging" ? (
          /* ── Écran de catégorisation ─────────────────────────────────── */
          <div className="flex flex-col gap-4 min-[900px]:h-full">
            <div className="flex items-start justify-between">
              <div>
                <p className="text-xs font-bold uppercase tracking-wider" style={{ color: "#AEAEB2" }}>
                  Catégories d'article à définir
                </p>
                <p className="mt-0.5 text-sm min-[900px]:text-base font-semibold" style={{ color: "#1C1C1E" }}>
                  {customer ? formatCustomerName(customer) : ""} · {visitState.visitCount} visite{visitState.visitCount > 1 ? "s" : ""}
                </p>
              </div>
              {visitState.isReward && (
                <span className="inline-flex items-center gap-1 rounded-full px-2.5 py-1 text-xs font-bold" style={{ background: "#FFF9E6", color: "#92610A", border: "1px solid #FDE68A" }}>
                  <Sparkles className="h-3 w-3" /> Récompense
                </span>
              )}
            </div>

            {tagTree.length > 0 ? (
              <div className="flex flex-col gap-2">
                {/* ── Chips mères ── */}
                <div className="flex flex-wrap gap-2">
                  {tagTree.map(({ parent, children }) => {
                    const hasChildren = children.length > 0;
                    const isExpanded  = expandedTagParent === parent;
                    const hasSel      = selectedTags.some((t) => t === parent || t.startsWith(`${parent} > `));
                    return (
                      <button key={parent}
                        onClick={() => {
                          if (hasChildren) {
                            setExpandedTagParent(isExpanded ? null : parent);
                            setExpandedTagChild(null);
                          } else {
                            toggleTagChip(parent);
                          }
                        }}
                        className="rounded-full px-4 py-2.5 text-sm font-semibold transition-all active:scale-95"
                        aria-label={hasChildren ? `${hasSel ? "Désélectionner" : "Sélectionner"} la catégorie ${parent}` : `${hasSel ? "Retirer" : "Ajouter"} ${parent}`}
                        aria-pressed={hasSel}
                        style={hasSel
                          ? { background: "#5865F2", color: "#FFFFFF", border: "2px solid #5865F2" }
                          : isExpanded
                            ? { background: "#EEF0FF", color: "#5865F2", border: "2px solid #5865F2" }
                            : { background: "transparent", color: "#1C1C1E", border: "2px solid #E5E5EA" }}
                      >
                        {parent}{hasChildren ? (isExpanded ? " ▲" : " ▼") : ""}
                      </button>
                    );
                  })}
                </div>

                {/* ── Chips enfants (si parent développé) ── */}
                {expandedTagParent && (() => {
                  const node = tagTree.find((n) => n.parent === expandedTagParent);
                  if (!node || node.children.length === 0) return null;
                  return (
                    <div className="flex flex-col gap-2 pl-3 pr-2 py-2 rounded-2xl" style={{ borderLeft: "2px solid #5865F2", background: "#F5F6FF" }}>
                      <div className="flex flex-wrap gap-2">
                        {node.children.map(({ name: child, grandchildren }) => {
                          const hasGc       = grandchildren.length > 0;
                          const isExpandedC = expandedTagChild === child;
                          const childTag    = `${expandedTagParent} > ${child}`;
                          const hasSel      = selectedTags.some((t) => t === childTag || t.startsWith(`${childTag} > `));
                          return (
                            <button key={child}
                              onClick={() => {
                                if (hasGc) {
                                  setExpandedTagChild(isExpandedC ? null : child);
                                } else {
                                  setSelectedTags((prev) => prev.includes(childTag) ? prev.filter((t) => t !== childTag) : [...prev, childTag]);
                                }
                              }}
                              className="rounded-full px-3.5 py-2 text-sm font-semibold transition-all active:scale-95"
                              style={hasSel
                                ? { background: "#5865F2", color: "#FFFFFF", border: "2px solid #5865F2" }
                                : isExpandedC
                                  ? { background: "#EEF0FF", color: "#5865F2", border: "2px solid #5865F2" }
                                  : { background: "transparent", color: "#48484A", border: "2px solid #E5E5EA" }}
                            >
                              {child}{hasGc ? (isExpandedC ? " ▲" : " ▼") : ""}
                            </button>
                          );
                        })}
                      </div>

                      {/* ── Chips petits-enfants ── */}
                      {expandedTagChild && (() => {
                        const childNode = node.children.find((c) => c.name === expandedTagChild);
                        if (!childNode || childNode.grandchildren.length === 0) return null;
                        return (
                          <div className="flex flex-wrap gap-2 pl-3" style={{ borderLeft: "2px solid rgba(88,101,242,0.35)" }}>
                            {childNode.grandchildren.map((gc) => {
                              const gcTag  = `${expandedTagParent} > ${expandedTagChild} > ${gc}`;
                              const active = selectedTags.includes(gcTag);
                              return (
                                <button key={gc}
                                  onClick={() => setSelectedTags((prev) => prev.includes(gcTag) ? prev.filter((t) => t !== gcTag) : [...prev, gcTag])}
                                  className="rounded-full px-3 py-2 text-xs font-semibold transition-all active:scale-95"
                                  style={active
                                    ? { background: "#5865F2", color: "#FFFFFF", border: "2px solid #5865F2" }
                                    : { background: "transparent", color: "#48484A", border: "2px solid #E5E5EA" }}
                                >
                                  {gc}
                                </button>
                              );
                            })}
                          </div>
                        );
                      })()}
                    </div>
                  );
                })()}
              </div>
            ) : (
              <p className="text-sm" style={{ color: "#AEAEB2" }}>Aucune catégorie configurée.</p>
            )}

            <div className="mt-auto flex gap-3 pt-2">
              <button
                onClick={handleDeferTags}
                className="flex-1 rounded-full py-3.5 min-[900px]:py-4 text-sm min-[900px]:text-base font-semibold transition-all active:scale-95"
                style={{ background: "#F2F2F7", color: "#8E8E93" }}
              >
                Passer
              </button>
              <button
                onClick={handleSaveTags}
                className="flex-1 rounded-full py-3.5 min-[900px]:py-4 text-sm min-[900px]:text-base font-bold transition-all active:scale-95"
                style={{ background: "#5865F2", color: "#FFFFFF" }}
              >
                Enregistrer
              </button>
            </div>
          </div>
        ) : (
        <>

        {/* ── Recherche + SCANNER ─────────────────────────────────────── */}
        <div className="relative shrink-0 flex items-center gap-2">
          <div className="relative flex-1">
            <Search className="absolute left-4 top-1/2 -translate-y-1/2 h-4 w-4 min-[900px]:h-5 min-[900px]:w-5 pointer-events-none" style={{ color: "#AEAEB2" }} />
            <input
              type="search" value={query}
              onChange={(e) => handleQueryChange(e.target.value)}
              onFocus={() => query.length >= 2 && setShowDropdown(true)}
              onBlur={() => setTimeout(() => setShowDropdown(false), 150)}
              placeholder="Chercher une cliente…"
              autoComplete="off"
              className="w-full rounded-full py-3 pl-10 pr-4 text-sm outline-none placeholder:text-[#AEAEB2] min-[900px]:py-4 min-[900px]:pl-12 min-[900px]:text-base"
              style={{ background: "#FFFFFF", border: "1px solid #EBEBED", color: "#1C1C1E" }}
            />
            {loadingSearch && (
              <span className="absolute right-4 top-1/2 -translate-y-1/2 h-4 w-4 animate-spin rounded-full border-2 border-t-transparent" style={{ borderColor: "#EBEBED", borderTopColor: "#5865F2" }} />
            )}
          </div>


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
                  <span className="rounded-full px-2 py-0.5 text-[11px] font-bold" style={{ background: "#EEF0FF", color: "#5865F2" }}>{c.visit_count}v</span>
                </button>
              ))}
            </div>
          )}
          {showDropdown && searchResults.length === 0 && query.length >= 2 && !loadingSearch && (
            <button
              onMouseDown={() => { setShowDropdown(false); setShowNewCustomer(true); }}
              className="absolute top-full left-0 z-40 mt-2 w-full rounded-2xl px-4 py-3 text-left text-sm flex items-center gap-2 transition-colors hover:bg-[#F8F9FA]"
              style={{ background: "#FFFFFF", border: "1px solid #EBEBED", color: "#5865F2" }}
            >
              <Plus className="h-4 w-4 shrink-0" />
              <span>Créer <strong>"{query}"</strong> comme nouveau client</span>
            </button>
          )}
        </div>

        {/* ── Zone milieu ── */}
        <div className="flex flex-col gap-3">

          {loadingCustomer && (
            <div className="flex h-40 items-center justify-center">
              <span className="h-8 w-8 animate-spin rounded-full border-2 border-t-transparent" style={{ borderColor: "#EBEBED", borderTopColor: "#5865F2" }} />
            </div>
          )}

          {!selectedSummary && !loadingCustomer && (
            <div className="flex min-h-[220px] flex-col gap-4">
              {recentCustomers.length > 0 ? (
                <>
                  <p className="text-xs font-bold uppercase tracking-wider" style={{ color: "#AEAEB2" }}>
                    Récentes
                  </p>
                  <motion.div
                    variants={listContainer}
                    initial="hidden"
                    animate="show"
                    className="flex flex-col gap-2"
                  >
                    {recentCustomers.map((rc) => (
                      <motion.button
                        key={rc.id}
                        variants={listItem}
                        onMouseDown={() => selectCustomer(rc.id)}
                        className="flex items-center gap-3 rounded-2xl px-4 py-3 text-left transition-all active:scale-[0.98]"
                        style={{ background: "#FFFFFF", border: "1px solid #EBEBED" }}
                      >
                        <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full text-sm font-bold" style={{ background: "#EEF0FF", color: "#5865F2" }}>
                          {rc.name[0].toUpperCase()}
                        </div>
                        <div className="min-w-0 flex-1">
                          <div className="flex items-center gap-1.5">
                            <p className="truncate text-sm font-semibold" style={{ color: "#1C1C1E" }}>{rc.name}</p>
                            {rc.visitCount >= 8 && (
                              <span className="shrink-0 rounded-full px-1.5 py-0.5 text-[11px] font-bold" style={{ background: "#FFF3E0", color: "#FF9500" }}>PRESTIGE</span>
                            )}
                          </div>
                        </div>
                        <span className="rounded-full px-2 py-0.5 text-[11px] font-bold" style={{ background: "#EEF0FF", color: "#5865F2" }}>{rc.visitCount}v</span>
                      </motion.button>
                    ))}
                  </motion.div>
                </>
              ) : (
                <div className="flex flex-1 flex-col items-center justify-center gap-3 text-center py-8">
                  <p className="text-base font-semibold" style={{ color: "#1C1C1E" }}>
                    {shopType === "grooming" ? "Qui est là ?" : "En attente"}
                  </p>
                  <p className="text-sm" style={{ color: "#AEAEB2" }}>
                    {shopType === "grooming" ? "Tapez le prénom ou scannez la carte" : "Recherchez, scannez sa carte ou son QR"}
                  </p>
                </div>
              )}
            </div>
          )}

          {/* ── Fiche client (grid 2 colonnes) ─── */}
          {selectedSummary && !loadingCustomer && (
            <div className="grid grid-cols-2 gap-3 min-[900px]:gap-4">

              {/* Carte cliente */}
              <div className="seller-card flex flex-col p-4 min-[900px]:p-5">
                <div className="mb-2 flex items-start justify-end min-[900px]:mb-3">
                  <button
                    onClick={() => { setSelectedSummary(null); setQuery(""); setVisitState({ status: "idle" }); }}
                    className="flex h-5 w-5 -mr-1 -mt-1 items-center justify-center rounded-full transition-colors hover:bg-[#F2F2F7]"
                    style={{ color: "#AEAEB2" }}
                  >
                    <X className="h-3.5 w-3.5" />
                  </button>
                </div>
                <div className="flex flex-1 flex-col items-center justify-center gap-2 text-center">
                  <div className="flex h-16 w-16 min-[900px]:h-20 min-[900px]:w-20 items-center justify-center rounded-full text-3xl min-[900px]:text-4xl font-black text-white" style={{ background: "#5865F2" }}>
                    {customerInitial(customer!)}
                  </div>
                  <div className="leading-tight">
                    {customer!.last_name && (
                      <p className="text-lg min-[900px]:text-xl font-black uppercase leading-none" style={{ color: "#1C1C1E" }}>
                        {customer!.last_name}
                      </p>
                    )}
                    <p className="text-sm min-[900px]:text-base font-semibold" style={{ color: "#48484A" }}>
                      {customer!.first_name ?? customer!.email.split("@")[0]}
                    </p>
                  </div>
                  {customer!.unsubscribed_at && (
                    <div className="flex items-center gap-1.5 rounded-2xl px-3 py-1.5" style={{ background: "#FFE5E5", border: "1px solid #FECACA" }}>
                      <MailX className="h-3.5 w-3.5 shrink-0" style={{ color: "#DC2626" }} />
                      <span className="text-xs font-bold" style={{ color: "#DC2626" }}>Désinscrit(e) — pas d'email</span>
                    </div>
                  )}
                </div>
              </div>

              {/* Cadeaux actifs (dark) — ou jauge points */}
              {/* Mode points : solde + catalogue récompenses */}
              {loyaltyMode === "points" && !hasGifts && (
                <div className="flex flex-col rounded-[32px] p-4 min-[900px]:p-5 gap-3" style={{ background: "#0F172A" }}>
                  <div className="flex items-center justify-between">
                    <p className="text-xs font-bold uppercase tracking-wider" style={{ color: "rgba(255,255,255,0.35)" }}>
                      Solde points
                    </p>
                    <span className="text-xl font-black" style={{ color: "#FBBF24" }}>
                      {(() => {
                        const base = customer?.points_balance ?? 0;
                        const preview = spendRange ? Math.floor(parseFloat(spendRange)) : 0;
                        const total = base + (preview > 0 ? preview : 0);
                        return total.toLocaleString("fr-FR");
                      })()} pts
                      {spendRange && Math.floor(parseFloat(spendRange)) > 0 && (
                        <span className="ml-1.5 text-sm font-semibold" style={{ color: "rgba(251,191,36,0.6)" }}>
                          +{Math.floor(parseFloat(spendRange))}
                        </span>
                      )}
                    </span>
                  </div>
                  {loyaltyRewards.length === 0 ? (
                    <p className="text-xs" style={{ color: "rgba(255,255,255,0.3)" }}>Aucune récompense configurée</p>
                  ) : (
                    <div className="flex flex-col gap-2">
                      {loyaltyRewards.map(reward => {
                        const canAfford = (customer?.points_balance ?? 0) >= reward.points_cost;
                        const isConfirming = confirmRedeemRewardId === reward.id;
                        const isRedeeming  = redeemingRewardId === reward.id;
                        return (
                          <div key={reward.id}>
                            {isConfirming ? (
                              <div className="rounded-2xl p-3 space-y-2" style={{ background: "rgba(255,255,255,0.07)", border: "1px solid rgba(255,255,255,0.12)" }}>
                                <p className="text-xs font-bold text-white">{reward.name}</p>
                                <p className="text-xs" style={{ color: "rgba(255,255,255,0.4)" }}>
                                  Utiliser {reward.points_cost} pts — Êtes-vous sûr(e) ?
                                </p>
                                <div className="flex gap-1.5">
                                  <button
                                    onClick={() => setConfirmRedeemRewardId(null)}
                                    className="flex-1 rounded-full py-2 text-xs font-semibold"
                                    style={{ border: "1px solid rgba(255,255,255,0.15)", color: "rgba(255,255,255,0.5)" }}
                                  >
                                    Non
                                  </button>
                                  <button
                                    onClick={() => handleRedeemLoyaltyReward(reward.id)}
                                    disabled={!!isRedeeming}
                                    className="flex-1 rounded-full py-2 text-xs font-black disabled:opacity-50"
                                    style={{ background: "#FBBF24", color: "#0F172A" }}
                                  >
                                    {isRedeeming ? "…" : "Oui, offrir"}
                                  </button>
                                </div>
                              </div>
                            ) : (
                              <button
                                onClick={() => canAfford && setConfirmRedeemRewardId(reward.id)}
                                disabled={!canAfford}
                                className="flex w-full items-center justify-between rounded-2xl px-3 py-2.5 transition-all disabled:opacity-40"
                                style={canAfford
                                  ? { background: "rgba(251,191,36,0.1)", border: "1px solid rgba(251,191,36,0.25)" }
                                  : { background: "rgba(255,255,255,0.04)", border: "1px solid rgba(255,255,255,0.08)" }}
                              >
                                <span className="text-xs font-semibold text-left truncate pr-2" style={{ color: canAfford ? "#FBBF24" : "rgba(255,255,255,0.35)" }}>
                                  {reward.name}
                                </span>
                                <span className="shrink-0 text-xs font-black tabular-nums" style={{ color: canAfford ? "#FBBF24" : "rgba(255,255,255,0.25)" }}>
                                  {reward.points_cost} pts
                                </span>
                              </button>
                            )}
                          </div>
                        );
                      })}
                    </div>
                  )}
                </div>
              )}

              {hasGifts ? (() => {
                const prize = selectedSummary.activeWheelPrize ?? null;
                const prizeExpiry = prize
                  ? new Date(new Date(prize.spun_at).getTime() + 7 * 86_400_000).toLocaleDateString("fr-FR", { day: "numeric", month: "short" })
                  : null;
                return (
                  <div className="flex flex-col rounded-[32px] p-4 min-[900px]:p-5 gap-3" style={{ background: "#0F172A" }}>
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
                          <p className="text-xl font-black leading-snug text-white mb-2">{voucherLabel} !</p>
                          {isConfirmingVoucher ? (
                            <div className="space-y-2">
                              <p className="text-xs" style={{ color: "rgba(255,255,255,0.4)" }}>Confirmer ?</p>
                              <div className="flex gap-1.5">
                                <button onClick={() => setConfirmRedeemId(null)} className="flex-1 rounded-full py-2 text-xs font-semibold" style={{ border: "1px solid rgba(255,255,255,0.15)", color: "rgba(255,255,255,0.5)" }}>Non</button>
                                <button onClick={async () => { setConfirmRedeemId(null); await handleRedeem(voucher.id); }} disabled={!!isRedeemingVoucher} className="flex-1 rounded-full py-2 text-xs font-black text-[#0F172A] disabled:opacity-50" style={{ background: "#FF6B00" }}>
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
                    {selectedSummary.activeVouchers.length > 0 && prize && (
                      <div style={{ height: "1px", background: "rgba(255,255,255,0.08)" }} />
                    )}
                    {prize && (
                      <div>
                        <div className="flex items-center justify-between mb-1">
                          <div className="flex items-center gap-1.5">
                            <Dices className="h-3.5 w-3.5 shrink-0" style={{ color: "#C084FC" }} />
                            <span className="text-xs font-bold uppercase tracking-wider" style={{ color: "#C084FC" }}>Roue Fortune</span>
                          </div>
                          <span className="text-xs" style={{ color: "rgba(192,132,252,0.5)" }}>exp. {prizeExpiry}</span>
                        </div>
                        <p className="text-xl font-black leading-snug text-white mb-2">{prize.prize_label ?? "Lot gagné"}</p>
                        {confirmRedeemPrize ? (
                          <div className="space-y-2">
                            <p className="text-xs" style={{ color: "rgba(255,255,255,0.4)" }}>Confirmer ?</p>
                            <div className="flex gap-1.5">
                              <button onClick={() => setConfirmRedeemPrize(false)} className="flex-1 rounded-full py-2 text-xs font-semibold" style={{ border: "1px solid rgba(255,255,255,0.15)", color: "rgba(255,255,255,0.5)" }}>Non</button>
                              <button onClick={() => handleRedeemPrize(prize.id)} disabled={redeemingPrize} className="flex-1 rounded-full py-2 text-xs font-black disabled:opacity-50" style={{ background: "#9333EA", color: "#FFFFFF" }}>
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
              })() : loyaltyMode !== "points" ? (
                <div className="seller-card flex flex-col p-4 min-[900px]:p-5">
                  <p className="mb-2 text-xs font-bold uppercase tracking-wider" style={{ color: "#AEAEB2" }}>
                    {shopType === "grooming" ? "SÉANCES" : "PASSAGES"}
                  </p>
                  <div className="flex flex-1 flex-col justify-center gap-2 min-[900px]:gap-3">
                    {(() => {
                      const total  = Math.min(rewardThreshold, 10);
                      const filled = rewardThreshold <= 10 ? progress : Math.round((progress / rewardThreshold) * total);
                      const cols   = Math.min(total, 5);
                      return (
                        <>
                          <div style={{ display: "grid", gridTemplateColumns: `repeat(${cols}, 1fr)`, gap: "5px" }}>
                            {Array.from({ length: total }).map((_, i) => (
                              <div key={i}
                                className="aspect-square rounded-full transition-all"
                                style={i < filled
                                  ? { background: "#5865F2", minWidth: "12px", minHeight: "12px" }
                                  : { background: "transparent", border: "2px solid #E5E5EA", minWidth: "12px", minHeight: "12px" }}
                              />
                            ))}
                          </div>
                          <p className="text-xs" style={{ color: "#AEAEB2" }}>
                            <span className="font-black tabular-nums" style={{ color: "#1C1C1E" }}>{progress}</span>
                            {" "}/ {rewardThreshold} {shopType === "grooming" ? `séance${rewardThreshold > 1 ? "s" : ""}` : `passage${rewardThreshold > 1 ? "s" : ""}`}
                            {progress > 0 && rewardThreshold - progress <= 3 && (
                              <span className="ml-1 font-semibold" style={{ color: "#B45309" }}>
                                — encore {rewardThreshold - progress} !
                              </span>
                            )}
                          </p>
                        </>
                      );
                    })()}
                  </div>
                </div>
              ) : null}
            </div>
          )}

        </div>

        {/* ── Zone basse fixe : panier + statut + boutons ──────────────── */}
        {/* Toujours visible, ne scrolle jamais */}
        <div className="shrink-0 flex flex-col gap-3 min-[900px]:gap-4" style={{ paddingBottom: "env(safe-area-inset-bottom, 0px)" }}>

          {/* Animal — toilettage */}
          {shopType === "grooming" && selectedSummary && (
            <div>
              <div className="flex items-center justify-between mb-2">
                <p className="text-xs font-bold uppercase tracking-wider" style={{ color: "#AEAEB2" }}>ANIMAL</p>
                <button
                  onClick={() => { setEditingPet(null); setShowPetForm(true); }}
                  className="flex items-center gap-1 rounded-full px-2.5 py-1 text-xs font-semibold transition-all active:scale-95"
                  style={{ background: "#EEF0FF", color: "#5865F2" }}
                >
                  <Plus className="h-3 w-3" /> Ajouter
                </button>
              </div>
              <div className="flex flex-wrap gap-2">
                {pets.length === 0 && (
                  <span className="text-sm" style={{ color: "#AEAEB2" }}>Aucun animal enregistré</span>
                )}
                {pets.map((pet) => (
                  <div key={pet.id} className="flex items-center gap-1">
                    <button
                      onClick={() => setSelectedPetId(selectedPetId === pet.id ? null : pet.id)}
                      className="rounded-full px-3 py-2.5 text-sm font-semibold transition-all active:scale-95"
                      style={selectedPetId === pet.id
                        ? { background: "#5865F2", color: "#FFFFFF", border: "2px solid #5865F2" }
                        : { background: "transparent", color: "#1C1C1E", border: "2px solid #E5E5EA" }}
                    >
                      {pet.name}{pet.breed ? ` · ${pet.breed}` : ""}
                    </button>
                    <button
                      onClick={() => { setEditingPet(pet); setShowPetForm(true); }}
                      className="flex h-11 w-11 items-center justify-center rounded-full hover:bg-[#F2F2F7] transition-colors"
                      style={{ color: "#8E8E93" }}
                      aria-label={`Modifier ${pet.name}`}
                    >
                      <Pencil className="h-4 w-4" />
                    </button>
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* Notes pro animal — affichées inline à la sélection */}
          {shopType === "grooming" && selectedPetId && (() => {
            const n = pets.find(p => p.id === selectedPetId)?.notes;
            if (!n) return null;
            return (
              <div className="flex items-start gap-2 rounded-2xl px-3 py-2.5" style={{ background: "#FFF9E6", border: "1px solid #FDE68A" }}>
                <AlertCircle className="h-4 w-4 shrink-0 mt-0.5" style={{ color: "#92610A" }} />
                <p className="text-sm font-medium" style={{ color: "#92610A" }}>{n}</p>
              </div>
            );
          })()}

          {/* Récap séance du jour + prochain RDV — toilettage */}
          {shopType === "grooming" && selectedSummary && (() => {
            const appt = todayAppointments.find(a => a.customer_id === selectedSummary.customer.id);
            return (
              <div className="space-y-2">
                {appt && (
                  <div className="rounded-2xl px-4 py-3 flex items-center gap-3" style={{ background: "#F8F9FA", border: "1px solid #EBEBED" }}>
                    <CalendarDays className="h-4 w-4 shrink-0" style={{ color: "#5865F2" }} />
                    <div className="min-w-0 flex-1">
                      <p className="text-xs font-bold truncate" style={{ color: "#1C1C1E" }}>
                        {appt.pet?.name ?? "Animal"}{appt.service ? ` · ${appt.service === "toilettage_complet" ? "Toilettage complet" : appt.service === "bain_coupe" ? "Bain + Coupe" : appt.service === "bain_seul" ? "Bain seul" : appt.service === "coupe_seule" ? "Coupe seule" : appt.service === "griffes" ? "Coupe griffes" : "Prestation"}` : ""}
                      </p>
                      <p className="text-xs" style={{ color: "#8E8E93" }}>
                        {new Date(appt.starts_at).toLocaleTimeString("fr-FR", { hour: "2-digit", minute: "2-digit" })}
                        {appt.customer?.first_name ? ` · ${appt.customer.first_name}` : ""}
                      </p>
                    </div>
                  </div>
                )}
                <button
                  onClick={() => {
                    if (typeof sessionStorage !== "undefined") {
                      sessionStorage.setItem("agenda_prefill", JSON.stringify({
                        customerId: selectedSummary.customer.id,
                        customerName: formatCustomerName(selectedSummary.customer),
                        petId: selectedPetId ?? null,
                        petName: selectedPetId ? pets.find(p => p.id === selectedPetId)?.name ?? null : null,
                      }));
                    }
                    router.push("/admin/agenda");
                  }}
                  className="flex w-full items-center justify-center gap-2 rounded-2xl py-3 font-semibold text-sm transition-all active:scale-[0.98]"
                  style={{ background: "#EEF0FF", color: "#5865F2", border: "1px solid #C7CCFC" }}
                >
                  <CalendarDays className="h-4 w-4" />
                  {(() => {
                    const apptCheck = todayAppointments.find(a => a.customer_id === selectedSummary.customer.id);
                    if (apptCheck && apptCheck.status === "scheduled") {
                      const time = new Date(apptCheck.starts_at).toLocaleTimeString("fr-FR", { hour: "2-digit", minute: "2-digit" });
                      return `RDV à ${time} — voir l'agenda`;
                    }
                    return selectedPetId ? `Planifier un RDV pour ${pets.find(p => p.id === selectedPetId)?.name ?? ""}` : "Planifier un rendez-vous";
                  })()}
                </button>
              </div>
            );
          })()}

          {/* Montant du panier — retail + mode manuel uniquement */}
          {selectedSummary && shopType !== "grooming" && !hasPosConnection && (
            <div className="space-y-2">
              <p className="text-xs font-bold uppercase tracking-wider" style={{ color: "#AEAEB2" }}>
                Montant de la vente
              </p>
              <div className="relative">
                <input
                  type="number"
                  min={0}
                  step={0.01}
                  value={spendRange ?? ""}
                  onChange={e => setSpendRange(e.target.value || null)}
                  placeholder="0"
                  className="w-full rounded-2xl py-3 pl-4 pr-10 text-base font-bold outline-none border-2 transition-colors"
                  style={{
                    background: spendRange ? "#1C1C1E" : "transparent",
                    color: spendRange ? "#FFFFFF" : "#1C1C1E",
                    borderColor: "#1C1C1E",
                  }}
                />
                <span className="absolute right-4 top-1/2 -translate-y-1/2 text-base font-bold pointer-events-none"
                  style={{ color: spendRange ? "#FFFFFF" : "#AEAEB2" }}>
                  €
                </span>
              </div>
            </div>
          )}

          {/* Messages de statut */}
          <div role="status" aria-live="polite" aria-atomic="true">
          {visitState.status === "success" && !visitState.isReward && (
            <div className="rounded-2xl px-4 py-3.5" style={{ background: "#E8FAF0", border: "1px solid #BBF7D0" }}>
              <div className="flex items-center gap-3">
                <Check className="h-5 w-5 shrink-0" style={{ color: "#34C759" }} />
                <div className="flex-1 min-w-0">
                  <p className="text-sm min-[900px]:text-base font-bold" style={{ color: "#15803D" }}>
                    {shopType === "grooming"
                      ? (successPetName ? `Séance de ${successPetName} enregistrée` : "Séance enregistrée")
                      : "Passage enregistré"}
                  </p>
                  <p className="text-xs min-[900px]:text-sm" style={{ color: "#34C759" }}>
                    {visitState.visitCount} {shopType === "grooming" ? "séances" : "visites"}
                    {(() => {
                      const rem = rewardThreshold - (visitState.visitCount % rewardThreshold);
                      if (visitState.visitCount % rewardThreshold !== 0 && rem <= rewardThreshold) {
                        return ` · encore ${rem} pour la récompense`;
                      }
                      return "";
                    })()}
                  </p>
                </div>
                {undoSecsLeft > 0 && undoVisitId && (
                  <button
                    onClick={async () => {
                      await fetch(`/api/visits/${undoVisitId}`, { method: "DELETE" });
                      setUndoVisitId(null);
                      setUndoSecsLeft(0);
                      setSelectedSummary(prev => prev ? { ...prev, customer: { ...prev.customer, visit_count: visitState.visitCount - 1 } } : prev);
                      setVisitState({ status: "idle" });
                    }}
                    className="shrink-0 rounded-full px-4 py-2.5 text-sm font-bold transition-all active:scale-95"
                    style={{ background: "rgba(255,255,255,0.7)", color: "#15803D", border: "1px solid #BBF7D0" }}
                  >
                    Annuler ({undoSecsLeft}s)
                  </button>
                )}
              </div>
            </div>
          )}

          {visitState.status === "requiresConfirmation" && (
            <div className="rounded-2xl px-4 py-4 space-y-3" style={{ background: "#FFF9E6", border: "1px solid #FDE68A" }}>
              <div className="flex items-start gap-2">
                <AlertCircle className="h-5 w-5 shrink-0 mt-0.5" style={{ color: "#FF9500" }} />
                <div>
                  <p className="text-sm font-bold" style={{ color: "#92610A" }}>Passage déjà enregistré il y a {visitState.minutesAgo} min</p>
                  <p className="text-xs mt-0.5" style={{ color: "#B45309" }}>Double scan ? Confirmez uniquement si c'est bien une nouvelle visite.</p>
                </div>
              </div>
              <div className="flex gap-2">
                <button onClick={() => setVisitState({ status: "idle" })} className="flex-1 rounded-full py-2.5 text-sm font-medium" style={{ background: "#FAFAFA", border: "1px solid #E5E5EA", color: "#8E8E93" }}>Annuler</button>
                <button onClick={() => handleAddVisit(true)} disabled={isPending} className="flex-1 rounded-full py-2.5 text-sm font-bold disabled:opacity-60" style={{ background: "#FDE68A", border: "1px solid #F59E0B", color: "#92610A" }}>
                  {isPending ? "…" : "Oui, nouvelle visite"}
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
          </div>

          {/* Boutons d'action principaux */}
          <div className="flex items-center gap-3">
            <button
              onClick={() => setShowNewCustomer(true)}
              className="flex h-16 min-[900px]:h-20 shrink-0 items-center justify-center gap-2 rounded-[20px] px-4 min-[900px]:px-6 transition-all active:scale-90"
              style={{ background: "#FFFFFF", border: "1px solid #EBEBED" }}
              aria-label="Créer un compte de fidélité"
            >
              <Plus className="h-5 w-5 min-[900px]:h-6 min-[900px]:w-6" style={{ color: "#8E8E93" }} />
              <span className="min-[900px]:hidden text-sm font-semibold" style={{ color: "#8E8E93" }}>Nouveau</span>
              <span className="hidden min-[900px]:inline text-base font-semibold" style={{ color: "#8E8E93" }}>Créer un compte</span>
            </button>

            {pendingCount > 0 && shopType !== "grooming" && (
              <button
                onClick={openBatchModal}
                className="flex h-16 min-[900px]:h-20 shrink-0 items-center justify-center gap-1.5 rounded-[20px] px-3 min-[900px]:px-4 transition-all active:scale-90"
                style={{ background: "#FFF9E6", border: "1px solid #FDE68A" }}
                aria-label={`${pendingCount} catégorie${pendingCount > 1 ? "s" : ""} en attente`}
              >
                <Tag className="h-4 w-4 min-[900px]:h-5 min-[900px]:w-5" style={{ color: "#92610A" }} />
                <span className="text-sm font-black" style={{ color: "#92610A" }}>{pendingCount}</span>
              </button>
            )}

            <button
              onClick={() => handleAddVisit()}
              disabled={!canRecord || isPending}
              className="flex h-16 min-[900px]:h-20 flex-1 items-center justify-between rounded-[20px] px-5 min-[900px]:px-6 transition-all active:scale-[0.97]"
              style={canRecord && !isPending
                ? { background: "#16A34A", color: "#FFFFFF" }
                : { background: "#F2F2F7", color: "#AEAEB2", border: "1px solid #EBEBED", opacity: 0.55, cursor: "not-allowed" }}
            >
              <span className="font-black text-base min-[900px]:text-lg">
                {isPending ? "Enregistrement…" : (
                  <>
                    <span className="hidden min-[900px]:inline">{shopType === "grooming" ? "VALIDER LA SÉANCE" : "VALIDER LA VISITE"}</span>
                    <span className="min-[900px]:hidden">{shopType === "grooming" ? "+1 SÉANCE" : "+1 PASSAGE"}</span>
                  </>
                )}
              </span>
              <div className="flex h-9 w-9 min-[900px]:h-11 min-[900px]:w-11 items-center justify-center rounded-full" style={{ background: canRecord && !isPending ? "rgba(255,255,255,0.25)" : "#E5E5EA" }}>
                {isPending
                  ? <span className="h-4 w-4 animate-spin rounded-full border-2 border-t-transparent" style={{ borderColor: "rgba(255,255,255,0.3)", borderTopColor: "#FFFFFF" }} />
                  : <Plus className="h-5 w-5 min-[900px]:h-6 min-[900px]:w-6" style={{ color: canRecord ? "#FFFFFF" : "#AEAEB2" }} />
                }
              </div>
            </button>
          </div>
        </div>

        </>)}
        </div>{/* fin contenu zoomable */}
      </div>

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

        {shopType === "grooming" ? (<>
          {/* Header — planning du jour */}
          <div className="flex items-center justify-between px-6 py-4 shrink-0" style={{ borderBottom: "1px solid #F2F2F7" }}>
            <div className="flex items-center gap-2">
              <CalendarDays className="h-4 w-4" style={{ color: "#5865F2" }} />
              <span className="text-sm font-bold" style={{ color: "#1C1C1E" }}>Planning du jour</span>
            </div>
            <Link href="/admin/agenda" className="text-xs font-medium underline underline-offset-2" style={{ color: "#5865F2" }}>
              Voir tout
            </Link>
          </div>

          {/* Liste des RDV */}
          <div className="flex-1 overflow-y-auto py-3 px-4 space-y-2">
            {loadingTodayAppts && (
              <div className="flex items-center justify-center py-10">
                <span className="h-6 w-6 animate-spin rounded-full border-2 border-t-transparent" style={{ borderColor: "#EBEBED", borderTopColor: "#5865F2" }} />
              </div>
            )}
            {!loadingTodayAppts && todayAppointments.length === 0 && (
              <div className="flex flex-col items-center justify-center py-10 gap-2">
                <CalendarDays className="h-8 w-8" style={{ color: "#EBEBED" }} />
                <p className="text-sm" style={{ color: "#AEAEB2" }}>Aucun rendez-vous aujourd'hui</p>
              </div>
            )}
            {!loadingTodayAppts && todayAppointments.map((appt) => {
              const time = new Date(appt.starts_at).toLocaleTimeString("fr-FR", { hour: "2-digit", minute: "2-digit" });
              const isDone = appt.status === "completed";
              const isCancelled = appt.status === "cancelled" || appt.status === "no_show";
              const clientName = appt.customer
                ? `${appt.customer.first_name ?? ""} ${appt.customer.last_name ?? ""}`.trim()
                : "Client inconnu";
              return (
                <button
                  key={appt.id}
                  onClick={() => appt.customer_id && selectCustomer(appt.customer_id)}
                  className="w-full text-left rounded-2xl px-4 py-3 transition-all active:scale-[0.98]"
                  aria-label={`RDV ${time} · ${appt.pet ? appt.pet.name : clientName}${isDone ? " — terminé" : isCancelled ? " — annulé" : ""}`}
                  style={{
                    background: isDone ? "#F8F9FA" : "#FFFFFF",
                    border: "1px solid #EBEBED",
                    opacity: isCancelled ? 0.5 : 1,
                  }}
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-sm font-black tabular-nums" style={{ color: isDone ? "#AEAEB2" : "#5865F2" }}>{time}</span>
                    <span
                      className="rounded-full px-2 py-0.5 text-xs font-semibold"
                      style={isDone
                        ? { background: "#F2F2F7", color: "#AEAEB2" }
                        : isCancelled
                          ? { background: "#FFE5E5", color: "#DC2626" }
                          : { background: "#EEF0FF", color: "#5865F2" }}
                    >
                      {isDone ? "Terminé" : isCancelled ? "Annulé" : "Prévu"}
                    </span>
                  </div>
                  <p className="mt-0.5 text-sm font-semibold truncate" style={{ color: isDone ? "#8E8E93" : "#1C1C1E" }}>
                    {appt.pet ? appt.pet.name : clientName}
                  </p>
                  {appt.pet && (
                    <p className="text-xs truncate" style={{ color: "#AEAEB2" }}>{clientName}</p>
                  )}
                </button>
              );
            })}
          </div>
        </>) : (<>
          {/* Header — QR scan */}
          <div className="flex items-center justify-between px-6 py-4 shrink-0" style={{ borderBottom: "1px solid #F2F2F7" }}>
            <div className="flex items-center gap-2">
              <QrCode className="h-4 w-4" style={{ color: "#5865F2" }} />
              <span className="text-sm font-bold" style={{ color: "#1C1C1E" }}>Scan cliente</span>
            </div>
            {tabletQRStatus === "claimed" ? (
              <span className="rounded-full px-2 py-0.5 text-xs font-bold" style={{ background: "#E8FAF0", color: "#15803D" }}>
                Scanné ✓
              </span>
            ) : tabletQRStatus === "ready" ? (
              <span className="rounded-full px-2 py-0.5 text-xs font-medium" style={{ background: "#EEF0FF", color: "#5865F2" }}>
                En attente
              </span>
            ) : (
              <span className="rounded-full px-2 py-0.5 text-xs font-medium" style={{ background: "#F2F2F7", color: "#AEAEB2" }}>
                Génération…
              </span>
            )}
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
                <button
                  onClick={() => tabletQRInitRef.current()}
                  className="rounded-full px-4 py-2 text-xs font-semibold transition-all active:scale-95"
                  style={{ background: "#EEF0FF", color: "#5865F2", border: "1px solid #C7CCFC" }}
                >
                  Renouveler maintenant
                </button>
              </div>
            )}
          </div>
        </>)}

        {/* Footer — vendeur(euse) + déconnexion (commun) */}
        <div className="shrink-0 px-6 py-4 flex items-center justify-between" style={{ borderTop: "1px solid #F2F2F7" }}>
          {sellerName ? (
            <div className="flex items-center gap-2">
              <div className="flex h-7 w-7 items-center justify-center rounded-full text-xs font-black" style={{ background: "#EEF0FF", color: "#5865F2" }}>
                {sellerName[0].toUpperCase()}
              </div>
              <div>
                <p className="text-xs font-semibold leading-none" style={{ color: "#1C1C1E" }}>{sellerName}</p>
                <p className="text-xs" style={{ color: "#AEAEB2" }}>{shopType === "grooming" ? "Toiletteur(euse)" : "Vendeur(euse)"}</p>
              </div>
            </div>
          ) : (
            <div />
          )}
          <div className="flex items-center gap-3">
            <button
              onClick={() => {
                sessionStorage.removeItem("seller_name");
                sessionStorage.removeItem("seller_location");
                router.push("/seller-select");
              }}
              className="text-xs font-medium underline underline-offset-2"
              style={{ color: "#5865F2" }}
            >
              Changer
            </button>
            <button
              onClick={async () => {
                sessionStorage.removeItem("seller_name");
                sessionStorage.removeItem("seller_last_activity");
                await fetch("/api/auth/logout", { method: "POST" });
                router.push("/login");
              }}
              className="text-xs font-medium underline underline-offset-2"
              style={{ color: "#AEAEB2" }}
            >
              Déconnexion
            </button>
          </div>
        </div>
      </div>

      {/* ── Modal proposer récompense ─────────────────────────────────────── */}
      {showProposeModal && selectedSummary && (
        <div className="fixed inset-0 z-50 flex items-end justify-center bg-black/40" onClick={() => !proposePending && setShowProposeModal(false)}>
          <div className="w-full max-w-lg space-y-4 rounded-t-[32px] p-6 pb-10" style={{ background: "#FFFFFF", border: "1px solid #EBEBED" }} onClick={(e) => e.stopPropagation()} aria-modal="true" onTouchStart={(e) => { (e.currentTarget as any)._swipeY = e.touches[0].clientY; }} onTouchMove={(e) => { const delta = e.touches[0].clientY - ((e.currentTarget as any)._swipeY ?? 0); if (delta > 80 && !proposePending) setShowProposeModal(false); }}>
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
                <textarea autoFocus value={proposeNote} onChange={(e) => setProposeNote(e.target.value)} placeholder="Pourquoi mérite-t-elle une récompense ? (optionnel)" rows={3} className="w-full resize-none rounded-2xl px-4 py-3 text-sm outline-none placeholder:text-[#AEAEB2]" style={{ background: "#F8F9FA", border: "1px solid #EBEBED", color: "#1C1C1E" }} />
                <button onClick={handlePropose} disabled={proposePending} className="w-full rounded-full py-4 text-base font-bold transition-all disabled:opacity-60" style={{ background: "#5865F2", color: "#FFFFFF" }}>
                  {proposePending ? "Envoi…" : "Envoyer la demande"}
                </button>
              </>
            )}
          </div>
        </div>
      )}

      {showNewCustomer && (
        <NewCustomerModal
          shopId={shopId}
          initialFirstName={query.trim().split(/\s+/)[0] || undefined}
          onClose={() => setShowNewCustomer(false)}
          onCreated={(id) => {
            setShowNewCustomer(false);
            selectCustomer(id);
            if (shopType === "grooming") { setNewPetCustomerId(id); setShowNewPet(true); }
          }}
        />
      )}

      {showNewPet && newPetCustomerId && (
        <NewPetModal
          customerId={newPetCustomerId}
          onClose={() => { setShowNewPet(false); setNewPetCustomerId(null); }}
          onCreated={(pet) => {
            setPets(prev => [...prev, pet]);
            setSelectedPetId(pet.id);
            setShowNewPet(false);
            setNewPetCustomerId(null);
          }}
        />
      )}

      {showPetForm && selectedSummary && (
        <PetFormModal
          customerId={selectedSummary.customer.id}
          pet={editingPet}
          onClose={() => { setShowPetForm(false); setEditingPet(null); }}
          onSaved={(pet) => {
            setPets(prev => {
              const idx = prev.findIndex(p => p.id === pet.id);
              if (idx >= 0) { const next = [...prev]; next[idx] = pet; return next; }
              return [...prev, pet];
            });
            setSelectedPetId(pet.id);
            setShowPetForm(false);
            setEditingPet(null);
          }}
        />
      )}



      {/* ── Modal catégories en attente ───────────────────────────────────── */}
      {showBatchTagModal && (
        <div className="fixed inset-0 z-50 flex items-end justify-center bg-black/40" onClick={() => setShowBatchTagModal(false)}>
          <div
            className="w-full max-w-lg space-y-4 rounded-t-[32px] p-6 pb-10"
            style={{ background: "#FFFFFF", border: "1px solid #EBEBED" }}
            onClick={(e) => e.stopPropagation()}
            aria-modal="true"
            onTouchStart={(e) => { (e.currentTarget as any)._swipeY = e.touches[0].clientY; }}
            onTouchMove={(e) => { const delta = e.touches[0].clientY - ((e.currentTarget as any)._swipeY ?? 0); if (delta > 80) setShowBatchTagModal(false); }}
          >
            <div className="mx-auto h-1 w-10 rounded-full" style={{ background: "#E5E5EA" }} />
            <div className="flex items-center justify-between pt-1">
              <h2 className="text-base font-bold" style={{ color: "#1C1C1E" }}>
                Catégories en attente
                {batchItems.length > 0 && (
                  <span className="ml-2 rounded-full px-2 py-0.5 text-xs font-bold" style={{ background: "#FFF9E6", color: "#92610A" }}>
                    {batchItems.length}
                  </span>
                )}
              </h2>
              <button onClick={() => setShowBatchTagModal(false)} className="flex h-8 w-8 items-center justify-center rounded-full hover:bg-[#F8F9FA]" style={{ color: "#8E8E93" }}>
                <X className="h-4 w-4" />
              </button>
            </div>

            {batchItems.length === 0 ? (
              <div className="py-6 text-center">
                <Check className="mx-auto h-8 w-8 mb-2" style={{ color: "#34C759" }} />
                <p className="text-sm font-medium" style={{ color: "#15803D" }}>Tout est à jour !</p>
              </div>
            ) : (
              <>
                <div>
                  <p className="text-sm font-semibold" style={{ color: "#1C1C1E" }}>{batchItems[0].customerName}</p>
                  <p className="text-xs" style={{ color: "#AEAEB2" }}>
                    {batchItems[0].visitCount} visite{batchItems[0].visitCount > 1 ? "s" : ""} · {new Date(batchItems[0].createdAt).toLocaleTimeString("fr-FR", { hour: "2-digit", minute: "2-digit" })}
                  </p>
                </div>

                <div className="flex flex-col gap-2">
                  <div className="flex flex-wrap gap-2">
                    {tagTree.map(({ parent, children }) => {
                      const hasChildren = children.length > 0;
                      const isExpanded  = batchExpandedParent === parent;
                      const hasSel      = batchTags.some((t) => t === parent || t.startsWith(`${parent} > `));
                      return (
                        <button key={parent}
                          onClick={() => {
                            if (hasChildren) {
                              setBatchExpandedParent(isExpanded ? null : parent);
                              setBatchExpandedChild(null);
                            } else {
                              setBatchTags((prev) => prev.includes(parent) ? prev.filter((t) => t !== parent) : [...prev, parent]);
                            }
                          }}
                          className="rounded-full px-4 py-2.5 text-sm font-semibold transition-all active:scale-95"
                          style={hasSel
                            ? { background: "#5865F2", color: "#FFFFFF", border: "2px solid #5865F2" }
                            : isExpanded
                              ? { background: "#EEF0FF", color: "#5865F2", border: "2px solid #5865F2" }
                              : { background: "transparent", color: "#1C1C1E", border: "2px solid #E5E5EA" }}
                        >
                          {parent}{hasChildren ? (isExpanded ? " ▲" : " ▼") : ""}
                        </button>
                      );
                    })}
                  </div>

                  {batchExpandedParent && (() => {
                    const node = tagTree.find((n) => n.parent === batchExpandedParent);
                    if (!node || node.children.length === 0) return null;
                    return (
                      <div className="flex flex-col gap-2 pl-3 pr-2 py-2 rounded-2xl" style={{ borderLeft: "2px solid #5865F2", background: "#F5F6FF" }}>
                        <div className="flex flex-wrap gap-2">
                          {node.children.map(({ name: child, grandchildren }) => {
                            const hasGc       = grandchildren.length > 0;
                            const isExpandedC = batchExpandedChild === child;
                            const childTag    = `${batchExpandedParent} > ${child}`;
                            const hasSel      = batchTags.some((t) => t === childTag || t.startsWith(`${childTag} > `));
                            return (
                              <button key={child}
                                onClick={() => {
                                  if (hasGc) {
                                    setBatchExpandedChild(isExpandedC ? null : child);
                                  } else {
                                    setBatchTags((prev) => prev.includes(childTag) ? prev.filter((t) => t !== childTag) : [...prev, childTag]);
                                  }
                                }}
                                className="rounded-full px-3.5 py-2 text-sm font-semibold transition-all active:scale-95"
                                style={hasSel
                                  ? { background: "#5865F2", color: "#FFFFFF", border: "2px solid #5865F2" }
                                  : isExpandedC
                                    ? { background: "#EEF0FF", color: "#5865F2", border: "2px solid #5865F2" }
                                    : { background: "transparent", color: "#48484A", border: "2px solid #E5E5EA" }}
                              >
                                {child}{hasGc ? (isExpandedC ? " ▲" : " ▼") : ""}
                              </button>
                            );
                          })}
                        </div>

                        {batchExpandedChild && (() => {
                          const childNode = node.children.find((c) => c.name === batchExpandedChild);
                          if (!childNode || childNode.grandchildren.length === 0) return null;
                          return (
                            <div className="flex flex-wrap gap-2 pl-3" style={{ borderLeft: "2px solid rgba(88,101,242,0.35)" }}>
                              {childNode.grandchildren.map((gc) => {
                                const gcTag  = `${batchExpandedParent} > ${batchExpandedChild} > ${gc}`;
                                const active = batchTags.includes(gcTag);
                                return (
                                  <button key={gc}
                                    onClick={() => setBatchTags((prev) => prev.includes(gcTag) ? prev.filter((t) => t !== gcTag) : [...prev, gcTag])}
                                    className="rounded-full px-3 py-1.5 text-xs font-semibold transition-all active:scale-95"
                                    style={active
                                      ? { background: "#5865F2", color: "#FFFFFF", border: "2px solid #5865F2" }
                                      : { background: "transparent", color: "#48484A", border: "2px solid #E5E5EA" }}
                                  >
                                    {gc}
                                  </button>
                                );
                              })}
                            </div>
                          );
                        })()}
                      </div>
                    );
                  })()}
                </div>

                <div className="flex gap-3">
                  <button
                    onClick={() => processCurrentBatchItem(null)}
                    className="flex-1 rounded-full py-3.5 text-sm font-medium transition-all active:scale-95"
                    style={{ background: "#F2F2F7", color: "#8E8E93" }}
                  >
                    Ignorer
                  </button>
                  <button
                    onClick={() => processCurrentBatchItem(batchTags)}
                    className="flex-1 rounded-full py-3.5 text-sm font-bold transition-all active:scale-95"
                    style={{ background: "#5865F2", color: "#FFFFFF" }}
                  >
                    Valider
                  </button>
                </div>

                {batchItems.length > 1 && (
                  <p className="text-center text-xs" style={{ color: "#AEAEB2" }}>
                    1 / {batchItems.length}
                  </p>
                )}
              </>
            )}
          </div>
        </div>
      )}
    </motion.div>
  );
}
