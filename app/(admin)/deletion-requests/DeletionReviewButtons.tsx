"use client";

import { useState } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { useRouter } from "next/navigation";
import { ShieldCheck, Trash2, X, Mail } from "lucide-react";

interface DeletionReviewButtonsProps {
  requestId: string;
  customerEmail?: string;
  deletionType?: string;
}

export function DeletionReviewButtons({ requestId, customerEmail, deletionType = "pseudonymise" }: DeletionReviewButtonsProps) {
  const [loading, setLoading] = useState<"approve" | "reject" | null>(null);
  const [error, setError] = useState<string | null>(null);
  const router = useRouter();

  const handle = async (action: "approve" | "reject") => {
    setLoading(action);
    setError(null);
    try {
      const res = await fetch(`/api/admin/deletion-requests/${requestId}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ action }),
      });
      if (!res.ok) {
        const data = await res.json();
        setError(data.error ?? "Erreur.");
        return;
      }
      router.refresh();
    } catch {
      setError("Erreur réseau.");
    } finally {
      setLoading(null);
    }
  };

  return (
    <div className="flex shrink-0 flex-col items-end gap-2">
      <div className="flex gap-2">
        {customerEmail && (
          <a
            href={`mailto:${customerEmail}`}
            className="flex items-center gap-1.5 rounded-xl px-3 py-1.5 text-xs font-medium transition-all hover:opacity-70"
            style={{ background: "#FAFAFA", border: "1px solid #E5E5EA", color: "#8E8E93" }}
            title="Contacter le client"
          >
            <Mail className="h-3.5 w-3.5" />
            Contacter
          </a>
        )}
        <button
          onClick={() => handle("reject")}
          disabled={!!loading}
          className="flex items-center gap-1.5 rounded-xl px-3 py-1.5 text-xs font-medium transition-all disabled:opacity-40 hover:opacity-70"
          style={{ background: "#FAFAFA", border: "1px solid #E5E5EA", color: "#8E8E93" }}
        >
          <X className="h-3.5 w-3.5" />
          {loading === "reject" ? "…" : "Refuser"}
        </button>
        <button
          onClick={() => handle("approve")}
          disabled={!!loading}
          className="flex items-center gap-1.5 rounded-xl px-3 py-1.5 text-xs font-semibold disabled:opacity-40 transition-all hover:opacity-70"
          style={deletionType === "full_delete"
            ? { background: "#FEE2E2", border: "1px solid #FECACA", color: "#B91C1C" }
            : { background: "#FFF3CD", border: "1px solid #FDE68A", color: "#92400E" }}
        >
          {deletionType === "full_delete"
            ? <><Trash2 className="h-3.5 w-3.5" />{loading === "approve" ? "…" : "Supprimer"}</>
            : <><ShieldCheck className="h-3.5 w-3.5" />{loading === "approve" ? "…" : "Pseudonymiser"}</>
          }
        </button>
      </div>
      <AnimatePresence>
        {error && (
          <motion.p
            key="err"
            className="text-xs"
            style={{ color: "#DC2626" }}
            initial={{ opacity: 0, y: -4 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0 }}
            transition={{ duration: 0.15 }}
          >{error}</motion.p>
        )}
      </AnimatePresence>
    </div>
  );
}
