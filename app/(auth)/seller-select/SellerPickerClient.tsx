"use client";

import { useRouter } from "next/navigation";
import { User } from "lucide-react";

interface Seller {
  id: string;
  name: string;
}

interface SellerPickerClientProps {
  sellers: Seller[];
}

export function SellerPickerClient({ sellers }: SellerPickerClientProps) {
  const router = useRouter();

  const handleSelect = (name: string) => {
    // Stocker le nom de la vendeuse avec un timestamp de dernière activité
    sessionStorage.setItem("seller_name", name);
    sessionStorage.setItem("seller_last_activity", Date.now().toString());
    router.push("/admin/dashboard");
  };

  if (sellers.length === 0) {
    return (
      <div className="text-center text-sm text-gray-400">
        Aucune vendeuse configurée.{" "}
        <a href="/admin/settings" className="underline">
          Configurer
        </a>
      </div>
    );
  }

  return (
    <div className="space-y-2">
      {sellers.map((seller) => (
        <button
          key={seller.id}
          onClick={() => handleSelect(seller.name)}
          className="flex w-full items-center gap-3 rounded border border-gray-100 bg-white px-4 py-3.5 text-left transition-colors hover:border-[var(--color-primary)] hover:bg-gray-50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--color-primary)]"
        >
          <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-[var(--color-primary)] text-white text-sm font-semibold">
            {seller.name[0].toUpperCase()}
          </div>
          <span className="text-sm font-medium text-gray-900">{seller.name}</span>
        </button>
      ))}
    </div>
  );
}
