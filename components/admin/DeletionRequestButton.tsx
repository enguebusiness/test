"use client";

import { useState } from "react";
import { Trash2, X } from "lucide-react";

const T = {
  text: "#1C1C1E", textTer: "#8E8E93", textQ: "#AEAEB2",
};

interface DeletionRequestButtonProps {
  customerId: string;
  customerName: string;
  hasPendingRequest: boolean;
}

export function DeletionRequestButton({
  customerId,
  customerName,
  hasPendingRequest,
}: DeletionRequestButtonProps) {
  const [open, setOpen] = useState(false);
  const [reason, setReason] = useState("");
  const [loading, setLoading] = useState(false);
  const [done, setDone] = useState(hasPendingRequest);
  const [error, setError] = useState<string | null>(null);

  const handleSubmit = async () => {
    setLoading(true);
    setError(null);
    try {
      const res = await fetch(`/api/customers/${customerId}/deletion-request`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ reason: reason.trim() || undefined }),
      });
      if (!res.ok) {
        const data = await res.json();
        setError(data.error ?? "Erreur lors de l'envoi.");
        return;
      }
      setDone(true);
      setOpen(false);
    } catch {
      setError("Erreur réseau.");
    } finally {
      setLoading(false);
    }
  };

  if (done) {
    return (
      <p className="text-xs" style={{ color: "#FF9500" }}>
        Demande de suppression envoyée — en attente de validation admin
      </p>
    );
  }

  return (
    <>
      <button
        onClick={() => setOpen(true)}
        className="flex items-center gap-1.5 text-xs transition-colors hover:opacity-70"
        style={{ color: "#FF3B30" }}
      >
        <Trash2 className="h-3.5 w-3.5" />
        Demander la suppression
      </button>

      {open && (
        <div className="fixed inset-0 z-50 flex items-end justify-center sm:items-center">
          <div className="absolute inset-0 bg-black/40" onClick={() => setOpen(false)} />

          <div
            className="relative w-full rounded-t-2xl p-6 sm:max-w-md sm:rounded-2xl"
            style={{ background: "#FFFFFF", border: "1px solid #E5E5EA" }}
          >
            <div className="mb-4 flex items-start justify-between">
              <div>
                <p className="font-semibold" style={{ color: T.text }}>Demande de suppression</p>
                <p className="mt-0.5 text-sm" style={{ color: T.textTer }}>{customerName}</p>
              </div>
              <button
                onClick={() => setOpen(false)}
                className="rounded-lg p-1 transition-colors hover:bg-[#F2F2F7]"
                style={{ color: T.textQ }}
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            <p className="mb-4 text-sm" style={{ color: T.textTer }}>
              Cette demande sera transmise à l'administrateur pour vérification avant
              toute suppression. Conformément au RGPD, le compte et toutes les données
              associées seront définitivement effacés si la demande est approuvée.
            </p>

            <div className="mb-4">
              <label className="mb-1.5 block text-[10px] font-semibold uppercase tracking-widest" style={{ color: T.textQ }}>
                Motif (facultatif)
              </label>
              <textarea
                value={reason}
                onChange={(e) => setReason(e.target.value)}
                rows={3}
                placeholder="Ex : demande explicite du/de la client(e)"
                className="w-full rounded-xl px-3 py-2 text-sm outline-none resize-none placeholder:text-[#AEAEB2]"
                style={{ background: "#FAFAFA", border: "1px solid #E5E5EA", color: T.text }}
              />
            </div>

            {error && <p className="mb-3 text-sm" style={{ color: "#DC2626" }}>{error}</p>}

            <div className="flex gap-2">
              <button
                onClick={() => setOpen(false)}
                className="flex-1 rounded-xl py-2 text-sm transition-colors hover:bg-[#F2F2F7]"
                style={{ background: "#FAFAFA", border: "1px solid #E5E5EA", color: T.textTer }}
              >
                Annuler
              </button>
              <button
                onClick={handleSubmit}
                disabled={loading}
                className="flex-1 rounded-xl py-2 text-sm font-semibold disabled:opacity-50 transition-all hover:opacity-80"
                style={{ background: "#FFE5E5", border: "1px solid #FECACA", color: "#DC2626" }}
              >
                {loading ? "Envoi…" : "Envoyer la demande"}
              </button>
            </div>
          </div>
        </div>
      )}
    </>
  );
}
