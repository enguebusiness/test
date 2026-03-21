"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { Check, X } from "lucide-react";

interface DeletionReviewButtonsProps {
  requestId: string;
}

export function DeletionReviewButtons({ requestId }: DeletionReviewButtonsProps) {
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
    <div className="flex shrink-0 flex-col items-end gap-1">
      <div className="flex gap-2">
        <button
          onClick={() => handle("reject")}
          disabled={!!loading}
          className="flex items-center gap-1 rounded border border-gray-200 px-3 py-1.5 text-xs text-gray-500 hover:bg-gray-50 disabled:opacity-50 transition-colors"
        >
          <X className="h-3.5 w-3.5" />
          {loading === "reject" ? "…" : "Refuser"}
        </button>
        <button
          onClick={() => handle("approve")}
          disabled={!!loading}
          className="flex items-center gap-1 rounded bg-red-500 px-3 py-1.5 text-xs font-medium text-white hover:bg-red-600 disabled:opacity-50 transition-colors"
        >
          <Check className="h-3.5 w-3.5" />
          {loading === "approve" ? "…" : "Approuver"}
        </button>
      </div>
      {error && <p className="text-xs text-red-500">{error}</p>}
    </div>
  );
}
