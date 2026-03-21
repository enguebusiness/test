"use client";

import { useState } from "react";
import { Copy, Check, RefreshCw } from "lucide-react";
import { useRouter } from "next/navigation";

interface ShopDetailActionsProps {
  registrationUrl: string | null;
  shopId: string;
}

export function ShopDetailActions({ registrationUrl: initial, shopId }: ShopDetailActionsProps) {
  const [url, setUrl] = useState(initial);
  const [copied, setCopied] = useState(false);
  const [generating, setGenerating] = useState(false);
  const router = useRouter();

  const handleGenerate = async () => {
    setGenerating(true);
    const res = await fetch(`/api/supergestion59/shops/${shopId}/registration-token`, {
      method: "POST",
    });
    const data = await res.json();
    if (data.registrationUrl) {
      setUrl(data.registrationUrl);
      router.refresh();
    }
    setGenerating(false);
  };

  const handleCopy = () => {
    if (!url) return;
    navigator.clipboard.writeText(url);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  return (
    <div className="space-y-2">
      {url && (
        <div className="flex items-center gap-2 rounded-lg border border-gray-700 bg-gray-800 px-3 py-2">
          <span className="flex-1 truncate font-mono text-xs text-gray-300">{url}</span>
          <button
            onClick={handleCopy}
            className="shrink-0 rounded p-1 text-gray-400 hover:bg-gray-700 hover:text-gray-200 transition-colors"
          >
            {copied ? <Check className="h-3.5 w-3.5 text-green-400" /> : <Copy className="h-3.5 w-3.5" />}
          </button>
        </div>
      )}
      <button
        onClick={handleGenerate}
        disabled={generating}
        className="flex items-center gap-1.5 rounded border border-gray-700 px-3 py-1.5 text-xs text-gray-400 hover:bg-gray-800 hover:text-gray-200 disabled:opacity-50 transition-colors"
      >
        <RefreshCw className={`h-3.5 w-3.5 ${generating ? "animate-spin" : ""}`} />
        {url ? "Régénérer un lien" : "Générer un lien d'inscription"}
      </button>
      {url && (
        <p className="text-xs text-gray-600">Valable 7 jours — à usage unique.</p>
      )}
    </div>
  );
}
