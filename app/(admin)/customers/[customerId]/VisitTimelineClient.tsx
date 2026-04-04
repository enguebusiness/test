"use client";

import { useState } from "react";
import { motion } from "framer-motion";
import { listContainer, listItem } from "@/lib/motion";

const T = { textSec: "#48484A", textTer: "#8E8E93", textQ: "#AEAEB2" };

const SPEND_LABEL: Record<string, string> = {
  "<50":     "< 50€",
  "50-100":  "50–100€",
  "100-200": "100–200€",
  "200+":    "200€+",
};

function formatSpend(range: string): string {
  if (SPEND_LABEL[range]) return SPEND_LABEL[range];
  const n = parseFloat(range);
  if (isNaN(n)) return range;
  return n.toLocaleString("fr-FR", { minimumFractionDigits: 0, maximumFractionDigits: 2 }) + " €";
}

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

interface Visit {
  id: string;
  visit_count: number;
  tags: string[] | null;
  spend_range: string | null;
  created_at: string;
}

interface Props {
  customerId: string;
  initialVisits: Visit[];
  initialTotal: number;
  initialHasMore: boolean;
}

export function VisitTimelineClient({ customerId, initialVisits, initialTotal, initialHasMore }: Props) {
  const [visits, setVisits] = useState<Visit[]>(initialVisits);
  const [total] = useState(initialTotal);
  const [hasMore, setHasMore] = useState(initialHasMore);
  const [nextOffset, setNextOffset] = useState(initialVisits.length);
  const [loading, setLoading] = useState(false);

  const loadMore = () => {
    setLoading(true);
    fetch(`/api/admin/customers/${customerId}/visits?offset=${nextOffset}`)
      .then((r) => r.json())
      .then((data) => {
        setVisits((prev) => [...prev, ...data.visits]);
        setHasMore(data.pagination.hasMore);
        setNextOffset(data.pagination.offset + data.pagination.pageSize);
        setLoading(false);
      })
      .catch(() => setLoading(false));
  };

  return (
    <div>
      <p className="mb-4 text-[10px] font-semibold uppercase tracking-widest" style={{ color: T.textQ }}>
        Historique — {total} visite{total > 1 ? "s" : ""}
      </p>
      <motion.div
        variants={listContainer}
        initial="hidden"
        animate="show"
        className="space-y-0"
      >
        {visits.map((visit, idx) => (
          <motion.div key={visit.id} variants={listItem} className="flex gap-3 relative">
            {(idx < visits.length - 1 || hasMore) && (
              <div
                className="absolute left-[13px] top-7 w-px"
                style={{ height: "calc(100% - 4px)", background: "#E5E5EA" }}
              />
            )}
            <div
              className="relative z-10 mt-1 flex h-7 w-7 shrink-0 items-center justify-center rounded-full text-[10px] font-medium"
              style={{ background: "#F2F2F7", color: T.textQ, border: "1px solid #E5E5EA" }}
            >
              {visit.visit_count}
            </div>
            <div className="pb-4 pt-1 min-w-0 flex-1">
              <div className="flex items-baseline justify-between gap-2">
                <p className="text-sm" style={{ color: T.textSec }}>Visite n°{visit.visit_count}</p>
                <p className="text-xs shrink-0" style={{ color: T.textQ }}>{relativeTime(visit.created_at)}</p>
              </div>
              <div className="mt-0.5 flex items-center gap-2 flex-wrap">
                {(visit.tags?.length ?? 0) > 0 && (
                  <p className="text-xs truncate" style={{ color: T.textTer }}>{visit.tags!.join(", ")}</p>
                )}
                {visit.spend_range && (
                  <span
                    className="rounded-full px-1.5 py-0.5 text-[9px] font-medium"
                    style={{ background: "#FFF9E6", color: "#92610A", border: "1px solid #FDE68A" }}
                  >
                    {formatSpend(visit.spend_range)}
                  </span>
                )}
              </div>
            </div>
          </motion.div>
        ))}
      </motion.div>

      {hasMore && (
        <button
          onClick={loadMore}
          disabled={loading}
          className="mt-1 flex w-full items-center justify-center rounded-2xl py-3 text-sm font-medium transition-colors hover:bg-[#F8F9FA]"
          style={{ border: "1px solid #E5E5EA", color: loading ? T.textQ : "#5865F2" }}
        >
          {loading ? "Chargement…" : `Voir les ${total - visits.length} visites précédentes`}
        </button>
      )}
    </div>
  );
}
