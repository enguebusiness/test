"use client";

import { useState, useTransition, useRef, useCallback, useEffect } from "react";
import { Search, Plus, X, Check, AlertCircle, Sparkles, Gift, MailX, QrCode, Dices, Tag, CalendarDays, Pencil } from "lucide-react";
import Link from "next/link";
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

const VALUE_TIER_MAP = [
  { min: 3.5, label: "Diamant", color: "#005DB2", bg: "#E5F0FC", border: "#A8CBF0" },
  { min: 2.5, label: "Or",      color: "#92610A", bg: "#FFF9E6", border: "#FDE68A" },
  { min: 1.5, label: "Argent",  color: "#6E6E73", bg: "#F2F2F7", border: "#C7C7CC" },
  { min: 0,   label: "Bronze",  color: "#A0522D", bg: "#FEF3E8", border: "#F3C99A" },
] as const;

function getValueTier(score: number) {
  return VALUE_TIER_MAP.find((t) => score >= t.min) ?? VALUE_TIER_MAP[VALUE_TIER_MAP.length - 1];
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

const GROOMING_NEEDS: { value: string; label: string }[] = [
  { value: "noeuds",         label: "Nœuds / matages"     },
  { value: "coussinets_secs", label: "Coussinets secs"     },
  { value: "odeur",          label: "Mauvaise odeur"       },
  { value: "oreilles",       label: "Oreilles encrassées"  },
  { value: "tartre",         label: "Tartre / dents"       },
  { value: "puces_tiques",   label: "Puces / tiques"       },
];

interface TodayAppointment {
  id: string;
  customer_id: string | null;
  starts_at: string;
  status: string;
  service: string | null;
  customer: { first_name: string | null; last_name: string | null } | null;
  pet: { name: string; breed: string | null } | null;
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
      <div className="w-full max-w-lg space-y-4 rounded-t-[32px] p-6 pb-10" style={{ background: "#FFFFFF", border: "1px solid #EBEBED" }} onClick={(e) => e.stopPropagation()}>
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
      <div className="w-full max-w-lg rounded-t-[32px] overflow-hidden" style={{ background: "#FFFFFF" }} onClick={(e) => e.stopPropagation()}>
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
            <p className="text-xs font-semibold mb-1.5" style={{ color: "#8E8E93" }}>Date d'anniversaire 🎂</p>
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

export function SellerSpeedBoard({ shopId, visitTags = [], rewardThreshold = 10, shopType = "retail" }: SellerSpeedBoardProps) {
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

  // ── Grooming mode ─────────────────────────────────────────────────────────
  const [pets, setPets]                             = useState<Pet[]>([]);
  const [selectedPetId, setSelectedPetId]           = useState<string | null>(null);
  const [observedNeeds, setObservedNeeds]           = useState<string[]>([]);
  const [suggestedProducts, setSuggestedProducts]   = useState<Product[]>([]);
  const [showSuggestions, setShowSuggestions]       = useState(false);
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
    setSelectedPetId(null); setObservedNeeds([]); setPets([]); setSuggestedProducts([]); setShowSuggestions(false);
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
        if (selectedPetId)          body.petId         = selectedPetId;
        if (observedNeeds.length)   body.observedNeeds = observedNeeds;
      }
      const res = await fetch("/api/visits", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(body),
      });
      const data = await res.json();
      if (!res.ok) { setVisitState({ status: "error", message: data.error ?? "Erreur" }); return; }
      if (data.requiresConfirmation) { setVisitState({ status: "requiresConfirmation", minutesAgo: data.minutesAgo ?? 0 }); return; }
      if (navigator.vibrate) navigator.vibrate(200);
      const newVisitId  = data.visitId as string;
      const newCount    = data.visitCount as number;
      const newIsReward = data.isReward as boolean;
      setSpendRange(null);
      setSelectedTags([]);
      setExpandedTagParent(null);
      setExpandedTagChild(null);
      setSelectedSummary((prev) => prev ? { ...prev, customer: { ...prev.customer, visit_count: newCount } } : prev);

      // Capture nom animal pour le message de succès
      if (shopType === "grooming") {
        const petName = pets.find((p) => p.id === selectedPetId)?.name ?? null;
        setSuccessPetName(petName);
      }

      // Suggestions produits (grooming seulement)
      if (shopType === "grooming" && observedNeeds.length > 0) {
        try {
          const pr = await fetch("/api/products");
          if (pr.ok) {
            const allProducts: Product[] = await pr.json();
            const matched = allProducts.filter(
              (p) => p.active !== false && p.trigger_needs?.some((n) => observedNeeds.includes(n))
            );
            if (matched.length > 0) { setSuggestedProducts(matched); setShowSuggestions(true); }
          }
        } catch { /* silently ignore */ }
        setObservedNeeds([]);
        setSelectedPetId(null);
      }

      if (tagTree.length > 0) {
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

  // Init badge depuis localStorage
  useEffect(() => {
    try {
      const key = `recurrence_pending_tags_${shopId}`;
      const stored: PendingTagItem[] = JSON.parse(localStorage.getItem(key) ?? "[]");
      setPendingCount(Array.isArray(stored) ? stored.length : 0);
    } catch { /* */ }
  }, [shopId]);

  // Fermer le profil 2.5s après une visite réussie (non-récompense, sans catégories)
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
          style={{ background: "linear-gradient(90deg, #22C55E, #16A34A)" }}
        >
          APPLIQUER LA REMISE
        </button>
        <button onClick={() => selectCustomer(selectedSummary!.customer.id)} className="text-sm underline underline-offset-4" style={{ color: "#B45309" }}>
          Continuer sans appliquer
        </button>
      </div>
    );
  }

  return (
    <div className="flex h-full flex-col gap-3 min-[900px]:flex-row min-[900px]:gap-5 min-[900px]:p-5" style={{ background: "inherit" }}>

      {/* ══════════════════════ LEFT PANEL ══════════════════════════════════ */}
      <div ref={leftPanelRef} className="flex flex-col gap-3 overflow-y-auto min-[900px]:flex-1 min-[900px]:overflow-hidden">
        <div ref={leftContentRef} className="flex flex-col gap-3 w-full min-[900px]:shrink-0" style={{ transformOrigin: "top left" }}>

        {visitState.status === "tagging" ? (
          /* ── Écran de catégorisation ─────────────────────────────────── */
          <div className="flex flex-col gap-4 min-[900px]:h-full">
            <div className="flex items-start justify-between">
              <div>
                <p className="text-[9px] min-[900px]:text-[11px] font-bold uppercase tracking-wider" style={{ color: "#AEAEB2" }}>
                  Catégories d'article à définir
                </p>
                <p className="mt-0.5 text-sm min-[900px]:text-base font-semibold" style={{ color: "#1C1C1E" }}>
                  {customer ? formatCustomerName(customer) : ""} · {visitState.visitCount} visite{visitState.visitCount > 1 ? "s" : ""}
                </p>
              </div>
              {visitState.isReward && (
                <span className="inline-flex items-center gap-1 rounded-full px-2.5 py-1 text-[10px] font-bold" style={{ background: "#FFF9E6", color: "#92610A", border: "1px solid #FDE68A" }}>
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
                    <div className="flex flex-col gap-2 pl-3" style={{ borderLeft: "2px solid #5865F2" }}>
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
            ) : (
              <p className="text-sm" style={{ color: "#AEAEB2" }}>Aucune catégorie configurée.</p>
            )}

            <div className="mt-auto flex gap-3 pt-2">
              <button
                onClick={handleDeferTags}
                className="flex-1 rounded-full py-3.5 min-[900px]:py-4 text-sm min-[900px]:text-base font-semibold transition-all active:scale-95"
                style={{ background: "#F2F2F7", color: "#8E8E93" }}
              >
                Mettre en attente
              </button>
              <button
                onClick={handleSaveTags}
                className="flex-1 rounded-full py-3.5 min-[900px]:py-4 text-sm min-[900px]:text-base font-bold transition-all active:scale-95"
                style={{ background: "#5865F2", color: "#FFFFFF" }}
              >
                Valider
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

        {/* ── Zone milieu ── */}
        <div className="flex flex-col gap-3">

          {loadingCustomer && (
            <div className="flex h-40 items-center justify-center">
              <span className="h-8 w-8 animate-spin rounded-full border-2 border-t-transparent" style={{ borderColor: "#EBEBED", borderTopColor: "#5865F2" }} />
            </div>
          )}

          {!selectedSummary && !loadingCustomer && (
            <div className="flex min-h-[240px] flex-col items-center justify-center gap-5 text-center">
              <div className="flex h-24 w-24 min-[900px]:h-32 min-[900px]:w-32 items-center justify-center rounded-[32px]" style={{ background: "#FFFFFF", border: "1px solid #EBEBED" }}>
                {shopType === "grooming"
                  ? <span className="text-5xl min-[900px]:text-6xl">🐾</span>
                  : <Search className="h-10 w-10 min-[900px]:h-14 min-[900px]:w-14" style={{ color: "#5865F2" }} />}
              </div>
              <div className="space-y-2">
                <p className="text-base font-semibold min-[900px]:text-2xl" style={{ color: "#1C1C1E" }}>
                  {shopType === "grooming" ? "Qui est là ?" : "En attente d'une cliente"}
                </p>
                <p className="text-sm min-[900px]:text-lg" style={{ color: "#AEAEB2" }}>
                  {shopType === "grooming" ? "Tapez le prénom ou l'email" : "Recherchez, scannez sa carte ou son QR"}
                </p>
              </div>
            </div>
          )}

          {/* ── Fiche client (grid 2 colonnes) ─── */}
          {selectedSummary && !loadingCustomer && (
            <div className="grid grid-cols-2 gap-3 min-[900px]:gap-4">

              {/* Carte cliente */}
              <div className="seller-card flex flex-col p-4 min-[900px]:p-5">
                <div className="mb-2 flex items-start justify-between min-[900px]:mb-3">
                  <p className="text-[9px] font-bold uppercase tracking-wider min-[900px]:text-[11px]" style={{ color: "#AEAEB2" }}>ID CLIENT</p>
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
                  {selectedSummary.avgValueScore != null && (() => {
                    const tier = getValueTier(selectedSummary.avgValueScore!);
                    return (
                      <span className="inline-flex items-center gap-1 rounded-full px-2.5 py-0.5 text-[10px] min-[900px]:text-xs font-bold"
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
                    {selectedSummary.activeVouchers.length > 0 && prize && (
                      <div style={{ height: "1px", background: "rgba(255,255,255,0.08)" }} />
                    )}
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
                <div className="seller-card flex flex-col p-4 min-[900px]:p-5">
                  <p className="mb-2 text-[9px] min-[900px]:text-[11px] font-bold uppercase tracking-wider" style={{ color: "#AEAEB2" }}>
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
                                  ? { background: "#5865F2" }
                                  : { background: "transparent", border: "2px solid #E5E5EA" }}
                              />
                            ))}
                          </div>
                          <p className="text-[10px] min-[900px]:text-xs" style={{ color: "#AEAEB2" }}>
                            <span className="font-black tabular-nums" style={{ color: "#1C1C1E" }}>{progress}</span>
                            {" "}/ {rewardThreshold} {shopType === "grooming" ? `séance${rewardThreshold > 1 ? "s" : ""}` : `passage${rewardThreshold > 1 ? "s" : ""}`}
                          </p>
                        </>
                      );
                    })()}
                  </div>
                </div>
              )}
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
                <p className="text-[9px] min-[900px]:text-[11px] font-bold uppercase tracking-wider" style={{ color: "#AEAEB2" }}>ANIMAL</p>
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
                      className="rounded-full px-3 py-2 text-sm font-semibold transition-all active:scale-95"
                      style={selectedPetId === pet.id
                        ? { background: "#5865F2", color: "#FFFFFF", border: "2px solid #5865F2" }
                        : { background: "transparent", color: "#1C1C1E", border: "2px solid #E5E5EA" }}
                    >
                      {pet.name}{pet.breed ? ` · ${pet.breed}` : ""}
                    </button>
                    <button
                      onClick={() => { setEditingPet(pet); setShowPetForm(true); }}
                      className="flex h-8 w-8 items-center justify-center rounded-full hover:bg-[#F2F2F7] transition-colors"
                      style={{ color: "#8E8E93" }}
                    >
                      <Pencil className="h-3.5 w-3.5" />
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
                <span className="text-sm shrink-0">⚠️</span>
                <p className="text-sm font-medium" style={{ color: "#92610A" }}>{n}</p>
              </div>
            );
          })()}

          {/* Besoins observés — toilettage */}
          {shopType === "grooming" && selectedSummary && (
            <div>
              <p className="mb-2 text-[9px] min-[900px]:text-[11px] font-bold uppercase tracking-wider" style={{ color: "#AEAEB2" }}>BESOINS OBSERVÉS</p>
              <div className="flex flex-wrap gap-2">
                {GROOMING_NEEDS.map(({ value, label }) => (
                  <button key={value}
                    onClick={() => setObservedNeeds((prev) => prev.includes(value) ? prev.filter((n) => n !== value) : [...prev, value])}
                    className="rounded-full px-3 py-2 text-sm font-semibold transition-all active:scale-95"
                    style={observedNeeds.includes(value)
                      ? { background: "#FF9500", color: "#FFFFFF", border: "2px solid #FF9500" }
                      : { background: "transparent", color: "#1C1C1E", border: "2px solid #E5E5EA" }}
                  >
                    {label}
                  </button>
                ))}
              </div>
            </div>
          )}

          {/* Panier estimé — retail uniquement */}
          {selectedSummary && shopType !== "grooming" && (
            <div>
              <p className="mb-2 text-[9px] min-[900px]:text-[11px] font-bold uppercase tracking-wider" style={{ color: "#AEAEB2" }}>PANIER ESTIMÉ</p>
              <div className="flex gap-2">
                {SPEND_RANGES.map(({ value, label }) => (
                  <button key={value}
                    onClick={() => setSpendRange(spendRange === value ? null : value)}
                    className="flex-1 rounded-full py-2.5 min-[900px]:py-3 text-sm min-[900px]:text-base font-bold transition-all active:scale-95 border-2"
                    style={spendRange === value
                      ? { background: "#1C1C1E", color: "#FFFFFF", borderColor: "#1C1C1E" }
                      : { background: "transparent", color: "#1C1C1E", borderColor: "#1C1C1E" }}
                  >
                    {label}
                  </button>
                ))}
              </div>
            </div>
          )}

          {/* Messages de statut */}
          {visitState.status === "success" && !visitState.isReward && (
            <div className="flex items-center gap-3 rounded-2xl px-4 py-3.5" style={{ background: "#E8FAF0", border: "1px solid #BBF7D0" }}>
              <Check className="h-5 w-5 shrink-0" style={{ color: "#34C759" }} />
              <div>
                <p className="text-sm min-[900px]:text-base font-bold" style={{ color: "#15803D" }}>
                  {shopType === "grooming"
                    ? (successPetName ? `Séance de ${successPetName} enregistrée` : "Séance enregistrée")
                    : "Passage enregistré"}
                </p>
                <p className="text-xs min-[900px]:text-sm" style={{ color: "#34C759" }}>{visitState.visitCount} {shopType === "grooming" ? "séances" : "visites"} au total</p>
              </div>
            </div>
          )}

          {visitState.status === "requiresConfirmation" && (
            <div className="rounded-2xl px-4 py-4 space-y-3" style={{ background: "#FFF9E6", border: "1px solid #FDE68A" }}>
              <div className="flex items-center gap-2">
                <AlertCircle className="h-5 w-5 shrink-0" style={{ color: "#FF9500" }} />
                <p className="text-sm min-[900px]:text-base font-semibold" style={{ color: "#92610A" }}>Déjà enregistrée il y a {visitState.minutesAgo} min</p>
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

          {/* Proposer une récompense — retail uniquement */}
          {selectedSummary && shopType !== "grooming" && (
            <button onClick={() => setShowProposeModal(true)}
              className="flex w-full items-center justify-center gap-2 rounded-2xl py-3 min-[900px]:py-3.5 text-sm min-[900px]:text-base font-medium transition-all hover:bg-[#F2F2F7]"
              style={{ background: "#FFFFFF", border: "1px solid #EBEBED", color: "#8E8E93" }}>
              <Gift className="h-4 w-4" /> Proposer une récompense au gérant
            </button>
          )}

          {/* Boutons d'action principaux */}
          <div className="flex items-center gap-3">
            <button
              onClick={() => setShowNewCustomer(true)}
              className="flex h-16 min-[900px]:h-20 shrink-0 items-center justify-center gap-2 rounded-[20px] px-4 min-[900px]:px-6 transition-all active:scale-90"
              style={{ background: "#FFFFFF", border: "1px solid #EBEBED" }}
              aria-label="Créer un compte de fidélité"
            >
              <Plus className="h-5 w-5 min-[900px]:h-6 min-[900px]:w-6" style={{ color: "#8E8E93" }} />
              <span className="hidden min-[900px]:inline text-sm min-[900px]:text-base font-semibold" style={{ color: "#8E8E93" }}>Créer un compte de fidélité</span>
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
                ? { background: "linear-gradient(90deg, #22C55E 0%, #16A34A 100%)", color: "#FFFFFF" }
                : { background: "#F2F2F7", color: "#AEAEB2", border: "1px solid #EBEBED" }}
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
                  style={{
                    background: isDone ? "#F8F9FA" : "#FFFFFF",
                    border: "1px solid #EBEBED",
                    opacity: isCancelled ? 0.5 : 1,
                  }}
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-sm font-black tabular-nums" style={{ color: isDone ? "#AEAEB2" : "#5865F2" }}>{time}</span>
                    <span
                      className="rounded-full px-2 py-0.5 text-[10px] font-semibold"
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
                <p className="text-[10px]" style={{ color: "#AEAEB2" }}>{shopType === "grooming" ? "Toiletteur(euse)" : "Vendeur(euse)"}</p>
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

      {showNewCustomer && (
        <NewCustomerModal
          shopId={shopId}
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


      {/* ── Modal suggestions produits (toilettage) ──────────────────────── */}
      {showSuggestions && suggestedProducts.length > 0 && (
        <div className="fixed inset-0 z-50 flex items-end justify-center bg-black/40" onClick={() => setShowSuggestions(false)}>
          <div
            className="w-full max-w-lg rounded-t-[32px] p-6 pb-10 space-y-4"
            style={{ background: "#FFFFFF", border: "1px solid #EBEBED" }}
            onClick={(e) => e.stopPropagation()}
          >
            <div className="mx-auto h-1 w-10 rounded-full" style={{ background: "#E5E5EA" }} />
            <div className="flex items-center justify-between pt-1">
              <h2 className="text-base font-bold" style={{ color: "#1C1C1E" }}>Produits à proposer</h2>
              <button onClick={() => setShowSuggestions(false)} className="flex h-8 w-8 items-center justify-center rounded-full hover:bg-[#F8F9FA]" style={{ color: "#8E8E93" }}>
                <X className="h-4 w-4" />
              </button>
            </div>
            <p className="text-sm" style={{ color: "#8E8E93" }}>Basé sur les besoins observés lors de cette visite.</p>
            <div className="flex flex-col gap-3">
              {suggestedProducts.map((product) => (
                <div key={product.id} className="flex items-start gap-3 rounded-2xl p-4" style={{ background: "#F8F9FA", border: "1px solid #EBEBED" }}>
                  <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full text-base" style={{ background: "#FFF3E0" }}>🐾</div>
                  <div className="min-w-0 flex-1">
                    <p className="font-semibold text-sm" style={{ color: "#1C1C1E" }}>{product.name}</p>
                    {product.description && <p className="text-xs mt-0.5" style={{ color: "#8E8E93" }}>{product.description}</p>}
                  </div>
                  {product.price_cents != null && (
                    <span className="shrink-0 text-sm font-bold" style={{ color: "#1C1C1E" }}>
                      {(product.price_cents / 100).toFixed(2).replace(".", ",")} €
                    </span>
                  )}
                </div>
              ))}
            </div>
            <button
              onClick={() => setShowSuggestions(false)}
              className="w-full rounded-full py-4 text-base font-bold"
              style={{ background: "#5865F2", color: "#FFFFFF" }}
            >
              Compris
            </button>
          </div>
        </div>
      )}

      {/* ── Modal catégories en attente ───────────────────────────────────── */}
      {showBatchTagModal && (
        <div className="fixed inset-0 z-50 flex items-end justify-center bg-black/40" onClick={() => setShowBatchTagModal(false)}>
          <div
            className="w-full max-w-lg space-y-4 rounded-t-[32px] p-6 pb-10"
            style={{ background: "#FFFFFF", border: "1px solid #EBEBED" }}
            onClick={(e) => e.stopPropagation()}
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
                      <div className="flex flex-col gap-2 pl-3" style={{ borderLeft: "2px solid #5865F2" }}>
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
    </div>
  );
}
