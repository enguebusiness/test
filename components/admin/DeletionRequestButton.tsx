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
      <p className="text-xs text-amber-600">
        Demande de suppression envoyée — en attente de validation admin
      </p>
    );
  }

  return (
    <>
      <button
        onClick={() => setOpen(true)}
        className="flex items-center gap-1.5 text-xs text-red-400 hover:text-red-600 transition-colors"
      >
        <Trash2 className="h-3.5 w-3.5" />
        Demander la suppression
      </button>

      {open && (
        <div className="fixed inset-0 z-50 flex items-end justify-center sm:items-center">
          {/* Backdrop */}
          <div
            className="absolute inset-0 bg-black/40"
            onClick={() => setOpen(false)}
          />

          {/* Modal */}
          <div className="relative w-full rounded-t-2xl bg-white p-6 shadow-xl sm:max-w-md sm:rounded-2xl">
            <div className="mb-4 flex items-start justify-between">
              <div>
                <p className="font-semibold text-gray-900">Demande de suppression</p>
                <p className="mt-0.5 text-sm text-gray-500">{customerName}</p>
              </div>
              <button
                onClick={() => setOpen(false)}
                className="text-gray-400 hover:text-gray-600"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            <p className="mb-4 text-sm text-gray-600">
              Cette demande sera transmise à l'administrateur pour vérification avant
              toute suppression. Conformément au RGPD, le compte et toutes les données
              associées seront définitivement effacés si la demande est approuvée.
            </p>

            <div className="mb-4">
              <label className="mb-1 block text-xs font-medium text-gray-500">
                Motif (facultatif)
              </label>
              <textarea
                value={reason}
                onChange={(e) => setReason(e.target.value)}
                rows={3}
                placeholder="Ex : demande explicite de la cliente"
                className="w-full rounded border border-gray-200 px-3 py-2 text-sm text-gray-900 placeholder-gray-400 focus:border-gray-400 focus:outline-none resize-none"
              />
            </div>

            {error && (
              <p className="mb-3 text-sm text-red-500">{error}</p>
            )}

            <div className="flex gap-2">
              <button
                onClick={() => setOpen(false)}
                className="flex-1 rounded border border-gray-200 py-2 text-sm text-gray-600 hover:bg-gray-50 transition-colors"
              >
                Annuler
              </button>
              <button
                onClick={handleSubmit}
                disabled={loading}
                className="flex-1 rounded bg-red-500 py-2 text-sm font-medium text-white hover:bg-red-600 disabled:opacity-50 transition-colors"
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
