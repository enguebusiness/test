"use client";

import { useState, useMemo } from "react";
import Link from "next/link";
import { formatCustomerName, customerInitial } from "@/lib/utils";

interface Customer {
  id: string;
  first_name: string | null;
  last_name: string | null;
  email: string;
  visit_count: number | null;
  opted_in: boolean;
  created_at: string;
  unsubscribed_at: string | null;
  last_visit_at: string | null;
}

const T = {
  text: "#1C1C1E", textTer: "#8E8E93", textQ: "#AEAEB2",
  accent: "#5865F2", accentLight: "#EEF0FF",
};

type Filter = "toutes" | "actives" | "dormantes" | "desinscrites";

const THIRTY_DAYS_MS = 30 * 24 * 60 * 60 * 1000;

function relativeTime(iso: string): string {
  const diff = Date.now() - new Date(iso).getTime();
  const min = Math.floor(diff / 60_000);
  if (min < 2) return "À l'instant";
  if (min < 60) return `Il y a ${min} min`;
  const h = Math.floor(min / 60);
  if (h < 24) return `Il y a ${h}h`;
  const d = Math.floor(h / 24);
  if (d === 1) return "Hier";
  if (d < 30) return `Il y a ${d}j`;
  return new Intl.DateTimeFormat("fr-FR", { day: "numeric", month: "short", year: "numeric" }).format(new Date(iso));
}

export function CustomersListWithFilter({ customers }: { customers: Customer[] }) {
  const [filter, setFilter] = useState<Filter>("toutes");

  const filtered = useMemo(() => {
    const now = Date.now();
    switch (filter) {
      case "actives":
        return customers.filter((c) =>
          c.opted_in && !c.unsubscribed_at &&
          c.last_visit_at && (now - new Date(c.last_visit_at).getTime()) <= THIRTY_DAYS_MS
        );
      case "dormantes":
        return customers.filter((c) =>
          c.opted_in && !c.unsubscribed_at &&
          (!c.last_visit_at || (now - new Date(c.last_visit_at).getTime()) > THIRTY_DAYS_MS)
        );
      case "desinscrites":
        return customers.filter((c) => !!c.unsubscribed_at);
      default:
        return customers;
    }
  }, [customers, filter]);

  const counts = useMemo(() => {
    const now = Date.now();
    return {
      toutes: customers.length,
      actives: customers.filter((c) =>
        c.opted_in && !c.unsubscribed_at &&
        c.last_visit_at && (now - new Date(c.last_visit_at).getTime()) <= THIRTY_DAYS_MS
      ).length,
      dormantes: customers.filter((c) =>
        c.opted_in && !c.unsubscribed_at &&
        (!c.last_visit_at || (now - new Date(c.last_visit_at).getTime()) > THIRTY_DAYS_MS)
      ).length,
      desinscrites: customers.filter((c) => !!c.unsubscribed_at).length,
    };
  }, [customers]);

  const FILTERS: { id: Filter; label: string }[] = [
    { id: "toutes",      label: `Toutes (${counts.toutes})` },
    { id: "actives",     label: `Actives (${counts.actives})` },
    { id: "dormantes",   label: `Dormantes (${counts.dormantes})` },
    { id: "desinscrites", label: `Désinscrites (${counts.desinscrites})` },
  ];

  return (
    <div className="space-y-3">
      {/* Filter chips */}
      <div className="flex flex-wrap gap-2">
        {FILTERS.map((f) => {
          const active = filter === f.id;
          return (
            <button
              key={f.id}
              onClick={() => setFilter(f.id)}
              className="rounded-full px-3 py-1 text-[11px] font-semibold transition-all"
              style={{
                background: active ? T.accent : "#F2F2F7",
                color: active ? "#fff" : T.textTer,
              }}
            >
              {f.label}
            </button>
          );
        })}
      </div>

      {/* Prestige legend */}
      <p className="text-[10px]" style={{ color: T.textQ }}>
        <span className="font-bold" style={{ color: "#FF9500" }}>PRESTIGE</span> — 8 passages ou plus
      </p>

      <div className="bento-card overflow-hidden">
        {filtered.map((customer, idx) => {
          const isPrestige = (customer.visit_count ?? 0) >= 8;
          const dateLabel = customer.last_visit_at
            ? relativeTime(customer.last_visit_at)
            : relativeTime(customer.created_at);

          return (
            <Link
              key={customer.id}
              href={`/admin/customers/${customer.id}`}
              className="flex items-center justify-between px-4 py-3 transition-all hover:bg-[#F2F2F7] active:bg-[#E5E5EA]"
              style={idx > 0 ? { borderTop: "1px solid #F2F2F7" } : undefined}
            >
              <div className="flex items-center gap-3 min-w-0">
                <div
                  className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full text-xs font-bold"
                  style={{ background: T.accentLight, color: T.accent }}
                >
                  {customerInitial(customer)}
                </div>
                <div className="min-w-0">
                  <div className="flex items-center gap-2">
                    <p className="truncate text-sm font-semibold" style={{ color: T.text }}>
                      {formatCustomerName(customer)}
                    </p>
                    {isPrestige && (
                      <span
                        className="shrink-0 rounded-full px-2 py-0.5 text-[9px] font-bold tracking-wide"
                        style={{ background: "#FFF3E0", color: "#FF9500" }}
                      >
                        PRESTIGE
                      </span>
                    )}
                  </div>
                  <p className="text-xs truncate" style={{ color: T.textTer }}>{customer.email}</p>
                </div>
              </div>
              <div className="ml-4 shrink-0 flex items-center gap-3">
                {customer.unsubscribed_at && (
                  <span
                    className="rounded-full px-2 py-0.5 text-[10px] font-medium"
                    style={{ background: "#FFE5E5", color: "#FF3B30", border: "1px solid #FECACA" }}
                  >
                    Désinscrit(e)
                  </span>
                )}
                {!customer.opted_in && !customer.unsubscribed_at && (
                  <span
                    className="rounded-full px-2 py-0.5 text-[10px] font-medium"
                    style={{ background: "#FFF9E6", color: "#92610A", border: "1px solid #FDE68A" }}
                  >
                    En attente
                  </span>
                )}
                <p className="text-xs" style={{ color: T.textQ }}>{dateLabel}</p>
              </div>
            </Link>
          );
        })}

        {filtered.length === 0 && (
          <div className="px-4 py-10 text-center text-sm" style={{ color: T.textQ }}>
            Aucun(e) client(e) dans cette catégorie
          </div>
        )}
      </div>
    </div>
  );
}
