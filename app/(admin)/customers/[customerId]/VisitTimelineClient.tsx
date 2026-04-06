"use client";

import { useState } from "react";
import { motion } from "framer-motion";
import { listContainer, listItem } from "@/lib/motion";

const T = {
  text: "#1C1C1E", textSec: "#48484A", textTer: "#8E8E93", textQ: "#AEAEB2",
  accent: "#5865F2", accentLight: "#EEF0FF",
};

const SPEND_LABEL: Record<string, string> = {
  "<50": "< 50€", "50-100": "50–100€", "100-200": "100–200€", "200+": "200€+",
};

function formatSpend(range: string): string {
  if (SPEND_LABEL[range]) return SPEND_LABEL[range];
  const n = parseFloat(range);
  if (isNaN(n)) return range;
  return n.toLocaleString("fr-FR", { minimumFractionDigits: 0, maximumFractionDigits: 2 }) + " €";
}

function parsePoints(spend: string | null): number {
  if (!spend) return 0;
  if (SPEND_LABEL[spend]) return 0; // range bucket — not a direct amount
  const n = parseFloat(spend);
  return isNaN(n) ? 0 : Math.round(n);
}

function leafTag(t: string): string {
  return t.split(/\s*>\s*/).pop()?.trim() ?? t;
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

function formatDay(iso: string): string {
  return new Intl.DateTimeFormat("fr-FR", { day: "numeric", month: "short", year: "numeric" }).format(new Date(iso));
}

function sameDay(a: string, b: string): boolean {
  return a.slice(0, 10) === b.slice(0, 10);
}

interface Visit {
  id: string;
  visit_count: number;
  tags: string[] | null;
  spend_range: string | null;
  created_at: string;
  refunded_amount?: number | null;
  refunded_items?: string[] | null;
}

interface Session {
  dayKey: string;
  visits: Visit[];
}

function groupSessions(visits: Visit[]): Session[] {
  const sessions: Session[] = [];
  for (const v of visits) {
    const last = sessions[sessions.length - 1];
    if (last && sameDay(last.visits[0].created_at, v.created_at)) {
      last.visits.push(v);
    } else {
      sessions.push({ dayKey: v.created_at.slice(0, 10), visits: [v] });
    }
  }
  return sessions;
}

function TagBadges({ tags, refundedItems }: { tags: string[]; refundedItems?: string[] | null }) {
  const refunded = new Set((refundedItems ?? []).map(s => s.toLowerCase()));
  const leaves = tags.map(leafTag);
  // Montrer tous les tags (pas de cap à 3) pour que le remboursement partiel soit lisible
  return (
    <div className="flex flex-wrap gap-1 mt-1.5">
      {leaves.map((t, i) => {
        const isRefunded = refunded.has(t.toLowerCase());
        return (
          <span
            key={i}
            className="rounded-full px-2 py-0.5 text-[11px] font-medium"
            style={isRefunded
              ? { background: "#FFF0F0", color: "#D0021B", border: "1px solid #FFCDD2", textDecoration: "line-through", opacity: 0.7 }
              : { background: T.accentLight, color: T.accent }
            }
          >
            {t}
          </span>
        );
      })}
    </div>
  );
}

function RefundedItemBadges({ items }: { items: string[] }) {
  return (
    <div className="flex flex-wrap gap-1 mt-1.5">
      {items.map((item, i) => (
        <span
          key={i}
          className="rounded-full px-2 py-0.5 text-[11px] font-medium"
          style={{ background: "#FFF0F0", color: "#D0021B", border: "1px solid #FFCDD2", textDecoration: "line-through" }}
        >
          {item}
        </span>
      ))}
    </div>
  );
}

function RefundBadge({ amount, full }: { amount: number; full: boolean }) {
  return (
    <span
      className="rounded-full px-2 py-0.5 text-[11px] font-semibold shrink-0"
      style={{ background: "#FFF0F0", color: "#D0021B", border: "1px solid #FFCDD2" }}
    >
      {full ? "Remboursé" : `Remboursé −${amount.toLocaleString("fr-FR", { minimumFractionDigits: 2, maximumFractionDigits: 2 })} €`}
    </span>
  );
}

interface Props {
  customerId: string;
  initialVisits: Visit[];
  initialTotal: number;
  initialHasMore: boolean;
  isGrooming?: boolean;
}

export function VisitTimelineClient({
  customerId, initialVisits, initialTotal, initialHasMore, isGrooming,
}: Props) {
  const [visits, setVisits]         = useState<Visit[]>(initialVisits);
  const [total]                     = useState(initialTotal);
  const [hasMore, setHasMore]       = useState(initialHasMore);
  const [nextOffset, setNextOffset] = useState(initialVisits.length);
  const [loading, setLoading]       = useState(false);
  const [showAll, setShowAll]       = useState(false);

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

  const INITIAL_SHOW = 5;
  const displayed    = showAll ? visits : visits.slice(0, INITIAL_SHOW);
  const sessions     = groupSessions(displayed);
  const hiddenLocal  = visits.length - INITIAL_SHOW;

  return (
    <div>
      <p className="mb-4 text-xs font-semibold uppercase tracking-widest" style={{ color: T.textQ }}>
        Historique — {total} visite{total > 1 ? "s" : ""}
      </p>

      <motion.div variants={listContainer} initial="hidden" animate="show" className="space-y-0">
        {sessions.map((session, sIdx) => {
          const isLastGroup = sIdx === sessions.length - 1;
          const showLine    = !isLastGroup;

          if (session.visits.length === 1) {
            const v = session.visits[0];
            const pts = isGrooming ? parsePoints(v.spend_range) : 0;
            const isRefunded = (v.refunded_amount ?? 0) > 0;
            const refSet = new Set((v.refunded_items ?? []).map((s: string) => s.toLowerCase()));
            const allLeaves = (v.tags ?? []).map(leafTag);
            const isFullRefund = isRefunded && (allLeaves.length === 0 || allLeaves.every(t => refSet.has(t.toLowerCase())));
            return (
              <motion.div key={v.id} variants={listItem} className="flex gap-3 relative">
                {showLine && (
                  <div className="absolute left-[13px] top-7 w-px" style={{ height: "calc(100% - 4px)", background: "#E5E5EA" }} />
                )}
                <div
                  className="relative z-10 mt-1 flex h-7 w-7 shrink-0 items-center justify-center rounded-full text-[11px] font-medium"
                  style={isRefunded
                    ? { background: "#FFF0F0", color: "#D0021B", border: "1px solid #FFCDD2" }
                    : { background: "#F2F2F7", color: T.textQ, border: "1px solid #E5E5EA" }
                  }
                >
                  {v.visit_count}
                </div>
                <div className="pb-4 pt-1 min-w-0 flex-1">
                  <div className="flex items-start justify-between gap-2">
                    <div className="min-w-0 flex-1">
                      <div className="flex items-center gap-2 flex-wrap">
                        <p className="text-sm" style={{ color: isRefunded ? "#D0021B" : T.textSec }}>Visite n°{v.visit_count}</p>
                        {isRefunded && (
                          <RefundBadge amount={v.refunded_amount!} full={isFullRefund} />
                        )}
                        {isGrooming && pts > 0 && (
                          <span className="text-[11px] font-bold" style={{ color: "#FBBF24" }}>+{pts} pts</span>
                        )}
                        {v.spend_range && (
                          <span
                            className="rounded-full px-1.5 py-0.5 text-[11px] font-medium"
                            style={{ background: "#FFF9E6", color: "#92610A", border: "1px solid #FDE68A" }}
                          >
                            {formatSpend(v.spend_range)}
                          </span>
                        )}
                      </div>
                      {(v.tags?.length ?? 0) > 0 && (
                        <TagBadges tags={v.tags!} refundedItems={v.refunded_items} />
                      )}
                      {isRefunded && (v.refunded_items?.length ?? 0) > 0 && (v.tags?.length ?? 0) === 0 && (
                        <RefundedItemBadges items={v.refunded_items!} />
                      )}
                    </div>
                    <p className="text-xs shrink-0" style={{ color: T.textQ }}>{relativeTime(v.created_at)}</p>
                  </div>
                </div>
              </motion.div>
            );
          }

          // Session groupée (plusieurs achats le même jour)
          const totalPts = isGrooming
            ? session.visits.reduce((s, v) => s + parsePoints(v.spend_range), 0)
            : 0;

          return (
            <motion.div key={session.dayKey} variants={listItem} className="flex gap-3 relative">
              {showLine && (
                <div className="absolute left-[13px] top-7 w-px" style={{ height: "calc(100% - 4px)", background: "#E5E5EA" }} />
              )}
              <div
                className="relative z-10 mt-1 flex h-7 w-7 shrink-0 items-center justify-center rounded-full text-[11px] font-bold"
                style={{ background: T.accentLight, color: T.accent, border: "1px solid #C7CCFF" }}
              >
                {session.visits.length}
              </div>
              <div className="pb-4 pt-1 min-w-0 flex-1">
                <div className="flex items-start justify-between gap-2">
                  <div className="min-w-0 flex-1">
                    <div className="flex items-center gap-2 flex-wrap">
                      <p className="text-sm font-semibold" style={{ color: T.textSec }}>
                        Session · {session.visits.length} achats
                      </p>
                      {isGrooming && totalPts > 0 && (
                        <span className="text-[11px] font-bold" style={{ color: "#FBBF24" }}>+{totalPts} pts</span>
                      )}
                    </div>
                    {/* Détail de chaque achat dans la session */}
                    <div className="mt-2 space-y-2 pl-3" style={{ borderLeft: "2px solid #EEF0FF" }}>
                      {session.visits.map((v) => {
                        const pts = isGrooming ? parsePoints(v.spend_range) : 0;
                        const isRefunded = (v.refunded_amount ?? 0) > 0;
                        const isFullRefund = isRefunded && !v.tags?.length;
                        return (
                          <div key={v.id}>
                            <div className="flex items-center gap-2 flex-wrap">
                              <span className="text-xs font-medium" style={{ color: isRefunded ? "#D0021B" : T.textSec }}>
                                n°{v.visit_count}
                              </span>
                              {isRefunded && (
                                <RefundBadge amount={v.refunded_amount!} full={isFullRefund} />
                              )}
                              {isGrooming && pts > 0 && (
                                <span className="text-[11px] font-bold" style={{ color: "#FBBF24" }}>+{pts} pts</span>
                              )}
                              {v.spend_range && (
                                <span
                                  className="rounded-full px-1.5 py-0.5 text-[11px] font-medium"
                                  style={{ background: "#FFF9E6", color: "#92610A", border: "1px solid #FDE68A" }}
                                >
                                  {formatSpend(v.spend_range)}
                                </span>
                              )}
                            </div>
                            {(v.tags?.length ?? 0) > 0 && (
                              <TagBadges tags={v.tags!} refundedItems={v.refunded_items} />
                            )}
                            {isRefunded && (v.refunded_items?.length ?? 0) > 0 && (v.tags?.length ?? 0) === 0 && (
                              <RefundedItemBadges items={v.refunded_items!} />
                            )}
                          </div>
                        );
                      })}
                    </div>
                  </div>
                  <p className="text-xs shrink-0" style={{ color: T.textQ }}>{formatDay(session.visits[0].created_at)}</p>
                </div>
              </div>
            </motion.div>
          );
        })}
      </motion.div>

      {/* Expand : afficher plus depuis les visites déjà chargées */}
      {!showAll && hiddenLocal > 0 && (
        <button
          onClick={() => setShowAll(true)}
          className="mt-1 flex w-full items-center justify-center rounded-2xl py-3 text-sm font-medium transition-colors hover:bg-[#F8F9FA]"
          style={{ border: "1px solid #E5E5EA", color: T.accent }}
        >
          Voir les {hiddenLocal} visites précédentes
        </button>
      )}

      {/* Charger plus depuis le serveur */}
      {showAll && hasMore && (
        <button
          onClick={loadMore}
          disabled={loading}
          className="mt-1 flex w-full items-center justify-center rounded-2xl py-3 text-sm font-medium transition-colors hover:bg-[#F8F9FA]"
          style={{ border: "1px solid #E5E5EA", color: loading ? T.textQ : T.accent }}
        >
          {loading ? "Chargement…" : `Charger ${total - visits.length} visites supplémentaires`}
        </button>
      )}
    </div>
  );
}
