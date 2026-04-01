"use client";

import { useState, useTransition } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { useRouter } from "next/navigation";
import { Trash2, TriangleAlert } from "lucide-react";

interface Props {
  customerId: string;
  customerName: string;
}

export function CustomerDeleteButton({ customerId, customerName }: Props) {
  const [open, setOpen] = useState(false);
  const [isPending, startTransition] = useTransition();
  const [error, setError] = useState<string | null>(null);
  const router = useRouter();

  const handleDelete = () => {
    setError(null);
    startTransition(async () => {
      const res = await fetch(`/api/admin/customers/${customerId}`, { method: "DELETE" });
      if (!res.ok) {
        const d = await res.json();
        setError(d.error ?? "Erreur lors de la suppression.");
        return;
      }
      router.push("/admin/customers");
      router.refresh();
    });
  };

  return (
    <>
      <button
        onClick={() => setOpen(true)}
        className="flex items-center gap-2 rounded-xl px-3 py-2 text-sm font-medium transition-all hover:bg-[#FFF5F5]"
        style={{ color: "#FF3B30" }}
      >
        <Trash2 className="h-4 w-4" />
        Supprimer ce compte
      </button>

      <AnimatePresence>
      {open && (
        <motion.div
          className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/30"
          initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}
          transition={{ duration: 0.2 }}
        >
          <motion.div
            className="w-full max-w-sm rounded-2xl p-6 space-y-4"
            style={{ background: "#FFFFFF", border: "1px solid #E5E5EA", boxShadow: "0 8px 32px rgba(0,0,0,0.12)" }}
            initial={{ opacity: 0, scale: 0.97, y: 8 }} animate={{ opacity: 1, scale: 1, y: 0 }} exit={{ opacity: 0, scale: 0.97, y: 8 }}
            transition={{ type: "spring", damping: 28, stiffness: 320 }}
          >
            {/* Icône + titre */}
            <div className="flex items-start gap-3">
              <div
                className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full"
                style={{ background: "#FFE5E5" }}
              >
                <TriangleAlert className="h-5 w-5" style={{ color: "#FF3B30" }} />
              </div>
              <div>
                <p className="text-sm font-semibold" style={{ color: "#1C1C1E" }}>
                  Supprimer le compte client ?
                </p>
                <p className="mt-1 text-xs leading-relaxed" style={{ color: "#8E8E93" }}>
                  Le compte de <strong style={{ color: "#1C1C1E" }}>{customerName}</strong> sera
                  définitivement supprimé : visites, bons, données personnelles. Cette action est
                  irréversible.
                </p>
              </div>
            </div>

            {error && (
              <p className="text-xs rounded-xl px-3 py-2" style={{ background: "#FFE5E5", color: "#DC2626" }}>
                {error}
              </p>
            )}

            {/* Actions */}
            <div className="flex gap-2">
              <button
                onClick={() => { setOpen(false); setError(null); }}
                disabled={isPending}
                className="flex-1 rounded-xl py-2.5 text-sm font-medium transition-all"
                style={{ background: "#F2F2F7", color: "#1C1C1E" }}
              >
                Annuler
              </button>
              <button
                onClick={handleDelete}
                disabled={isPending}
                className="flex-1 rounded-xl py-2.5 text-sm font-semibold transition-all disabled:opacity-50"
                style={{ background: "#FF3B30", color: "#FFFFFF" }}
              >
                {isPending ? "Suppression…" : "Supprimer"}
              </button>
            </div>
          </motion.div>
        </motion.div>
      )}
      </AnimatePresence>
    </>
  );
}
