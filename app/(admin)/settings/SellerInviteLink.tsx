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

  return (
    <div className="rounded border border-gray-100 bg-white p-4 space-y-3">
      <div className="flex items-center justify-between">
        <div>
          <p className="text-sm font-medium text-gray-700">Lien d'accès vendeuses</p>
          <p className="text-xs text-gray-400 mt-0.5">
            Lien à usage unique, valable 7 jours. Partagez-le avec vos vendeuses.
          </p>
        </div>
        <button
          onClick={handleGenerate}
          disabled={loading}
          className="flex items-center gap-1.5 rounded border border-gray-200 px-3 py-1.5 text-xs font-medium text-gray-600 hover:bg-gray-50 disabled:opacity-50 transition-colors"
        >
          <RefreshCw className={`h-3.5 w-3.5 ${loading ? "animate-spin" : ""}`} />
          {url ? "Régénérer" : "Générer"}
        </button>
      </div>

      {url && (
        <div className="flex items-center gap-2 rounded-lg bg-gray-50 border border-gray-100 px-3 py-2">
          <Link2 className="h-3.5 w-3.5 shrink-0 text-gray-400" />
          <span className="flex-1 truncate font-mono text-xs text-gray-600">{url}</span>
          <button
            onClick={handleCopy}
            className="shrink-0 rounded p-1 text-gray-400 hover:bg-gray-200 hover:text-gray-600 transition-colors"
            title="Copier"
          >
            {copied ? <Check className="h-3.5 w-3.5 text-green-500" /> : <Copy className="h-3.5 w-3.5" />}
          </button>
        </div>
      )}

      {error && <p className="text-xs text-red-600">{error}</p>}
    </div>
  );
}
