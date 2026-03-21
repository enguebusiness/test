"use client";

import { useState, useCallback, useRef } from "react";
import { useRouter } from "next/navigation";
import { Search, X, Camera } from "lucide-react";
import type { Customer } from "@/types/database";
import { cn, formatCustomerName, customerInitial } from "@/lib/utils";

interface CustomerSearchBarProps {
  shopId: string;
}

export function CustomerSearchBar({ shopId: _ }: CustomerSearchBarProps) {
  const [query, setQuery] = useState("");
  const [results, setResults] = useState<Customer[]>([]);
  const [isOpen, setIsOpen] = useState(false);
  const [loading, setLoading] = useState(false);
  const debounceRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const router = useRouter();

  const search = useCallback(async (value: string) => {
    if (value.length < 2) {
      setResults([]);
      setIsOpen(false);
      return;
    }
    setLoading(true);
    try {
      const res = await fetch(`/api/customers/search?q=${encodeURIComponent(value)}`);
      setResults(res.ok ? await res.json() : []);
    } catch {
      setResults([]);
    }
    setIsOpen(true);
    setLoading(false);
  }, []);

  const handleChange = (value: string) => {
    setQuery(value);
    if (debounceRef.current) clearTimeout(debounceRef.current);
    debounceRef.current = setTimeout(() => search(value), 280);
  };

  const handleSelect = (customer: Customer) => {
    setIsOpen(false);
    setQuery("");
    router.push(`/admin/customers/${customer.id}`);
  };

  const inputStyle = {
    background: "rgba(255,255,255,0.04)",
    border: "0.5px solid rgba(229,229,229,0.13)",
    color: "rgba(229,229,229,0.8)",
  };

  return (
    <div className="relative w-full">
      <div className="relative flex items-center">
        <Search
          className="absolute left-3 h-4 w-4 pointer-events-none"
          style={{ color: "rgba(229,229,229,0.3)" }}
        />
        <input
          type="search"
          value={query}
          onChange={(e) => handleChange(e.target.value)}
          placeholder="Rechercher par nom, prénom ou email…"
          className="w-full rounded-lg py-2.5 pl-9 pr-10 text-sm outline-none placeholder:text-white/20"
          style={inputStyle}
          autoComplete="off"
        />
        {loading && (
          <span
            className="absolute right-3 h-4 w-4 animate-spin rounded-full border-2 border-t-transparent"
            style={{ borderColor: "rgba(229,229,229,0.2)", borderTopColor: "transparent" }}
          />
        )}
        {query && !loading && (
          <button
            onClick={() => { setQuery(""); setResults([]); setIsOpen(false); }}
            className="absolute right-3 transition-colors"
            style={{ color: "rgba(229,229,229,0.3)" }}
          >
            <X className="h-4 w-4" />
          </button>
        )}
      </div>

      {isOpen && results.length > 0 && (
        <div
          className="absolute z-50 mt-1 w-full rounded-xl overflow-hidden"
          style={{
            background: "#0d0d1a",
            border: "0.5px solid rgba(229,229,229,0.13)",
            boxShadow: "0 16px 32px rgba(0,0,0,0.5)",
          }}
        >
          {results.map((customer, idx) => (
            <button
              key={customer.id}
              onClick={() => handleSelect(customer)}
              className="flex w-full items-center gap-3 px-4 py-3 text-left transition-colors hover:bg-white/[0.04]"
              style={idx > 0 ? { borderTop: "0.5px solid rgba(229,229,229,0.07)" } : undefined}
            >
              <div
                className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full text-xs font-semibold"
                style={{ background: "rgba(229,229,229,0.07)", color: "rgba(229,229,229,0.5)" }}
              >
                {customerInitial(customer)}
              </div>
              <div className="min-w-0">
                <p className="text-sm font-medium text-white/70 truncate">
                  {formatCustomerName(customer)}
                </p>
                <p className="text-xs text-white/30 truncate">{customer.email}</p>
              </div>
              {!customer.opted_in && (
                <span className="ml-auto text-xs text-yellow-400/60 shrink-0">Non confirmé</span>
              )}
            </button>
          ))}
        </div>
      )}
      {isOpen && results.length === 0 && query.length >= 2 && !loading && (
        <div
          className="absolute z-50 mt-1 w-full rounded-xl px-4 py-3 text-sm"
          style={{
            background: "#0d0d1a",
            border: "0.5px solid rgba(229,229,229,0.1)",
            color: "rgba(229,229,229,0.3)",
          }}
        >
          Aucun résultat pour « {query} »
        </div>
      )}

      <div className="mt-2 flex items-center gap-1.5">
        <Camera className="h-3.5 w-3.5" style={{ color: "rgba(229,229,229,0.25)" }} />
        <button
          onClick={() => router.push("/admin/scan")}
          className="text-xs underline underline-offset-2 transition-colors"
          style={{ color: "rgba(229,229,229,0.25)" }}
        >
          Scanner un QR code
        </button>
      </div>
    </div>
  );
}
