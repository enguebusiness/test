"use client";

import { useState } from "react";
import Link from "next/link";
import { ChevronDown, ChevronUp, ExternalLink, RefreshCcw } from "lucide-react";
import type { ReuseData } from "./CampaignForm";
import { motion, AnimatePresence } from "framer-motion";
import { listContainer, listItem } from "@/lib/motion";

export interface Campaign {
  id: string;
  title: string;
  message: string;
  status: string;
  sent_count: number | null;
  target_tags: string[] | null;
  channel: string | null;
  sent_at: string | null;
  created_at: string;
  open_count: number;
  scheduled_at: string | null;
}

interface Recipient {
  id: string;
  first_name: string | null;
  last_name: string | null;
  visit_count: number | null;
  email: string;
}

const T = {
  text: "#1C1C1E", textSec: "#48484A", textTer: "#8E8E93", textQ: "#AEAEB2",
  accent: "#5865F2", accentLight: "#EEF0FF",
};

function initials(c: Recipient): string {
  const f = c.first_name?.[0]?.toUpperCase() ?? "";
  const l = c.last_name?.[0]?.toUpperCase() ?? "";
  return f + l || c.email[0].toUpperCase();
}

function fullName(c: Recipient): string {
  return [c.first_name, c.last_name].filter(Boolean).join(" ") || c.email;
}

export function CampaignHistory({ campaigns, onReuse }: { campaigns: Campaign[]; onReuse?: (data: ReuseData) => void }) {
  const [expanded, setExpanded] = useState<string | null>(null);
  const [recipients, setRecipients] = useState<Record<string, { list: Recipient[]; total: number }>>({});
  const [loading, setLoading] = useState<Record<string, boolean>>({});

  const toggle = async (campaignId: string) => {
    if (expanded === campaignId) { setExpanded(null); return; }
    setExpanded(campaignId);
    if (recipients[campaignId]) return;
    setLoading((p) => ({ ...p, [campaignId]: true }));
    try {
      const res = await fetch(`/api/marketing/campaigns/${campaignId}/recipients`);
      if (res.ok) {
        const data = await res.json();
        setRecipients((p) => ({ ...p, [campaignId]: { list: data.recipients, total: data.total } }));
      }
    } finally {
      setLoading((p) => ({ ...p, [campaignId]: false }));
    }
  };

  return (
    <motion.div
      className="rounded-3xl overflow-hidden"
      style={{ border: "1px solid #E5E5EA", background: "#FFFFFF" }}
      variants={listContainer}
      initial="hidden"
      animate="show"
    >
      {campaigns.map((c, idx) => {
        const channelLabel =
          c.channel === "push" ? "Notification" :
          c.channel === "both" ? "Email + Notif." : "Email";
        const channelColor =
          c.channel === "push" ? { background: "#FFF3E0", color: "#FF9500" } :
          c.channel === "both" ? { background: "#EEF0FF", color: T.accent } :
          { background: "#E8F4FF", color: "#0A84FF" };
        const sentDate = c.sent_at
          ? new Date(c.sent_at).toLocaleDateString("fr-FR", { day: "numeric", month: "short", year: "numeric" })
          : c.scheduled_at
          ? new Date(c.scheduled_at).toLocaleDateString("fr-FR", { day: "numeric", month: "short", hour: "2-digit", minute: "2-digit" })
          : new Date(c.created_at).toLocaleDateString("fr-FR", { day: "numeric", month: "short", year: "numeric" });
        const openRate = c.status === "sent" && (c.sent_count ?? 0) > 0 && c.open_count > 0
          ? Math.round((c.open_count / (c.sent_count ?? 1)) * 100)
          : null;
        const isOpen = expanded === c.id;
        const rec = recipients[c.id];

        return (
          <motion.div key={c.id} variants={listItem} style={idx > 0 ? { borderTop: "1px solid #F2F2F7" } : undefined}>
            {/* Campaign row */}
            <div className="flex items-start gap-3 px-4 py-3.5">
              <div className="min-w-0 flex-1">
                <p className="text-sm font-semibold truncate" style={{ color: T.text }}>{c.title}</p>
                <p className="mt-0.5 text-xs truncate" style={{ color: T.textTer }}>{c.message}</p>
                <div className="mt-2 flex flex-wrap items-center gap-1.5">
                  {c.status === "sent" ? (
                    <span className="rounded-full px-2 py-0.5 text-[10px] font-semibold" style={{ background: "#E8FAF0", color: "#15803D" }}>Envoyé</span>
                  ) : c.status === "scheduled" ? (
                    <span className="rounded-full px-2 py-0.5 text-[10px] font-semibold" style={{ background: "#FFF3E0", color: "#FF9500" }}>
                      Planifié · {c.scheduled_at ? new Date(c.scheduled_at).toLocaleDateString("fr-FR", { day: "numeric", month: "short", hour: "2-digit", minute: "2-digit" }) : ""}
                    </span>
                  ) : (
                    <span className="rounded-full px-2 py-0.5 text-[10px] font-medium" style={{ background: "#F2F2F7", color: T.textTer }}>Brouillon</span>
                  )}
                  <span className="rounded-full px-2 py-0.5 text-[10px] font-medium" style={channelColor}>{channelLabel}</span>
                  {(c.target_tags as string[] | null)?.length && (
                    <span className="rounded-full px-2 py-0.5 text-[10px]" style={{ background: "#F2F2F7", color: T.textQ }}>
                      {(c.target_tags as string[]).join(", ")}
                    </span>
                  )}
                  <span className="text-[10px]" style={{ color: T.textQ }}>{sentDate}</span>
                </div>
              </div>

              {/* Stats + expand */}
              {c.status === "sent" && (
                <div className="shrink-0 flex flex-col items-end gap-1">
                  <div className="text-right">
                    <p className="text-xl font-black tabular-nums leading-none" style={{ color: T.text }}>{c.sent_count}</p>
                    <p className="text-[10px]" style={{ color: T.textQ }}>envoi{(c.sent_count ?? 0) > 1 ? "s" : ""}</p>
                  </div>
                  {openRate !== null && (
                    <div className="text-right">
                      <p className="text-sm font-bold tabular-nums leading-none" style={{ color: "#15803D" }}>{openRate}%</p>
                      <p className="text-[10px]" style={{ color: T.textQ }}>ouvertures</p>
                    </div>
                  )}
                  {(c.sent_count ?? 0) > 0 && (
                    <button
                      onClick={() => toggle(c.id)}
                      className="mt-1 flex items-center gap-1 rounded-xl px-2.5 py-1.5 text-[11px] font-semibold transition-all"
                      style={{ background: isOpen ? T.accentLight : "#F2F2F7", color: isOpen ? T.accent : T.textTer }}>
                      {isOpen ? <ChevronUp className="h-3 w-3" /> : <ChevronDown className="h-3 w-3" />}
                      Voir les clients
                    </button>
                  )}
                  {c.status === "sent" && onReuse && (
                    <button
                      onClick={() => onReuse({ title: c.title, message: c.message, channel: (c.channel === "sms" ? "sms" : "email") as "email" | "sms" })}
                      className="flex items-center gap-1 rounded-xl px-2.5 py-1.5 text-[11px] font-semibold transition-all"
                      style={{ background: "#F2F2F7", color: T.textTer }}
                    >
                      <RefreshCcw className="h-3 w-3" />
                      Réutiliser
                    </button>
                  )}
                </div>
              )}
            </div>

            {/* Recipients panel */}
            <AnimatePresence>
            {isOpen && (
              <motion.div
                key="recipients"
                initial={{ opacity: 0, height: 0 }}
                animate={{ opacity: 1, height: "auto" }}
                exit={{ opacity: 0, height: 0 }}
                transition={{ type: "spring", damping: 30, stiffness: 200 }}
                style={{ borderTop: "1px solid #F2F2F7", background: "#FAFAFA", overflow: "hidden" }}
              >
                {loading[c.id] && (
                  <div className="flex items-center justify-center py-5">
                    <div className="h-5 w-5 rounded-full border-2 border-t-transparent animate-spin" style={{ borderColor: "#E5E5EA", borderTopColor: T.accent }} />
                  </div>
                )}

                {!loading[c.id] && rec && rec.list.length === 0 && (
                  <p className="px-5 py-4 text-xs" style={{ color: T.textQ }}>
                    {rec.total > 0
                      ? `${rec.total} destinataires — données détaillées non disponibles (campagne antérieure)`
                      : "Aucun destinataire enregistré"}
                  </p>
                )}

                {!loading[c.id] && rec && rec.list.length > 0 && (
                  <div className="px-4 py-3">
                    {rec.total > rec.list.length && (
                      <p className="mb-2 text-[10px]" style={{ color: T.textQ }}>
                        {rec.list.length} affiché{rec.list.length > 1 ? "s" : ""} sur {rec.total} au total
                      </p>
                    )}
                    <div className="space-y-1">
                      {rec.list.map((r) => (
                        <Link key={r.id} href={`/admin/customers/${r.id}`}
                          className="flex items-center gap-3 rounded-xl px-3 py-2 transition-all hover:bg-[#EEF0FF] group">
                          {/* Avatar */}
                          <div className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full text-xs font-bold"
                            style={{ background: T.accentLight, color: T.accent }}>
                            {initials(r)}
                          </div>
                          {/* Name */}
                          <div className="flex-1 min-w-0">
                            <p className="text-xs font-semibold truncate" style={{ color: T.text }}>{fullName(r)}</p>
                            {r.visit_count != null && (
                              <p className="text-[10px]" style={{ color: T.textQ }}>{r.visit_count} passage{r.visit_count > 1 ? "s" : ""}</p>
                            )}
                          </div>
                          <ExternalLink className="h-3 w-3 shrink-0 opacity-0 group-hover:opacity-60 transition-opacity" style={{ color: T.accent }} />
                        </Link>
                      ))}
                    </div>
                  </div>
                )}
              </motion.div>
            )}
            </AnimatePresence>
          </motion.div>
        );
      })}
    </motion.div>
  );
}
