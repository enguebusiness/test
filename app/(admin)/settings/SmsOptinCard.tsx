"use client";

import { useState } from "react";
import { MessageSquare, Check, Loader2 } from "lucide-react";
import { motion } from "framer-motion";
import { pageEnter } from "@/lib/motion";

export function SmsOptinCard() {
  const [status, setStatus] = useState<"idle" | "loading" | "done" | "error">("idle");
  const [result, setResult] = useState<{ updated: number; total: number } | null>(null);

  const handleOptIn = async () => {
    setStatus("loading");
    try {
      const res = await fetch("/api/admin/sms/bulk-optin", { method: "POST" });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error ?? "Erreur");
      setResult(data);
      setStatus("done");
    } catch {
      setStatus("error");
    }
  };

  return (
    <motion.div {...pageEnter} className="bento-card p-4 space-y-3">
      <div className="flex items-center gap-2">
        <MessageSquare className="h-4 w-4" style={{ color: "#5865F2" }} />
        <p className="text-sm font-semibold" style={{ color: "#1C1C1E" }}>
          Rappels SMS J&#8209;1
        </p>
      </div>
      <p className="text-xs" style={{ color: "#8E8E93", lineHeight: "18px" }}>
        Active les rappels par SMS pour tous vos clients ayant un numéro de téléphone enregistré.
        Le numéro sera normalisé automatiquement (format international).
      </p>

      {status === "done" && result && (
        <div className="flex items-center gap-2 rounded-xl px-3 py-2" style={{ background: "#F0FDF4" }}>
          <Check className="h-4 w-4 shrink-0" style={{ color: "#22C55E" }} />
          <p className="text-xs font-semibold" style={{ color: "#15803D" }}>
            {result.updated} client{result.updated > 1 ? "s" : ""} activé{result.updated > 1 ? "s" : ""} sur {result.total} numéros valides
          </p>
        </div>
      )}

      {status === "error" && (
        <p className="text-xs" style={{ color: "#FF3B30" }}>Erreur — réessayez.</p>
      )}

      {status !== "done" && (
        <button
          onClick={handleOptIn}
          disabled={status === "loading"}
          className="flex items-center gap-2 rounded-xl px-4 py-2.5 text-sm font-semibold text-white transition-all disabled:opacity-50 active:scale-95"
          style={{ background: "#5865F2" }}
        >
          {status === "loading" ? (
            <Loader2 className="h-4 w-4 animate-spin" />
          ) : (
            <MessageSquare className="h-4 w-4" />
          )}
          Activer les SMS pour tous les clients
        </button>
      )}
    </motion.div>
  );
}
