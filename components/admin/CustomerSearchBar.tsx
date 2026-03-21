"use client";

import { useState, useCallback, useRef } from "react";
import { useRouter } from "next/navigation";
import { Search, X, Camera } from "lucide-react";
import { getSupabaseBrowserClient } from "@/lib/supabase/client";
import type { Customer } from "@/types/database";
import { cn, formatCustomerName, customerInitial } from "@/lib/utils";

interface CustomerSearchBarProps {
  shopId: string;
}

export function CustomerSearchBar({ shopId }: CustomerSearchBarProps) {
  const [query, setQuery] = useState("");
  const [results, setResults] = useState<Customer[]>([]);
  const [isOpen, setIsOpen] = useState(false);
  const [loading, setLoading] = useState(false);
  const debounceRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const router = useRouter();

  const search = useCallback(
    async (value: string) => {
      if (value.length < 2) {
        setResults([]);
        setIsOpen(false);
        return;
      }

      setLoading(true);
      const supabase = getSupabaseBrowserClient();

      // Recherche sur prénom, nom et email via les index GIN trigramme
      const { data } = await supabase
        .from("customers")
        .select("*")
        .eq("shop_id", shopId)
        .or(`email.ilike.%${value}%,first_name.ilike.%${value}%,last_name.ilike.%${value}%`)
        .order("last_name", { ascending: true })
        .limit(8);

      setResults(data ?? []);
      setIsOpen(true);
      setLoading(false);
    },
    [shopId]
  );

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
        <Search className="absolute left-3 h-4 w-4 text-gray-400 pointer-events-none" />
        <input
          type="search"
          value={query}
          onChange={(e) => handleChange(e.target.value)}
          placeholder="Rechercher par nom, prénom ou email…"
          className={cn(
            "w-full rounded border border-gray-200 bg-white py-2.5 pl-9 pr-10 text-sm",
            "focus:border-[var(--color-primary)] focus:outline-none focus:ring-1 focus:ring-[var(--color-primary)]",
            "transition-colors"
          )}
          autoComplete="off"
        />
        {loading && (
          <span className="absolute right-3 h-4 w-4 animate-spin rounded-full border-2 border-gray-300 border-t-[var(--color-primary)]" />
        )}
        {query && !loading && (
          <button
            onClick={() => { setQuery(""); setResults([]); setIsOpen(false); }}
            className="absolute right-3 text-gray-400 hover:text-gray-600"
          >
            <X className="h-4 w-4" />
          </button>
        )}
      </div>

      {isOpen && results.length > 0 && (
        <div className="absolute z-50 mt-1 w-full rounded border border-gray-100 bg-white shadow-lg">
          {results.map((customer) => (
            <button
              key={customer.id}
              onClick={() => handleSelect(customer)}
              className="flex w-full items-center gap-3 px-4 py-3 text-left hover:bg-gray-50 transition-colors"
            >
              <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-[var(--color-primary)] text-white text-xs font-semibold">
                {customerInitial(customer)}
              </div>
              <div className="min-w-0">
                <p className="text-sm font-medium text-gray-900 truncate">
                  {formatCustomerName(customer)}
                </p>
                <p className="text-xs text-gray-500 truncate">{customer.email}</p>
              </div>
              {!customer.opted_in && (
                <span className="ml-auto text-xs text-amber-600 shrink-0">Non confirmé</span>
              )}
            </button>
          ))}
        </div>
      )}
      {isOpen && results.length === 0 && query.length >= 2 && !loading && (
        <div className="absolute z-50 mt-1 w-full rounded border border-gray-100 bg-white px-4 py-3 text-sm text-gray-400 shadow-lg">
          Aucun résultat pour « {query} »
        </div>
      )}

      <div className="mt-2 flex items-center gap-1.5">
        <Camera className="h-3.5 w-3.5 text-gray-400" />
        <button
          onClick={() => router.push("/admin/scan")}
          className="text-xs text-gray-400 hover:text-gray-600 underline underline-offset-2"
        >
          Scanner un QR code
        </button>
      </div>
    </div>
  );
}
