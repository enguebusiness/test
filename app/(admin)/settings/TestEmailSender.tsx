"use client";

import { useState, useRef, useEffect } from "react";
import { Send, Check, AlertCircle, Search, X, User, Mail, PawPrint, ShoppingBag, Cake, CalendarCheck, CalendarClock, Clock as ClockIcon, RefreshCw, ClipboardList, type LucideIcon } from "lucide-react";

interface Customer {
  id: string;
  first_name: string | null;
  last_name: string | null;
}

const TEMPLATES: { id: string; label: string; Icon: LucideIcon }[] = [
  { id: "appointment-confirm",     label: "Confirmation RDV",              Icon: CalendarCheck },
  { id: "appointment-rescheduled", label: "RDV déplacé",                   Icon: CalendarClock },
  { id: "appointment-reminder",    label: "Rappel RDV (J-1)",              Icon: ClockIcon },
  { id: "post-session",           label: "Compte-rendu séance",            Icon: PawPrint },
  { id: "consumable-reminder",    label: "Rappel consommable",             Icon: ShoppingBag },
  { id: "grooming-reengagement",  label: "Relance inactivité",             Icon: RefreshCw },
  { id: "pet-birthday",           label: "Anniversaire animal",            Icon: Cake },
  { id: "new-booking",            label: "Nouvelle réservation (gérant)",  Icon: ClipboardList },
];

type Status = "idle" | "sending" | "sent" | "error";

export function TestEmailSender() {
  const [statuses, setStatuses] = useState<Record<string, Status>>({});
  const [debugInfo, setDebugInfo] = useState<string | null>(null);
  const [selectedCustomer, setSelectedCustomer] = useState<Customer | null>(null);
  const [overrideEmail, setOverrideEmail] = useState(() => {
    if (typeof window !== "undefined") return localStorage.getItem("test-email-override") ?? "";
    return "";
  });
  const [query, setQuery] = useState("");
  const [results, setResults] = useState<Customer[]>([]);
  const [showDropdown, setShowDropdown] = useState(false);
  const [searching, setSearching] = useState(false);
  const debounceRef = useRef<ReturnType<typeof setTimeout>>(undefined);
  const wrapperRef = useRef<HTMLDivElement>(null);

  // Close dropdown on outside click
  useEffect(() => {
    const handler = (e: MouseEvent) => {
      if (wrapperRef.current && !wrapperRef.current.contains(e.target as Node)) {
        setShowDropdown(false);
      }
    };
    document.addEventListener("mousedown", handler);
    return () => document.removeEventListener("mousedown", handler);
  }, []);

  const searchCustomers = (q: string) => {
    if (debounceRef.current) clearTimeout(debounceRef.current);
    if (q.trim().length < 2) { setResults([]); setShowDropdown(false); return; }
    debounceRef.current = setTimeout(async () => {
      setSearching(true);
      try {
        const res = await fetch(`/api/customers/search?q=${encodeURIComponent(q.trim())}`);
        if (res.ok) {
          const data = await res.json();
          const list = (Array.isArray(data) ? data : []) as Customer[];
          setResults(list);
          setShowDropdown(true);
        }
      } finally {
        setSearching(false);
      }
    }, 300);
  };

  const send = async (templateId: string) => {
    setStatuses(prev => ({ ...prev, [templateId]: "sending" }));
    try {
      const res = await fetch("/api/admin/test-email", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          template: templateId,
          customerId: selectedCustomer?.id ?? undefined,
          sendTo: overrideEmail.trim() || undefined,
        }),
      });
      const data = await res.json();
      if (res.ok) {
        setStatuses(prev => ({ ...prev, [templateId]: "sent" }));
        if (data.debug) setDebugInfo(JSON.stringify(data.debug, null, 2));
        setTimeout(() => setStatuses(prev => ({ ...prev, [templateId]: "idle" })), 3000);
      } else {
        setStatuses(prev => ({ ...prev, [templateId]: "error" }));
      }
    } catch {
      setStatuses(prev => ({ ...prev, [templateId]: "error" }));
    }
  };

  const customerLabel = selectedCustomer
    ? [selectedCustomer.first_name, selectedCustomer.last_name].filter(Boolean).join(" ")
    : null;

  return (
    <div className="space-y-3">
      {/* Email destinataire */}
      <div
        className="flex items-center gap-2.5 rounded-2xl px-4 py-2.5"
        style={{ background: "#F2F2F7" }}
      >
        <Mail className="h-4 w-4 shrink-0" style={{ color: "#8E8E93" }} />
        <input
          type="email"
          inputMode="email"
          value={overrideEmail}
          onChange={e => {
            setOverrideEmail(e.target.value);
            localStorage.setItem("test-email-override", e.target.value);
          }}
          placeholder="Email destinataire (vide = votre email admin)"
          className="flex-1 bg-transparent text-sm outline-none"
          style={{ color: "#1C1C1E" }}
        />
        {overrideEmail && (
          <button
            onClick={() => { setOverrideEmail(""); localStorage.removeItem("test-email-override"); }}
            className="shrink-0 flex h-5 w-5 items-center justify-center rounded-full"
            style={{ background: "rgba(142,142,147,0.15)" }}
          >
            <X className="h-3 w-3" style={{ color: "#8E8E93" }} />
          </button>
        )}
      </div>

      {/* Customer selector */}
      <div ref={wrapperRef} className="relative">
        {selectedCustomer ? (
          <div
            className="flex items-center justify-between rounded-2xl px-4 py-2.5"
            style={{ background: "#EEF0FF", border: "1.5px solid #C7CCFF" }}
          >
            <div className="flex items-center gap-2.5 min-w-0">
              <User className="h-4 w-4 shrink-0" style={{ color: "#5865F2" }} />
              <span className="text-sm font-semibold truncate" style={{ color: "#1C1C1E" }}>
                {customerLabel}
              </span>
              <span className="text-[11px] shrink-0" style={{ color: "#8E8E93" }}>
                — données réelles
              </span>
            </div>
            <button
              onClick={() => { setSelectedCustomer(null); setQuery(""); }}
              className="shrink-0 flex h-6 w-6 items-center justify-center rounded-full"
              style={{ background: "rgba(88,101,242,0.12)" }}
            >
              <X className="h-3 w-3" style={{ color: "#5865F2" }} />
            </button>
          </div>
        ) : (
          <div
            className="flex items-center gap-2.5 rounded-2xl px-4 py-2.5"
            style={{ background: "#F2F2F7" }}
          >
            <Search className="h-4 w-4 shrink-0" style={{ color: "#8E8E93" }} />
            <input
              type="text"
              value={query}
              onChange={e => { setQuery(e.target.value); searchCustomers(e.target.value); }}
              onFocus={() => { if (results.length > 0) setShowDropdown(true); }}
              placeholder="Choisir un client (optionnel) — sinon données fictives"
              className="flex-1 bg-transparent text-sm outline-none"
              style={{ color: "#1C1C1E" }}
            />
            {searching && (
              <span className="h-4 w-4 shrink-0 animate-spin rounded-full border-2 border-t-transparent" style={{ borderColor: "#E5E5EA", borderTopColor: "#5865F2" }} />
            )}
          </div>
        )}

        {/* Dropdown */}
        {showDropdown && results.length > 0 && (
          <div
            className="absolute left-0 right-0 top-full mt-1 z-20 rounded-2xl overflow-hidden shadow-lg"
            style={{ background: "#FFFFFF", border: "1px solid #E5E5EA" }}
          >
            {results.map(c => (
              <button
                key={c.id}
                onClick={() => {
                  setSelectedCustomer(c);
                  setShowDropdown(false);
                  setQuery("");
                  setStatuses({});
                }}
                className="w-full flex items-center gap-3 px-4 py-2.5 text-left transition-colors hover:bg-[#F2F2F7]"
              >
                <User className="h-3.5 w-3.5 shrink-0" style={{ color: "#8E8E93" }} />
                <span className="text-sm font-medium" style={{ color: "#1C1C1E" }}>
                  {[c.first_name, c.last_name].filter(Boolean).join(" ") || "—"}
                </span>
              </button>
            ))}
          </div>
        )}
      </div>

      {/* Template list */}
      {TEMPLATES.map(t => {
        const status = statuses[t.id] ?? "idle";
        return (
          <div
            key={t.id}
            className="flex items-center justify-between rounded-2xl px-4 py-3"
            style={{ background: "#FFFFFF", border: "1px solid #E5E5EA" }}
          >
            <div className="flex items-center gap-3 min-w-0">
              <t.Icon className="h-4 w-4 shrink-0" style={{ color: "#8E8E93" }} />
              <p className="text-sm font-medium truncate" style={{ color: "#1C1C1E" }}>{t.label}</p>
            </div>
            <button
              onClick={() => send(t.id)}
              disabled={status === "sending"}
              className="shrink-0 flex items-center gap-1.5 rounded-xl px-3 py-1.5 text-[12px] font-semibold transition-all disabled:opacity-50"
              style={{
                background: status === "sent" ? "#E8F8EE" : status === "error" ? "#FFF5F5" : "#F2F2F7",
                color: status === "sent" ? "#15803D" : status === "error" ? "#DC2626" : "#5865F2",
              }}
            >
              {status === "sending" ? (
                <><span className="h-3 w-3 animate-spin rounded-full border-2 border-[#5865F2] border-t-transparent" /> Envoi…</>
              ) : status === "sent" ? (
                <><Check className="h-3 w-3" /> Envoyé</>
              ) : status === "error" ? (
                <><AlertCircle className="h-3 w-3" /> Erreur</>
              ) : (
                <><Send className="h-3 w-3" /> Tester</>
              )}
            </button>
          </div>
        );
      })}
      <p className="text-[11px] pt-1" style={{ color: "#AEAEB2" }}>
        Les emails sont envoyés à votre adresse admin — jamais au client sélectionné.
      </p>
      {debugInfo && (
        <pre className="mt-2 rounded-xl p-3 text-[10px] overflow-x-auto" style={{ background: "#F2F2F7", color: "#48484A" }}>
          {debugInfo}
        </pre>
      )}
    </div>
  );
}
