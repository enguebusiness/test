"use client";

import { useState } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { Link2, Copy, Check, RefreshCw } from "lucide-react";

const T = {
  text: "#1C1C1E", textTer: "#8E8E93", textQ: "#AEAEB2",
  accent: "#5865F2", accentLight: "#EEF0FF",
};

export function SellerInviteLink() {
  const [url, setUrl] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);
  const [copied, setCopied] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const handleGenerate = async () => {
    setLoading(true);
    setError(null);
    const res = await fetch("/api/admin/seller-registration-token", { method: "POST" });
    const data = await res.json();
    if (!res.ok) {
      setError(data.error ?? "Erreur serveur");
    } else {
      setUrl(data.registrationUrl);
    }
    setLoading(false);
  };

  const handleCopy = () => {
    if (!url) return;
    navigator.clipboard.writeText(url);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  return (
    <div className="space-y-3">
      <div className="flex items-center justify-between">
        <p className="text-xs" style={{ color: T.textQ }}>
          Lien à usage unique, valable 7 jours.
        </p>
        <button
          onClick={handleGenerate}
          disabled={loading}
          className="flex items-center gap-1.5 rounded-xl px-3 py-1.5 text-xs font-medium transition-all disabled:opacity-50"
          style={{ background: T.accentLight, border: "1px solid #C7CCFF", color: T.accent }}
        >
          <RefreshCw className={`h-3.5 w-3.5 ${loading ? "animate-spin" : ""}`} />
          {url ? "Régénérer" : "Générer"}
        </button>
      </div>

      <AnimatePresence>
      {url && (
        <motion.div
          key="url-box"
          className="flex items-center gap-2 rounded-xl px-3 py-2"
          style={{ background: "#FAFAFA", border: "1px solid #E5E5EA" }}
          initial={{ opacity: 0, y: 4 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -4 }}
          transition={{ duration: 0.2 }}
        >
          <Link2 className="h-3.5 w-3.5 shrink-0" style={{ color: T.textQ }} />
          <span className="flex-1 truncate font-mono text-xs" style={{ color: T.textTer }}>{url}</span>
          <button
            onClick={handleCopy}
            className="shrink-0 rounded-lg p-1 transition-colors hover:bg-[#F2F2F7]"
            style={{ color: T.textQ }}
            title="Copier"
          >
            {copied ? (
              <Check className="h-3.5 w-3.5" style={{ color: "#34C759" }} />
            ) : (
              <Copy className="h-3.5 w-3.5" />
            )}
          </button>
        </motion.div>
      )}
      </AnimatePresence>

      <AnimatePresence>
      {error && (
        <motion.p
          key="error"
          className="text-xs"
          style={{ color: "#DC2626" }}
          initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}
          transition={{ duration: 0.15 }}
        >{error}</motion.p>
      )}
      </AnimatePresence>
    </div>
  );
}
