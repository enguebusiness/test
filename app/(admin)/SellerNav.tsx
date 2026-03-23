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
      className="flex h-14 shrink-0 items-center justify-between px-4"
      style={{ background: "#FFFFFF", borderBottom: "1px solid #E5E5EA" }}
    >
      {/* Logo récurrence */}
      <div className="flex items-center gap-2">
        <div
          className="flex h-7 w-7 items-center justify-center rounded-full"
          style={{ background: "#5865F2" }}
        >
          <span className="text-[11px] font-black italic text-white">R</span>
        </div>
        <span
          className="text-base font-bold"
          style={{ color: "#1C1C1E", letterSpacing: "-0.02em" }}
        >
          récurrence
        </span>
      </div>

      {/* Seller profile + logout */}
      <div className="flex items-center gap-2.5">
        {sellerName && (
          <div className="flex items-center gap-2">
            <div
              className="flex h-8 w-8 items-center justify-center rounded-full text-xs font-bold"
              style={{ background: "#EEF0FF", color: "#5865F2" }}
            >
              {sellerName[0].toUpperCase()}
            </div>
            <div className="hidden sm:block leading-tight">
              <p className="text-xs font-semibold" style={{ color: "#1C1C1E" }}>{sellerName}</p>
              <p className="text-[10px]" style={{ color: "#8E8E93" }}>Vendeuse</p>
            </div>
          </div>
        )}
        <button
          onClick={handleLogout}
          className="flex h-8 w-8 items-center justify-center rounded-full transition-colors hover:bg-[#F2F2F7]"
          style={{ color: "#AEAEB2" }}
          title="Déconnexion"
        >
          <LogOut className="h-4 w-4" />
        </button>
      </div>
    </header>
  );
}
