"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { Power, LogIn, Loader2 } from "lucide-react";

interface Props {
  shopId: string;
  active: boolean;
  adminEmail: string;
}

export function ShopRowActions({ shopId, active, adminEmail }: Props) {
  const [loading, setLoading] = useState<"toggle" | "impersonate" | null>(null);
  const [error, setError] = useState<string | null>(null);
  const router = useRouter();

  const handleToggle = async () => {
    if (!confirm(`${active ? "Suspendre" : "Réactiver"} cette boutique ?`)) return;
    setLoading("toggle");
    setError(null);
    try {
      const res = await fetch(`/api/supergestion59/shops/${shopId}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ active: !active }),
      });
      if (!res.ok) throw new Error((await res.json()).error);
      router.refresh();
    } catch (e: unknown) {
      setError(e instanceof Error ? e.message : "Erreur");
    } finally {
      setLoading(null);
    }
  };

  const handleImpersonate = async () => {
    setLoading("impersonate");
    setError(null);
    try {
      const res = await fetch("/api/supergestion59/impersonate", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ shopId }),
      });
      if (!res.ok) throw new Error((await res.json()).error);
      const { url } = await res.json();
      window.location.href = url;
    } catch (e: unknown) {
      setError(e instanceof Error ? e.message : "Erreur");
      setLoading(null);
    }
  };

  return (
    <div className="flex items-center justify-end gap-2">
      {error && <span className="text-xs text-red-400">{error}</span>}
      <button
        onClick={handleImpersonate}
        disabled={!!loading}
        title={`Se connecter en tant que ${adminEmail}`}
        className="flex items-center gap-1 rounded border border-indigo-800 px-2.5 py-1 text-xs text-indigo-400 hover:bg-indigo-900 disabled:opacity-40 transition-colors"
      >
        {loading === "impersonate" ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : <LogIn className="h-3.5 w-3.5" />}
        Accès
      </button>
      <button
        onClick={handleToggle}
        disabled={!!loading}
        title={active ? "Suspendre l'accès" : "Réactiver l'accès"}
        className={`flex items-center gap-1 rounded border px-2.5 py-1 text-xs disabled:opacity-40 transition-colors ${
          active
            ? "border-red-900 text-red-400 hover:bg-red-900"
            : "border-green-900 text-green-400 hover:bg-green-900"
        }`}
      >
        {loading === "toggle" ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : <Power className="h-3.5 w-3.5" />}
        {active ? "Suspendre" : "Réactiver"}
      </button>
    </div>
  );
}
