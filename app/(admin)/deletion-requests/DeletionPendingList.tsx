"use client";

import { motion } from "framer-motion";
import { Shield } from "lucide-react";
import { listContainer, listItem } from "@/lib/motion";
import { DeletionReviewButtons } from "./DeletionReviewButtons";

const T = {
  text: "#1C1C1E", textSec: "#48484A", textTer: "#8E8E93", textQ: "#AEAEB2",
};

function anonymizeEmail(email: string): string {
  const [local, domain] = email.split("@");
  if (!domain || local.length <= 2) return `****@${domain ?? "?"}`;
  return `${local[0]}${"*".repeat(Math.max(2, local.length - 2))}${local[local.length - 1]}@${domain}`;
}

function daysLeft(createdAt: string): number {
  const deadline = new Date(createdAt).getTime() + 30 * 24 * 60 * 60 * 1000;
  return Math.max(0, Math.ceil((deadline - Date.now()) / (24 * 60 * 60 * 1000)));
}

function relativeTime(iso: string): string {
  const diff = Date.now() - new Date(iso).getTime();
  const d = Math.floor(diff / 86_400_000);
  if (d === 0) return "Aujourd'hui";
  if (d === 1) return "Hier";
  if (d < 30) return `Il y a ${d}j`;
  return new Intl.DateTimeFormat("fr-FR", { day: "numeric", month: "short", year: "numeric" }).format(new Date(iso));
}

interface PendingRequest {
  id: string;
  status: string;
  customer_id: string | null;
  customer_name: string | null;
  customer_email: string | null;
  requested_by_name: string | null;
  reason: string | null;
  created_at: string;
  reviewed_at: string | null;
  deletion_type: string | null;
}

export function DeletionPendingList({ pending }: { pending: PendingRequest[] }) {
  if (pending.length === 0) {
    return (
      <div className="bento-card flex flex-col items-center justify-center px-6 py-12 text-center">
        <div className="mb-4 flex h-12 w-12 items-center justify-center rounded-full" style={{ background: "#F2F2F7" }}>
          <Shield className="h-5 w-5" style={{ color: "#AEAEB2" }} />
        </div>
        <p className="text-sm font-medium" style={{ color: T.textTer }}>Aucune demande en attente</p>
        <p className="mt-1.5 text-xs max-w-xs" style={{ color: T.textQ }}>
          Les demandes d'effacement de vos client(e)s apparaissent ici. Vous disposez de 30 jours pour les traiter.
        </p>
      </div>
    );
  }

  return (
    <motion.div
      variants={listContainer}
      initial="hidden"
      animate="show"
      className="space-y-3"
    >
      {pending.map((req) => {
        const remaining = daysLeft(req.created_at);
        const urgent = remaining <= 7;
        return (
          <motion.div
            key={req.id}
            variants={listItem}
            className="rounded-2xl px-5 py-4"
            style={{
              background: urgent ? "#FFF5F5" : "#FFFFFF",
              border: `1px solid ${urgent ? "#FECACA" : "#E5E5EA"}`,
            }}
          >
            <div className="flex items-start justify-between gap-4 flex-wrap">
              <div className="min-w-0">
                <div className="flex items-center gap-2 flex-wrap">
                  <p className="font-semibold text-sm" style={{ color: T.text }}>
                    {req.customer_name ?? anonymizeEmail(req.customer_email ?? "")}
                  </p>
                  <span
                    className="rounded-full px-2 py-0.5 text-[10px] font-bold tabular-nums"
                    style={urgent
                      ? { background: "#FFE5E5", color: "#DC2626" }
                      : { background: "#F2F2F7", color: T.textTer }}
                  >
                    J-{remaining}
                  </span>
                </div>
                <p className="text-xs mt-0.5" style={{ color: T.textTer }}>
                  {anonymizeEmail(req.customer_email ?? "")}
                </p>
                <p className="mt-1.5 text-xs" style={{ color: T.textTer }}>
                  Demandé par{" "}
                  <span style={{ color: T.textSec, fontWeight: 500 }}>{req.requested_by_name}</span>
                  {" · "}{relativeTime(req.created_at)}
                </p>
                {req.reason && (
                  <p className="mt-2 rounded-xl px-3 py-1.5 text-xs italic" style={{ background: "#F2F2F7", color: T.textTer }}>
                    « {req.reason} »
                  </p>
                )}
                {!req.customer_id && (
                  <p className="mt-1.5 text-xs" style={{ color: "#FF9500" }}>Le compte a déjà été supprimé</p>
                )}
              </div>
              <DeletionReviewButtons requestId={req.id} customerEmail={req.customer_email ?? undefined} deletionType={req.deletion_type ?? "pseudonymise"} />
            </div>
          </motion.div>
        );
      })}
    </motion.div>
  );
}
