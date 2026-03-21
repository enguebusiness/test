"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { Trash2, X, Mail } from "lucide-react";

interface DeletionReviewButtonsProps {
  requestId: string;
  customerEmail?: string;
}

export function DeletionReviewButtons({ requestId, customerEmail }: DeletionReviewButtonsProps) {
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

  const btnBase = {
    border: "0.5px solid rgba(229,229,229,0.13)",
    background: "rgba(255,255,255,0.04)",
  };

  return (
    <div className="flex shrink-0 flex-col items-end gap-2">
      <div className="flex gap-2">
        {/* Contacter */}
        {customerEmail && (
          <a
            href={`mailto:${customerEmail}`}
            className="flex items-center gap-1.5 rounded px-3 py-1.5 text-xs text-white/40 hover:text-white/70 transition-colors"
            style={btnBase}
            title="Contacter le client"
          >
            <Mail className="h-3.5 w-3.5" />
            Contacter
          </a>
        )}
        {/* Refuser */}
        <button
          onClick={() => handle("reject")}
          disabled={!!loading}
          className="flex items-center gap-1.5 rounded px-3 py-1.5 text-xs text-white/40 hover:text-white/70 disabled:opacity-40 transition-colors"
          style={btnBase}
        >
          <X className="h-3.5 w-3.5" />
          {loading === "reject" ? "…" : "Refuser"}
        </button>
        {/* Confirmer suppression */}
        <button
          onClick={() => handle("approve")}
          disabled={!!loading}
          className="flex items-center gap-1.5 rounded px-3 py-1.5 text-xs font-medium disabled:opacity-40 transition-colors"
          style={{
            background: "rgba(239,68,68,0.12)",
            border: "0.5px solid rgba(239,68,68,0.25)",
            color: "rgba(252,165,165,0.85)",
          }}
        >
          <Trash2 className="h-3.5 w-3.5" />
          {loading === "approve" ? "…" : "Confirmer suppression"}
        </button>
      </div>
      {error && <p className="text-xs text-red-400">{error}</p>}
    </div>
  );
}
