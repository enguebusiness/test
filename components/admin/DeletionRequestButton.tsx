"use client";

import { useState } from "react";
import { Trash2, X } from "lucide-react";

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
      <p className="text-xs text-yellow-400/60">
        Demande de suppression envoyée — en attente de validation admin
      </p>
    );
  }

  return (
    <>
      <button
        onClick={() => setOpen(true)}
        className="flex items-center gap-1.5 text-xs text-red-400/60 hover:text-red-400/90 transition-colors"
      >
        <Trash2 className="h-3.5 w-3.5" />
        Demander la suppression
      </button>

      {open && (
        <div className="fixed inset-0 z-50 flex items-end justify-center sm:items-center">
          {/* Backdrop */}
          <div
            className="absolute inset-0 bg-black/60"
            onClick={() => setOpen(false)}
          />

          {/* Modal */}
          <div
            className="relative w-full rounded-t-2xl p-6 shadow-2xl sm:max-w-md sm:rounded-2xl"
            style={{
              background: "#0d0d1a",
              border: "0.5px solid rgba(229,229,229,0.13)",
            }}
          >
            <div className="mb-4 flex items-start justify-between">
              <div>
                <p className="font-semibold text-white/80">Demande de suppression</p>
                <p className="mt-0.5 text-sm text-white/40">{customerName}</p>
              </div>
              <button
                onClick={() => setOpen(false)}
                className="text-white/30 hover:text-white/60 transition-colors"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            <p className="mb-4 text-sm text-white/40">
              Cette demande sera transmise à l'administrateur pour vérification avant
              toute suppression. Conformément au RGPD, le compte et toutes les données
              associées seront définitivement effacés si la demande est approuvée.
            </p>

            <div className="mb-4">
              <label className="mb-1.5 block text-[10px] font-medium uppercase tracking-widest text-white/30">
                Motif (facultatif)
              </label>
              <textarea
                value={reason}
                onChange={(e) => setReason(e.target.value)}
                rows={3}
                placeholder="Ex : demande explicite de la cliente"
                className="w-full rounded-lg px-3 py-2 text-sm outline-none resize-none placeholder:text-white/20"
                style={{
                  background: "rgba(255,255,255,0.04)",
                  border: "0.5px solid rgba(229,229,229,0.13)",
                  color: "rgba(229,229,229,0.75)",
                }}
              />
            </div>

            {error && (
              <p className="mb-3 text-sm text-red-400/80">{error}</p>
            )}

            <div className="flex gap-2">
              <button
                onClick={() => setOpen(false)}
                className="flex-1 rounded-lg py-2 text-sm transition-colors"
                style={{
                  background: "rgba(255,255,255,0.04)",
                  border: "0.5px solid rgba(229,229,229,0.13)",
                  color: "rgba(229,229,229,0.45)",
                }}
              >
                Annuler
              </button>
              <button
                onClick={handleSubmit}
                disabled={loading}
                className="flex-1 rounded-lg py-2 text-sm font-medium disabled:opacity-50 transition-colors"
                style={{
                  background: "rgba(239,68,68,0.12)",
                  border: "0.5px solid rgba(239,68,68,0.25)",
                  color: "rgba(252,165,165,0.85)",
                }}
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
