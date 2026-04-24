"use client";

import { useState, useEffect, useTransition } from "react";
import { Plus, Dices, Send, FileText, Trash2, ChevronRight, Target, X, Users, Trophy, ExternalLink } from "lucide-react";
import { WheelForm } from "./WheelForm";
import Link from "next/link";
import { motion, AnimatePresence } from "framer-motion";
import { listContainer, listItem } from "@/lib/motion";

const T = {
  text: "#1C1C1E", textSec: "#48484A", textTer: "#8E8E93", textQ: "#AEAEB2",
};

interface Campaign {
  id: string;
  title: string;
  prizes: Array<{ label: string; color: string }>;
  status: "draft" | "sent" | "closed";
  sent_count: number;
  winsCount: number;
  created_at: string;
}

interface SpinDetail {
  id: string;
  prize_label: string | null;
  prize_description: string | null;
  spun_at: string;
  redeemed_at: string | null;
  customer: { id: string; first_name: string | null; email: string } | null;
}

interface CampaignDetail {
  campaign: {
    id: string; title: string;
    prizes: Array<{ label: string; color: string }>;
    status: string; sent_count: number; created_at: string;
  };
  spins: SpinDetail[];
  stats: {
    played: number; redeemed: number;
    prizeBreakdown: Array<{ label: string; count: number; redeemed: number }>;
  };
  pagination: { offset: number; pageSize: number; total: number; hasMore: boolean };
}

const STATUS_LABELS: Record<string, { label: string; bg: string; color: string }> = {
  draft:  { label: "Brouillon", bg: "#F2F2F7",  color: "#8E8E93"  },
  sent:   { label: "Envoyée",   bg: "#E8FAF0",  color: "#15803D"  },
  closed: { label: "Terminée",  bg: "#F2F2F7",  color: "#AEAEB2"  },
};

function formatDate(iso: string) {
  return new Intl.DateTimeFormat("fr-FR", { day: "numeric", month: "long", year: "numeric" }).format(new Date(iso));
}
function relativeTime(iso: string) {
  const d = Math.floor((Date.now() - new Date(iso).getTime()) / 86_400_000);
  if (d === 0) return "Aujourd'hui";
  if (d === 1) return "Hier";
  if (d < 30) return `Il y a ${d}j`;
  return new Intl.DateTimeFormat("fr-FR", { day: "numeric", month: "short" }).format(new Date(iso));
}

// ─── Detail Panel ──────────────────────────────────────────────────────────

function DetailPanel({ detail, onClose }: { detail: CampaignDetail; onClose: () => void }) {
  const { campaign, stats } = detail;
  const prizes: Array<{ label: string; color: string }> = campaign.prizes ?? [];
  const [spins, setSpins] = useState<SpinDetail[]>(detail.spins ?? []);
  const [hasMore, setHasMore] = useState(detail.pagination.hasMore);
  const [nextOffset, setNextOffset] = useState(detail.pagination.pageSize);
  const [loadingMore, setLoadingMore] = useState(false);

  const loadMore = () => {
    setLoadingMore(true);
    fetch(`/api/wheel/campaigns/${campaign.id}?offset=${nextOffset}`)
      .then((r) => r.json())
      .then((data: CampaignDetail) => {
        setSpins((prev) => [...prev, ...data.spins]);
        setHasMore(data.pagination.hasMore);
        setNextOffset(data.pagination.offset + data.pagination.pageSize);
        setLoadingMore(false);
      })
      .catch(() => setLoadingMore(false));
  };

  const statusCfg = STATUS_LABELS[campaign.status] ?? STATUS_LABELS.draft;
  const participationRate = campaign.sent_count > 0 ? Math.round((stats.played / campaign.sent_count) * 100) : 0;
  const redemptionRate = stats.played > 0 ? Math.round((stats.redeemed / stats.played) * 100) : 0;

  return (
    <>
      <motion.div
        className="fixed inset-0 z-40 bg-black/20"
        initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}
        onClick={onClose}
      />
      <motion.div
        className="fixed right-0 top-0 z-50 h-full w-full max-w-sm overflow-y-auto"
        style={{ background: "#FFFFFF", boxShadow: "-8px 0 32px rgba(0,0,0,0.08)", borderLeft: "1px solid #E5E5EA" }}
        initial={{ opacity: 0, y: 40 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: 40 }}
        transition={{ type: "spring", damping: 28, stiffness: 320 }}
      >
        {/* Header */}
        <div className="sticky top-0 z-10 flex items-center justify-between px-5 py-4" style={{ background: "#FFFFFF", borderBottom: "1px solid #F2F2F7" }}>
          <div className="flex items-center gap-2 min-w-0">
            <Dices className="h-4 w-4 shrink-0" style={{ color: "#9333EA" }} />
            <p className="text-sm font-semibold truncate" style={{ color: T.text }}>{campaign.title}</p>
          </div>
          <button onClick={onClose} className="ml-2 flex h-8 w-8 shrink-0 items-center justify-center rounded-full transition-colors hover:bg-[#F2F2F7]" style={{ color: T.textQ }}>
            <X className="h-4 w-4" />
          </button>
        </div>

        <div className="space-y-5 p-5">

          {/* Status + date */}
          <div className="flex items-center justify-between">
            <span className="inline-flex items-center gap-1.5 rounded-full px-3 py-1 text-xs font-semibold"
              style={{ background: statusCfg.bg, color: statusCfg.color, border: `1px solid ${statusCfg.color}22` }}>
              <span className="h-1.5 w-1.5 rounded-full" style={{ background: statusCfg.color }} />
              {statusCfg.label}
            </span>
            <span className="text-xs" style={{ color: T.textQ }}>
              {formatDate(campaign.created_at)}
            </span>
          </div>

          {/* KPIs */}
          <div className="grid grid-cols-2 gap-2">
            <div className="rounded-2xl p-4 text-center" style={{ background: "#F8F9FA", border: "1px solid #E5E5EA" }}>
              <p className="text-2xl font-black tabular-nums" style={{ color: T.text }}>{campaign.sent_count}</p>
              <p className="mt-0.5 text-[11px]" style={{ color: T.textTer }}>Envois</p>
            </div>
            <div className="rounded-2xl p-4 text-center" style={{ background: "#FAF0FF", border: "1px solid #E9D5FF" }}>
              <p className="text-2xl font-black tabular-nums" style={{ color: "#7E22CE" }}>{stats.played}</p>
              <p className="mt-0.5 text-[11px]" style={{ color: "#9333EA" }}>Tours joués</p>
            </div>
            <div className="rounded-2xl p-4 text-center" style={{ background: "#EEF0FF", border: "1px solid #C7CCFF" }}>
              <p className="text-2xl font-black tabular-nums" style={{ color: "#5865F2" }}>{participationRate}%</p>
              <p className="mt-0.5 text-[11px]" style={{ color: "#5865F2" }}>Participation</p>
            </div>
            <div className="rounded-2xl p-4 text-center" style={{ background: "#E8FAF0", border: "1px solid #BBF7D0" }}>
              <p className="text-2xl font-black tabular-nums" style={{ color: "#15803D" }}>{stats.redeemed}</p>
              <p className="mt-0.5 text-[11px]" style={{ color: "#15803D" }}>Lots utilisés · {redemptionRate}%</p>
            </div>
          </div>

          {/* Prize breakdown */}
          {stats.prizeBreakdown.length > 0 && (
            <div>
              <p className="mb-2 text-[10px] font-semibold uppercase tracking-widest" style={{ color: T.textQ }}>
                Répartition des lots
              </p>
              <div className="rounded-2xl overflow-hidden" style={{ border: "1px solid #E5E5EA" }}>
                {stats.prizeBreakdown.map((p, i) => {
                  const prizeColor = prizes.find((cp) => cp.label === p.label)?.color ?? "#9333EA";
                  const pct = stats.played > 0 ? Math.round((p.count / stats.played) * 100) : 0;
                  return (
                    <div key={p.label} className="px-4 py-3" style={i > 0 ? { borderTop: "1px solid #F2F2F7" } : undefined}>
                      <div className="flex items-center justify-between gap-2">
                        <div className="flex items-center gap-2 min-w-0">
                          <div className="h-2.5 w-2.5 shrink-0 rounded-full" style={{ background: prizeColor }} />
                          <span className="truncate text-xs font-medium" style={{ color: T.text }}>{p.label}</span>
                        </div>
                        <div className="flex items-center gap-2 shrink-0">
                          <span className="text-xs tabular-nums" style={{ color: T.textTer }}>{p.count}×</span>
                          {p.redeemed > 0 && (
                            <span className="rounded-full px-1.5 py-0.5 text-[10px] font-medium" style={{ background: "#E8FAF0", color: "#15803D" }}>
                              {p.redeemed} utilisé{p.redeemed > 1 ? "s" : ""}
                            </span>
                          )}
                          <span className="text-[10px] tabular-nums" style={{ color: T.textQ }}>{pct}%</span>
                        </div>
                      </div>
                      {/* Progress bar */}
                      <div className="mt-1.5 h-1 w-full rounded-full" style={{ background: "#F2F2F7" }}>
                        <div className="h-1 rounded-full transition-all" style={{ width: `${pct}%`, background: prizeColor }} />
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          )}

          {/* Lots définis */}
          <div>
            <p className="mb-2 text-[10px] font-semibold uppercase tracking-widest" style={{ color: T.textQ }}>
              Lots de la roue ({prizes.length})
            </p>
            <div className="flex flex-wrap gap-2">
              {prizes.map((p, i) => (
                <div key={i} className="flex items-center gap-1.5 rounded-full px-2.5 py-1" style={{ background: "#F8F9FA", border: "1px solid #E5E5EA" }}>
                  <div className="h-2 w-2 rounded-full" style={{ background: p.color || "#E5E5EA" }} />
                  <span className="text-xs" style={{ color: T.textSec }}>{p.label}</span>
                </div>
              ))}
            </div>
          </div>

          {/* Participants */}
          {stats.played > 0 && (
            <div>
              <p className="mb-2 text-[10px] font-semibold uppercase tracking-widest" style={{ color: T.textQ }}>
                Participants ({spins.length}{hasMore ? `/${stats.played}` : ""})
              </p>
              <div className="rounded-2xl overflow-hidden" style={{ border: "1px solid #E5E5EA" }}>
                {spins.map((s, i) => {
                  const name = s.customer?.first_name ?? s.customer?.email ?? "—";
                  const initial = (s.customer?.first_name?.[0] ?? s.customer?.email?.[0] ?? "?").toUpperCase();
                  return (
                    <div key={s.id} className="flex items-center gap-3 px-4 py-2.5" style={i > 0 ? { borderTop: "1px solid #F2F2F7" } : undefined}>
                      <div className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full text-[11px] font-bold"
                        style={{ background: "#FAF0FF", color: "#9333EA" }}>
                        {initial}
                      </div>
                      <div className="min-w-0 flex-1">
                        <p className="truncate text-xs font-medium" style={{ color: T.text }}>{name}</p>
                        <p className="truncate text-[11px]" style={{ color: "#9333EA" }}>{s.prize_label ?? "Lot"}</p>
                      </div>
                      <div className="shrink-0 text-right">
                        {s.redeemed_at
                          ? <span className="rounded-full px-2 py-0.5 text-[10px] font-medium" style={{ background: "#E8FAF0", color: "#15803D" }}>Utilisé</span>
                          : <span className="text-[10px]" style={{ color: T.textQ }}>{relativeTime(s.spun_at)}</span>}
                      </div>
                      {s.customer?.id && (
                        <Link href={`/admin/customers/${s.customer.id}`} className="shrink-0 flex h-6 w-6 items-center justify-center rounded-lg transition-colors hover:bg-[#F2F2F7]">
                          <ExternalLink className="h-3 w-3" style={{ color: T.textQ }} />
                        </Link>
                      )}
                    </div>
                  );
                })}
                {hasMore && (
                  <button
                    onClick={loadMore}
                    disabled={loadingMore}
                    className="flex w-full items-center justify-center py-3 text-xs font-medium transition-colors hover:bg-[#F8F9FA]"
                    style={{ borderTop: "1px solid #F2F2F7", color: loadingMore ? T.textQ : "#5865F2" }}
                  >
                    {loadingMore ? "Chargement…" : `Charger plus (${stats.played - spins.length} restants)`}
                  </button>
                )}
              </div>
            </div>
          )}

          {stats.played === 0 && (
            <div className="rounded-2xl px-4 py-8 text-center" style={{ background: "#F8F9FA", border: "1px solid #E5E5EA" }}>
              <Users className="mx-auto mb-2 h-6 w-6" style={{ color: T.textQ }} />
              <p className="text-sm" style={{ color: T.textTer }}>Aucun tour joué pour l'instant</p>
            </div>
          )}

        </div>
      </motion.div>
    </>
  );
}

// ─── Main page ─────────────────────────────────────────────────────────────

export default function WheelPage() {
  const [campaigns, setCampaigns] = useState<Campaign[]>([]);
  const [loading, setLoading] = useState(true);
  const [view, setView] = useState<"list" | "form">("list");
  const [editingId, setEditingId] = useState<string | null>(null);
  const [detail, setDetail] = useState<CampaignDetail | null>(null);
  const [detailLoading, setDetailLoading] = useState(false);
  const [detailError, setDetailError] = useState<string | null>(null);
  const [, startTransition] = useTransition();

  const fetchCampaigns = () => {
    setLoading(true);
    fetch("/api/wheel/campaigns")
      .then((r) => r.json())
      .then((data) => { setCampaigns(Array.isArray(data) ? data : []); setLoading(false); })
      .catch(() => setLoading(false));
  };

  useEffect(() => { fetchCampaigns(); }, []);

  const openDetail = (id: string) => {
    setDetailLoading(true);
    setDetail(null);
    setDetailError(null);
    fetch(`/api/wheel/campaigns/${id}`)
      .then(async (r) => {
        const data = await r.json();
        if (!r.ok || !data?.campaign) {
          setDetailError(data?.error ?? "Impossible de charger les détails.");
          setDetailLoading(false);
          return;
        }
        setDetail(data);
        setDetailLoading(false);
      })
      .catch(() => {
        setDetailError("Erreur réseau — réessayez.");
        setDetailLoading(false);
      });
  };

  const handleDelete = (id: string) => {
    if (!confirm("Supprimer ce brouillon ?")) return;
    startTransition(async () => {
      await fetch(`/api/wheel/campaigns/${id}`, { method: "DELETE" });
      fetchCampaigns();
    });
  };

  if (view === "form") {
    return (
      <motion.div
        className="space-y-6"
        initial={{ opacity: 0, y: 12 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.3, ease: [0.16, 1, 0.3, 1] }}
      >
        <WheelForm
          campaignId={editingId ?? undefined}
          onSaved={() => { fetchCampaigns(); }}
          onCancel={() => { setView("list"); setEditingId(null); }}
        />
      </motion.div>
    );
  }

  return (
    <motion.div
      className="space-y-6"
      initial={{ opacity: 0, y: 12 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.3, ease: [0.16, 1, 0.3, 1] }}
    >
      {/* Header */}
      <div className="flex items-start justify-between">
        <div>
          <h1 className="text-2xl font-black" style={{ color: "#1C1C1E", letterSpacing: "-0.03em" }}>
            Roue de la Fortune
          </h1>
          <p className="mt-0.5 text-sm" style={{ color: "#8E8E93" }}>
            Créez des campagnes ludiques pour fidéliser vos client(e)s
          </p>
        </div>
        <button
          onClick={() => { setEditingId(null); setView("form"); }}
          className="flex items-center gap-2 rounded-2xl px-4 py-2.5 text-sm font-bold text-white"
          style={{ background: "linear-gradient(135deg, #5865F2, #7C84F5)" }}
        >
          <Plus className="h-4 w-4" />
          Nouvelle roue
        </button>
      </div>

      {/* Empty state */}
      {!loading && campaigns.length === 0 && (
        <div className="flex flex-col items-center justify-center rounded-3xl py-16 text-center"
          style={{ background: "#F8F9FA", border: "1px solid #E5E5EA" }}>
          <div className="mb-4 flex h-16 w-16 items-center justify-center rounded-2xl" style={{ background: "#EEF0FF" }}>
            <Dices className="h-8 w-8" style={{ color: "#5865F2" }} />
          </div>
          <p className="text-base font-bold" style={{ color: "#1C1C1E" }}>Aucune campagne</p>
          <p className="mt-1 text-sm" style={{ color: "#8E8E93" }}>Créez votre première roue de la fortune</p>
          <button
            onClick={() => { setEditingId(null); setView("form"); }}
            className="mt-6 rounded-2xl px-6 py-2.5 text-sm font-bold text-white"
            style={{ background: "linear-gradient(135deg, #5865F2, #7C84F5)" }}
          >
            Créer une roue
          </button>
        </div>
      )}

      {/* Loading skeleton */}
      {loading && (
        <div className="space-y-3 animate-pulse">
          {[0, 1, 2].map((i) => (
            <div key={i} className="h-20 rounded-2xl" style={{ background: "#F2F2F7" }} />
          ))}
        </div>
      )}

      {/* Campaign list */}
      {!loading && campaigns.length > 0 && (
        <motion.div
          className="space-y-3"
          variants={listContainer}
          initial="hidden"
          animate="show"
        >
          {campaigns.map((c) => {
            const status = STATUS_LABELS[c.status] ?? STATUS_LABELS.draft;
            const date = new Date(c.created_at).toLocaleDateString("fr-FR", {
              day: "numeric", month: "short", year: "numeric",
            });
            const isSentOrClosed = c.status === "sent" || c.status === "closed";
            return (
              <motion.div
                key={c.id}
                variants={listItem}
                className={`rounded-2xl p-4${isSentOrClosed ? " cursor-pointer transition-all hover:shadow-sm" : ""}`}
                style={{ background: "#FFFFFF", border: "1px solid #E5E5EA" }}
                onClick={isSentOrClosed ? () => openDetail(c.id) : undefined}
              >
                <div className="flex items-start gap-3">
                  {/* Icon */}
                  <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl" style={{ background: "#EEF0FF" }}>
                    <Dices className="h-5 w-5" style={{ color: "#5865F2" }} />
                  </div>

                  {/* Info */}
                  <div className="flex-1 min-w-0">
                    <div className="flex items-center gap-2 flex-wrap">
                      <span className="font-bold text-sm truncate" style={{ color: "#1C1C1E" }}>{c.title}</span>
                      <span className="shrink-0 rounded-full px-2 py-0.5 text-[10px] font-bold"
                        style={{ background: status.bg, color: status.color }}>
                        {status.label}
                      </span>
                    </div>
                    <div className="mt-1 flex items-center gap-3 text-xs" style={{ color: "#8E8E93" }}>
                      <span className="flex items-center gap-1">
                        <FileText className="h-3 w-3" />
                        {c.prizes.length} lot{c.prizes.length > 1 ? "s" : ""}
                      </span>
                      {isSentOrClosed && (
                        <>
                          <span className="flex items-center gap-1">
                            <Send className="h-3 w-3" />
                            {c.sent_count} envois
                          </span>
                          <span className="flex items-center gap-1">
                            <Target className="h-3 w-3" />
                            {c.winsCount} tours joués
                          </span>
                        </>
                      )}
                      <span>{date}</span>
                    </div>
                    {/* Color chips */}
                    <div className="mt-2 flex gap-1.5">
                      {c.prizes.slice(0, 6).map((p, i) => (
                        <div key={i} className="h-2 w-2 rounded-full" style={{ background: p.color || "#E5E5EA" }} />
                      ))}
                      {c.prizes.length > 6 && (
                        <span className="text-[10px]" style={{ color: "#AEAEB2" }}>+{c.prizes.length - 6}</span>
                      )}
                    </div>
                  </div>

                  {/* Actions */}
                  <div className="flex items-center gap-1 shrink-0" onClick={(e) => e.stopPropagation()}>
                    {c.status === "draft" && (
                      <>
                        <button
                          onClick={() => { setEditingId(c.id); setView("form"); }}
                          className="flex h-8 w-8 items-center justify-center rounded-lg transition-colors hover:bg-[#F2F2F7]"
                          title="Modifier"
                        >
                          <ChevronRight className="h-4 w-4" style={{ color: "#8E8E93" }} />
                        </button>
                        <button
                          onClick={() => handleDelete(c.id)}
                          className="flex h-8 w-8 items-center justify-center rounded-lg transition-colors hover:bg-[#FFE5E5]"
                          title="Supprimer"
                        >
                          <Trash2 className="h-3.5 w-3.5" style={{ color: "#FF3B30" }} />
                        </button>
                      </>
                    )}
                    {isSentOrClosed && (
                      <div className="flex items-center gap-1">
                        <span className="text-xs font-semibold tabular-nums" style={{ color: "#15803D" }}>
                          {c.sent_count > 0 ? `${Math.round((c.winsCount / c.sent_count) * 100)}% ont joué` : "—"}
                        </span>
                        <ChevronRight className="h-4 w-4" style={{ color: "#AEAEB2" }} />
                      </div>
                    )}
                  </div>
                </div>
              </motion.div>
            );
          })}
        </motion.div>
      )}

      {/* Loading spinner for detail */}
      {detailLoading && (
        <div className="fixed inset-0 z-40 bg-black/10 flex items-center justify-center">
          <div className="rounded-2xl px-6 py-4 text-sm font-medium" style={{ background: "#FFFFFF", border: "1px solid #E5E5EA", color: T.textTer }}>
            Chargement…
          </div>
        </div>
      )}

      {/* Error toast for detail */}
      {detailError && !detailLoading && (
        <div className="fixed inset-0 z-40 bg-black/10 flex items-center justify-center" onClick={() => setDetailError(null)}>
          <div className="rounded-2xl px-6 py-4 text-sm font-medium max-w-xs text-center" style={{ background: "#FFFFFF", border: "1px solid #FECACA", color: "#DC2626" }}>
            {detailError}
            <p className="mt-1 text-xs" style={{ color: "#AEAEB2" }}>Cliquez pour fermer</p>
          </div>
        </div>
      )}

      <AnimatePresence>
        {detail && <DetailPanel detail={detail} onClose={() => setDetail(null)} />}
      </AnimatePresence>
    </motion.div>
  );
}
