"use client";

import { useState } from "react";
import { Link2, Copy, Check, RefreshCw } from "lucide-react";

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

  const cardStyle = {
    background: "rgba(255,255,255,0.03)",
    border: "0.5px solid rgba(229,229,229,0.1)",
  };

  return (
    <div className="glass-card rounded-xl p-4 space-y-3">
      <div className="flex items-center justify-between">
        <div>
          <p className="text-sm font-medium text-white/70">Lien d'accès vendeuses</p>
          <p className="text-xs text-white/30 mt-0.5">
            Lien à usage unique, valable 7 jours. Partagez-le avec vos vendeuses.
          </p>
        </div>
        <button
          onClick={handleGenerate}
          disabled={loading}
          className="flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-medium text-white/40 hover:text-white/70 disabled:opacity-50 transition-colors"
          style={cardStyle}
        >
          <RefreshCw className={`h-3.5 w-3.5 ${loading ? "animate-spin" : ""}`} />
          {url ? "Régénérer" : "Générer"}
        </button>
      </div>

      {url && (
        <div
          className="flex items-center gap-2 rounded-lg px-3 py-2"
          style={cardStyle}
        >
          <Link2 className="h-3.5 w-3.5 shrink-0 text-white/25" />
          <span className="flex-1 truncate font-mono text-xs text-white/45">{url}</span>
          <button
            onClick={handleCopy}
            className="shrink-0 rounded p-1 text-white/30 hover:text-white/60 transition-colors"
            title="Copier"
          >
            {copied ? (
              <Check className="h-3.5 w-3.5 text-emerald-400/70" />
            ) : (
              <Copy className="h-3.5 w-3.5" />
            )}
          </button>
        </div>
      )}

      {error && <p className="text-xs text-red-400/80">{error}</p>}
    </div>
  );
}
