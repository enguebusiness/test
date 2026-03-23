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
    <header
      className="flex h-12 shrink-0 items-center justify-between px-4"
      style={{ background: "#FFFFFF", borderBottom: "1px solid #E5E5EA" }}
    >
      <div className="flex items-center gap-2.5">
        <span className="text-sm font-semibold" style={{ color: "#1C1C1E" }}>{shopName}</span>
        {sellerName && (
          <span
            className="rounded-full px-2 py-0.5 text-xs"
            style={{ background: "#EEF0FF", color: "#5865F2" }}
          >
            {sellerName}
          </span>
        )}
      </div>
      <button
        onClick={handleLogout}
        className="flex items-center gap-1.5 rounded-xl px-2 py-1 text-xs transition-colors hover:bg-[#F2F2F7]"
        style={{ color: "#8E8E93" }}
      >
        <LogOut className="h-3.5 w-3.5" />
        Changer
      </button>
    </header>
  );
}
