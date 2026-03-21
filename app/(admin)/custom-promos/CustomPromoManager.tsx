"use client";

import { useState, useTransition, useRef, useCallback } from "react";
import {
  Search, Gift, Percent, Clock, Check, X, Plus,
  AlertCircle, Sparkles, ChevronDown, ChevronUp, MailX,
} from "lucide-react";
import { formatCustomerName, customerInitial } from "@/lib/utils";

// ─── Types ───────────────────────────────────────────────────────────────────

type RewardType = "voucher_pct" | "gift";
type TriggerType = "now" | "at_visit";

interface PromoForm {
  rewardType: RewardType;
  discountPct: string;
  rewardLabel: string;
  triggerType: TriggerType;
  triggerAtVisit: string;
}

const defaultForm: PromoForm = {
  rewardType: "voucher_pct",
  discountPct: "20",
  rewardLabel: "",
  triggerType: "now",
  triggerAtVisit: "",
};

interface Customer {
  id: string;
  first_name: string | null;
  last_name: string | null;
  email: string;
  visit_count: number;
  unsubscribed_at?: string | null;
}

interface CustomPromoRequest {
  id: string;
  note: string | null;
  created_at: string;
  requested_by: string;
  customer: Customer;
}

// ─── Helpers ─────────────────────────────────────────────────────────────────

function relativeTime(iso: string): string {
  const diff = Date.now() - new Date(iso).getTime();
  const d = Math.floor(diff / 86_400_000);
  if (d === 0) return "Aujourd'hui";
  if (d === 1) return "Hier";
  if (d < 30) return `Il y a ${d}j`;
  return new Intl.DateTimeFormat("fr-FR", { day: "numeric", month: "short" }).format(new Date(iso));
}

// ─── Reward form (shared between create + approve) ───────────────────────────

function RewardForm({
  form,
  onChange,
  customerVisitCount,
}: {
  form: PromoForm;
  onChange: (f: PromoForm) => void;
  customerVisitCount?: number;
}) {
  return (
    <div className="space-y-4">
      {/* Type */}
      <div>
        <p className="mb-2 text-[10px] font-medium uppercase tracking-widest text-white/30">
          Type de récompense
        </p>
        <div className="grid grid-cols-2 gap-2">
          {(["voucher_pct", "gift"] as RewardType[]).map((t) => (
            <button
              key={t}
              type="button"
              onClick={() => onChange({ ...form, rewardType: t })}
              className="flex items-center gap-2 rounded-xl px-4 py-3 text-sm font-medium transition-all"
              style={
                form.rewardType === t
                  ? { background: "rgba(229,229,229,0.1)", border: "0.5px solid rgba(229,229,229,0.3)", color: "rgba(229,229,229,0.9)" }
                  : { background: "rgba(255,255,255,0.03)", border: "0.5px solid rgba(229,229,229,0.1)", color: "rgba(229,229,229,0.4)" }
              }
            >
              {t === "voucher_pct" ? <Percent className="h-4 w-4 shrink-0" /> : <Gift className="h-4 w-4 shrink-0" />}
              {t === "voucher_pct" ? "Remise %" : "Cadeau"}
            </button>
          ))}
        </div>
      </div>

      {/* Montant ou label */}
      {form.rewardType === "voucher_pct" ? (
        <div>
          <p className="mb-2 text-[10px] font-medium uppercase tracking-widest text-white/30">
            Pourcentage de remise
          </p>
          <div className="flex items-center gap-2">
            <input
              type="number"
              min={1}
              max={100}
              value={form.discountPct}
              onChange={(e) => onChange({ ...form, discountPct: e.target.value })}
              className="w-24 rounded-xl px-4 py-3 text-base text-white outline-none tabular-nums"
              style={{ background: "rgba(255,255,255,0.05)", border: "0.5px solid rgba(229,229,229,0.12)" }}
            />
            <span className="text-lg font-semibold text-white/40">%</span>
          </div>
        </div>
      ) : (
        <div className="space-y-2">
          <p className="text-[10px] font-medium uppercase tracking-widest text-white/30">
            Description du cadeau
          </p>
          <input
            type="text"
            value={form.rewardLabel}
            onChange={(e) => onChange({ ...form, rewardLabel: e.target.value })}
            placeholder="ex : Un soin visage offert"
            className="w-full rounded-xl px-4 py-3 text-sm text-white placeholder:text-white/25 outline-none"
            style={{ background: "rgba(255,255,255,0.05)", border: "0.5px solid rgba(229,229,229,0.12)" }}
          />
          <div className="flex flex-wrap gap-1.5">
            {[
              "Accès anticipé aux nouveautés",
              "Atelier privé offert",
              "Invitation soirée exclusive",
              "Cadeau surprise",
              "Bon cadeau 20€",
              "Soin offert",
            ].map((preset) => (
              <button
                key={preset}
                type="button"
                onClick={() => onChange({ ...form, rewardLabel: preset })}
                className="rounded-full px-2.5 py-1 text-[11px] transition-all"
                style={
                  form.rewardLabel === preset
                    ? { background: "rgba(229,229,229,0.1)", border: "0.5px solid rgba(229,229,229,0.3)", color: "rgba(229,229,229,0.85)" }
                    : { background: "rgba(255,255,255,0.03)", border: "0.5px solid rgba(229,229,229,0.1)", color: "rgba(229,229,229,0.4)" }
                }
              >
                {preset}
              </button>
            ))}
          </div>
        </div>
      )}

      {/* Déclenchement */}
      <div>
        <p className="mb-2 text-[10px] font-medium uppercase tracking-widest text-white/30">
          Déclenchement
        </p>
        <div className="grid grid-cols-2 gap-2">
          {(["now", "at_visit"] as TriggerType[]).map((t) => (
            <button
              key={t}
              type="button"
              onClick={() => onChange({ ...form, triggerType: t })}
              className="flex items-center gap-2 rounded-xl px-4 py-3 text-sm font-medium transition-all"
              style={
                form.triggerType === t
                  ? { background: "rgba(229,229,229,0.1)", border: "0.5px solid rgba(229,229,229,0.3)", color: "rgba(229,229,229,0.9)" }
                  : { background: "rgba(255,255,255,0.03)", border: "0.5px solid rgba(229,229,229,0.1)", color: "rgba(229,229,229,0.4)" }
              }
            >
              {t === "now" ? <Sparkles className="h-4 w-4 shrink-0" /> : <Clock className="h-4 w-4 shrink-0" />}
              {t === "now" ? "Maintenant" : "À une visite"}
            </button>
          ))}
        </div>

        {form.triggerType === "at_visit" && (
          <div className="mt-3">
            <p className="mb-2 text-[10px] font-medium text-white/30">
              Déclencher à la visite n°
              {customerVisitCount !== undefined && (
                <span className="ml-1 text-white/20">
                  (actuellement à {customerVisitCount})
                </span>
              )}
            </p>
            <input
              type="number"
              min={1}
              value={form.triggerAtVisit}
              onChange={(e) => onChange({ ...form, triggerAtVisit: e.target.value })}
              placeholder="ex : 15"
              className="w-32 rounded-xl px-4 py-3 text-base text-white outline-none tabular-nums"
              style={{ background: "rgba(255,255,255,0.05)", border: "0.5px solid rgba(229,229,229,0.12)" }}
            />
          </div>
        )}
      </div>
    </div>
  );
}

// ─── Request card ─────────────────────────────────────────────────────────────

function RequestCard({
  req,
  onApprove,
  onReject,
}: {
  req: CustomPromoRequest;
  onApprove: (id: string, form: PromoForm) => Promise<void>;
  onReject: (id: string) => Promise<void>;
}) {
  const [expanded, setExpanded] = useState(false);
  const [form, setForm] = useState<PromoForm>(defaultForm);
  const [isPending, startTransition] = useTransition();
  const [done, setDone] = useState<"approved" | "rejected" | null>(null);

  if (done) {
    return (
      <div
        className="flex items-center gap-3 rounded-xl px-4 py-3"
        style={{
          background: done === "approved" ? "rgba(34,197,94,0.06)" : "rgba(255,255,255,0.03)",
          border: `0.5px solid ${done === "approved" ? "rgba(34,197,94,0.15)" : "rgba(229,229,229,0.07)"}`,
          opacity: 0.6,
        }}
      >
        {done === "approved"
          ? <Check className="h-4 w-4 text-emerald-400 shrink-0" />
          : <X className="h-4 w-4 text-white/30 shrink-0" />}
        <span className="text-sm text-white/40">
          {done === "approved" ? "Approuvé — bon envoyé" : "Refusé"}
        </span>
      </div>
    );
  }

  const c = req.customer;
  const initial = (c.first_name?.[0] ?? c.email[0]).toUpperCase();

  return (
    <div
      className="rounded-xl overflow-hidden"
      style={{ background: "rgba(255,255,255,0.03)", border: "0.5px solid rgba(229,229,229,0.1)" }}
    >
      {/* Header */}
      <div className="flex items-center gap-3 px-4 py-3">
        <div
          className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full text-sm font-semibold"
          style={{ background: "rgba(229,229,229,0.07)", color: "rgba(229,229,229,0.45)" }}
        >
          {initial}
        </div>
        <div className="min-w-0 flex-1">
          <p className="text-sm font-medium text-white truncate">{formatCustomerName(c)}</p>
          <p className="text-xs text-white/30">{c.visit_count} visite{c.visit_count !== 1 ? "s" : ""} · {relativeTime(req.created_at)}</p>
        </div>
        <div className="flex items-center gap-2 shrink-0">
          <button
            onClick={() => {
              startTransition(async () => {
                await onReject(req.id);
                setDone("rejected");
              });
            }}
            disabled={isPending}
            className="rounded-lg px-3 py-1.5 text-xs font-medium transition-all disabled:opacity-50"
            style={{ background: "rgba(239,68,68,0.08)", border: "0.5px solid rgba(239,68,68,0.2)", color: "rgba(252,165,165,0.7)" }}
          >
            Refuser
          </button>
          <button
            onClick={() => setExpanded((v) => !v)}
            className="flex items-center gap-1 rounded-lg px-3 py-1.5 text-xs font-medium transition-all"
            style={{ background: "rgba(229,229,229,0.08)", border: "0.5px solid rgba(229,229,229,0.18)", color: "rgba(229,229,229,0.75)" }}
          >
            Approuver
            {expanded ? <ChevronUp className="h-3 w-3" /> : <ChevronDown className="h-3 w-3" />}
          </button>
        </div>
      </div>

      {/* Avertissement désinscrit */}
      {c.unsubscribed_at && (
        <div
          className="mx-4 mb-2 flex items-center gap-2 rounded-lg px-3 py-2"
          style={{ background: "rgba(239,68,68,0.07)", border: "0.5px solid rgba(239,68,68,0.15)" }}
        >
          <MailX className="h-3.5 w-3.5 shrink-0 text-red-400/80" />
          <p className="text-xs text-red-400/70">Désinscrite — le bon ne sera pas envoyé par email.</p>
        </div>
      )}

      {/* Note vendeuse */}
      {req.note && (
        <div
          className="mx-4 mb-3 rounded-lg px-3 py-2"
          style={{ background: "rgba(255,255,255,0.02)", border: "0.5px solid rgba(229,229,229,0.07)" }}
        >
          <p className="text-xs text-white/40 italic">« {req.note} »</p>
        </div>
      )}

      {/* Formulaire d'approbation */}
      {expanded && (
        <div
          className="px-4 pb-4 pt-1 space-y-4"
          style={{ borderTop: "0.5px solid rgba(229,229,229,0.07)" }}
        >
          <RewardForm
            form={form}
            onChange={setForm}
            customerVisitCount={c.visit_count}
          />
          <button
            onClick={() => {
              startTransition(async () => {
                await onApprove(req.id, form);
                setDone("approved");
              });
            }}
            disabled={isPending || (form.rewardType === "gift" && !form.rewardLabel.trim())}
            className="w-full rounded-xl py-3 text-sm font-bold transition-all disabled:opacity-40"
            style={{ background: "rgba(34,197,94,0.15)", border: "0.5px solid rgba(34,197,94,0.3)", color: "rgba(134,239,172,0.9)" }}
          >
            {isPending ? "Envoi…" : form.triggerType === "now" ? "Approuver et envoyer le bon" : "Approuver (déclenchement différé)"}
          </button>
        </div>
      )}
    </div>
  );
}

// ─── Create form ──────────────────────────────────────────────────────────────

function CreateForm({ shopId }: { shopId: string }) {
  const [query, setQuery] = useState("");
  const [results, setResults] = useState<Customer[]>([]);
  const [showDropdown, setShowDropdown] = useState(false);
  const [selectedCustomer, setSelectedCustomer] = useState<Customer | null>(null);
  const [form, setForm] = useState<PromoForm>(defaultForm);
  const [isPending, startTransition] = useTransition();
  const [success, setSuccess] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const debounce = useRef<ReturnType<typeof setTimeout> | null>(null);

  const search = useCallback(async (v: string) => {
    if (v.length < 2) { setResults([]); setShowDropdown(false); return; }
    const res = await fetch(`/api/customers/search?q=${encodeURIComponent(v)}`);
    if (res.ok) { setResults(await res.json()); setShowDropdown(true); }
  }, []);

  const handleQuery = (v: string) => {
    setQuery(v);
    setSelectedCustomer(null);
    if (debounce.current) clearTimeout(debounce.current);
    debounce.current = setTimeout(() => search(v), 260);
  };

  const handleSubmit = () => {
    if (!selectedCustomer) return;
    setError(null);
    startTransition(async () => {
      const res = await fetch("/api/custom-promos", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          customerId: selectedCustomer.id,
          rewardType: form.rewardType,
          discountPct: form.rewardType === "voucher_pct" ? parseInt(form.discountPct) : 0,
          rewardLabel: form.rewardType === "gift" ? form.rewardLabel : null,
          triggerType: form.triggerType,
          triggerAtVisit: form.triggerType === "at_visit" ? parseInt(form.triggerAtVisit) : null,
        }),
      });
      const data = await res.json();
      if (!res.ok) { setError(data.error ?? "Erreur"); return; }
      setSuccess(true);
      setSelectedCustomer(null);
      setQuery("");
      setForm(defaultForm);
      setTimeout(() => setSuccess(false), 3000);
    });
  };

  if (success) {
    return (
      <div
        className="flex items-center gap-3 rounded-xl px-4 py-4"
        style={{ background: "rgba(34,197,94,0.08)", border: "0.5px solid rgba(34,197,94,0.2)" }}
      >
        <Check className="h-5 w-5 text-emerald-400 shrink-0" />
        <p className="text-sm font-medium text-emerald-300/80">Récompense créée et envoyée !</p>
      </div>
    );
  }

  return (
    <div className="space-y-5">
      {/* Recherche cliente */}
      <div>
        <p className="mb-2 text-[10px] font-medium uppercase tracking-widest text-white/30">
          Cliente
        </p>
        <div className="relative">
          <Search className="absolute left-4 top-1/2 -translate-y-1/2 h-4 w-4 text-white/30 pointer-events-none" />
          <input
            type="search"
            value={query}
            onChange={(e) => handleQuery(e.target.value)}
            onFocus={() => results.length > 0 && setShowDropdown(true)}
            onBlur={() => setTimeout(() => setShowDropdown(false), 150)}
            placeholder="Prénom ou email…"
            className="w-full rounded-xl py-3 pl-11 pr-4 text-sm text-white placeholder:text-white/25 outline-none"
            style={{ background: "rgba(255,255,255,0.05)", border: "0.5px solid rgba(229,229,229,0.12)" }}
          />
          {showDropdown && results.length > 0 && (
            <div
              className="absolute top-full left-0 z-40 mt-1.5 w-full rounded-xl overflow-hidden shadow-2xl"
              style={{ background: "#0d0d14", border: "0.5px solid rgba(255,255,255,0.1)" }}
            >
              {results.map((c, i) => (
                <button
                  key={c.id}
                  onMouseDown={() => {
                    setSelectedCustomer(c);
                    setQuery(formatCustomerName(c));
                    setShowDropdown(false);
                  }}
                  className="flex w-full items-center gap-3 px-4 py-3 text-left hover:bg-white/5"
                  style={i > 0 ? { borderTop: "0.5px solid rgba(255,255,255,0.06)" } : undefined}
                >
                  <div
                    className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full text-xs font-bold"
                    style={{ background: "rgba(229,229,229,0.08)", color: "rgba(229,229,229,0.5)" }}
                  >
                    {customerInitial(c)}
                  </div>
                  <div className="min-w-0">
                    <p className="truncate text-sm text-white">{formatCustomerName(c)}</p>
                    <p className="truncate text-xs text-white/35">{c.email}</p>
                  </div>
                  <span className="ml-auto shrink-0 text-xs text-white/25">{c.visit_count}v</span>
                </button>
              ))}
            </div>
          )}
        </div>
        {selectedCustomer && (
          <div className="mt-1.5 space-y-1">
            <p className="text-xs text-white/35">
              {selectedCustomer.visit_count} visite{selectedCustomer.visit_count !== 1 ? "s" : ""} au total
            </p>
            {selectedCustomer.unsubscribed_at && (
              <div
                className="flex items-center gap-2 rounded-lg px-3 py-2"
                style={{ background: "rgba(239,68,68,0.07)", border: "0.5px solid rgba(239,68,68,0.18)" }}
              >
                <MailX className="h-3.5 w-3.5 shrink-0 text-red-400" />
                <p className="text-xs text-red-400/80">
                  Cliente désinscrite — le bon sera créé mais aucun email ne sera envoyé.
                </p>
              </div>
            )}
          </div>
        )}
      </div>

      {/* Formulaire récompense */}
      <RewardForm
        form={form}
        onChange={setForm}
        customerVisitCount={selectedCustomer?.visit_count}
      />

      {error && (
        <div
          className="flex items-center gap-2 rounded-lg px-3 py-2.5"
          style={{ background: "rgba(239,68,68,0.07)", border: "0.5px solid rgba(239,68,68,0.18)" }}
        >
          <AlertCircle className="h-4 w-4 shrink-0 text-red-400" />
          <p className="text-sm text-red-400/80">{error}</p>
        </div>
      )}

      <button
        onClick={handleSubmit}
        disabled={
          !selectedCustomer ||
          isPending ||
          (form.rewardType === "gift" && !form.rewardLabel.trim()) ||
          (form.triggerType === "at_visit" && !form.triggerAtVisit)
        }
        className="w-full rounded-xl py-3 text-sm font-bold transition-all disabled:opacity-40"
        style={{ background: "rgba(229,229,229,0.08)", border: "0.5px solid rgba(229,229,229,0.18)", color: "rgba(229,229,229,0.8)" }}
      >
        {isPending ? "Envoi…" : form.triggerType === "now" ? "Créer et envoyer le bon" : "Planifier la récompense"}
      </button>
    </div>
  );
}

// ─── Main ─────────────────────────────────────────────────────────────────────

export function CustomPromoManager({
  shopId,
  initialPending,
}: {
  shopId: string;
  initialPending: CustomPromoRequest[];
}) {
  const [tab, setTab] = useState<"requests" | "create">(
    initialPending.length > 0 ? "requests" : "create"
  );
  const [requests, setRequests] = useState(initialPending);

  const handleApprove = async (id: string, form: PromoForm) => {
    await fetch(`/api/custom-promos/${id}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        action: "approve",
        rewardType: form.rewardType,
        discountPct: form.rewardType === "voucher_pct" ? parseInt(form.discountPct) : 0,
        rewardLabel: form.rewardType === "gift" ? form.rewardLabel : null,
        triggerType: form.triggerType,
        triggerAtVisit: form.triggerType === "at_visit" ? parseInt(form.triggerAtVisit) : null,
      }),
    });
    setRequests((prev) => prev.filter((r) => r.id !== id));
  };

  const handleReject = async (id: string) => {
    await fetch(`/api/custom-promos/${id}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ action: "reject" }),
    });
    setRequests((prev) => prev.filter((r) => r.id !== id));
  };

  return (
    <div className="space-y-6">
      {/* Tabs */}
      <div className="flex gap-1 rounded-xl p-1" style={{ background: "rgba(255,255,255,0.04)", border: "0.5px solid rgba(229,229,229,0.08)" }}>
        {([
          ["requests", "Demandes vendeuses", requests.length],
          ["create", "Créer une offre", 0],
        ] as [string, string, number][]).map(([key, label, count]) => (
          <button
            key={key}
            onClick={() => setTab(key as typeof tab)}
            className="flex flex-1 items-center justify-center gap-2 rounded-lg py-2.5 text-sm font-medium transition-all"
            style={
              tab === key
                ? { background: "rgba(229,229,229,0.09)", color: "rgba(229,229,229,0.85)" }
                : { color: "rgba(229,229,229,0.35)" }
            }
          >
            {label}
            {count > 0 && (
              <span
                className="flex h-5 min-w-5 items-center justify-center rounded-full px-1.5 text-[10px] font-bold"
                style={{ background: "rgba(251,191,36,0.2)", color: "rgba(253,224,71,0.9)" }}
              >
                {count}
              </span>
            )}
          </button>
        ))}
      </div>

      {/* Content */}
      {tab === "requests" && (
        <div className="space-y-3">
          {requests.length === 0 ? (
            <div
              className="rounded-xl px-4 py-10 text-center text-sm text-white/25"
              style={{ background: "rgba(255,255,255,0.02)", border: "0.5px solid rgba(229,229,229,0.07)" }}
            >
              Aucune demande en attente
            </div>
          ) : (
            requests.map((req) => (
              <RequestCard
                key={req.id}
                req={req}
                onApprove={handleApprove}
                onReject={handleReject}
              />
            ))
          )}
        </div>
      )}

      {tab === "create" && (
        <div
          className="rounded-xl p-5"
          style={{ background: "rgba(255,255,255,0.02)", border: "0.5px solid rgba(229,229,229,0.08)" }}
        >
          <CreateForm shopId={shopId} />
        </div>
      )}
    </div>
  );
}
