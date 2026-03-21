"use client";

import { useRouter } from "next/navigation";
import { LogOut } from "lucide-react";
import { getSupabaseBrowserClient } from "@/lib/supabase/client";
import { useSeller } from "@/hooks/useSeller";

interface SellerNavProps {
  shopName: string;
}

export function SellerNav({ shopName }: SellerNavProps) {
  const router = useRouter();
  const sellerName = useSeller();

  const handleLogout = async () => {
    const supabase = getSupabaseBrowserClient();
    await supabase.auth.signOut();
    sessionStorage.removeItem("seller_name");
    sessionStorage.removeItem("seller_last_activity");
    router.push("/login");
  };

  return (
    <header className="flex h-12 shrink-0 items-center justify-between border-b border-white/10 bg-black/20 px-4">
      <div className="flex items-center gap-2.5">
        <span className="text-sm font-semibold text-white/90">{shopName}</span>
        {sellerName && (
          <span className="rounded bg-white/10 px-2 py-0.5 text-xs text-white/60">
            {sellerName}
          </span>
        )}
      </div>
      <button
        onClick={handleLogout}
        className="flex items-center gap-1.5 rounded px-2 py-1 text-xs text-white/40 transition-colors hover:bg-white/10 hover:text-white/70"
      >
        <LogOut className="h-3.5 w-3.5" />
        Changer
      </button>
    </header>
  );
}
