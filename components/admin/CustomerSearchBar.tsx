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

  return (
    <div className="relative w-full">
      <div className="relative flex items-center">
        <Search className="absolute left-3 h-4 w-4 pointer-events-none" style={{ color: "#AEAEB2" }} />
        <input
          type="search"
          value={query}
          onChange={(e) => handleChange(e.target.value)}
          placeholder="Rechercher par nom, prénom ou email…"
          className="w-full rounded-xl py-2.5 pl-9 pr-10 text-sm outline-none placeholder:text-[#AEAEB2]"
          style={{ background: "#FAFAFA", border: "1px solid #E5E5EA", color: "#1C1C1E" }}
          autoComplete="off"
        />
        {loading && (
          <span
            className="absolute right-3 h-4 w-4 animate-spin rounded-full border-2 border-t-transparent"
            style={{ borderColor: "#AEAEB2", borderTopColor: "transparent" }}
          />
        )}
        {query && !loading && (
          <button
            onClick={() => { setQuery(""); setResults([]); setIsOpen(false); }}
            className="absolute right-3 transition-colors hover:text-[#1C1C1E]"
            style={{ color: "#AEAEB2" }}
          >
            <X className="h-4 w-4" />
          </button>
        )}
      </div>

      {isOpen && results.length > 0 && (
        <div
          className="absolute z-50 mt-1 w-full rounded-2xl overflow-hidden"
          style={{
            background: "#FFFFFF",
            border: "1px solid #E5E5EA",
            boxShadow: "0 8px 24px rgba(0,0,0,0.08)",
          }}
        >
          {results.map((customer, idx) => (
            <button
              key={customer.id}
              onClick={() => handleSelect(customer)}
              className="flex w-full items-center gap-3 px-4 py-3 text-left transition-colors hover:bg-[#F2F2F7]"
              style={idx > 0 ? { borderTop: "1px solid #F2F2F7" } : undefined}
            >
              <div
                className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full text-xs font-semibold"
                style={{ background: "#EEF0FF", color: "#5865F2" }}
              >
                {customerInitial(customer)}
              </div>
              <div className="min-w-0">
                <p className="text-sm font-medium truncate" style={{ color: "#1C1C1E" }}>
                  {formatCustomerName(customer)}
                </p>
                <p className="text-xs truncate" style={{ color: "#8E8E93" }}>{customer.email}</p>
              </div>
              {!customer.opted_in && (
                <span className="ml-auto text-xs shrink-0" style={{ color: "#FF9500" }}>Non confirmé</span>
              )}
            </button>
          ))}
        </div>
      )}
      {isOpen && results.length === 0 && query.length >= 2 && !loading && (
        <div
          className="absolute z-50 mt-1 w-full rounded-xl px-4 py-3 text-sm"
          style={{ background: "#FFFFFF", border: "1px solid #E5E5EA", color: "#AEAEB2" }}
        >
          Aucun résultat pour « {query} »
        </div>
      )}

      <div className="mt-2 flex items-center gap-1.5">
        <Camera className="h-3.5 w-3.5" style={{ color: "#AEAEB2" }} />
        <button
          onClick={() => router.push("/admin/scan")}
          className="text-xs underline underline-offset-2 transition-colors hover:text-[#5865F2]"
          style={{ color: "#AEAEB2" }}
        >
          Scanner un QR code
        </button>
      </div>
    </div>
  );
}
