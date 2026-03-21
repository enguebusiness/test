"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { Store } from "lucide-react";

interface Shop {
  id: string;
  name: string;
}

export function ShopPickerClient({ shops }: { shops: Shop[] }) {
  const [loading, setLoading] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const router = useRouter();

  const handleSelect = async (shopId: string) => {
    setLoading(shopId);
    setError(null);

    const res = await fetch("/api/auth/select-shop", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ shopId }),
    });

    if (!res.ok) {
      setError("Erreur lors de la sélection.");
      setLoading(null);
      return;
    }

    router.push("/admin/dashboard");
  };

  return (
    <div className="space-y-2">
      {shops.map((shop) => (
        <button
          key={shop.id}
          onClick={() => handleSelect(shop.id)}
          disabled={!!loading}
          className="flex w-full items-center gap-3 rounded border border-gray-100 bg-white px-4 py-3.5 text-left transition-colors hover:border-[var(--color-primary)] hover:bg-gray-50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--color-primary)] disabled:opacity-60"
        >
          <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-[var(--color-primary)] text-white">
            <Store className="h-4 w-4" />
          </div>
          <span className="text-sm font-medium text-gray-900">
            {loading === shop.id ? "Connexion…" : shop.name}
          </span>
        </button>
      ))}
      {error && <p className="text-sm text-red-600">{error}</p>}
    </div>
  );
}
