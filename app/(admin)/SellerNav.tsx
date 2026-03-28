"use client";

import Image from "next/image";
import { useRouter } from "next/navigation";
import { LogOut } from "lucide-react";
import { getSupabaseBrowserClient } from "@/lib/supabase/client";
import { useSeller } from "@/hooks/useSeller";

interface SellerNavProps {
  shopName: string;
}

export function SellerNav({ shopName: _ }: SellerNavProps) {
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
      className="flex h-14 shrink-0 items-center px-4"
      style={{ background: "#FFFFFF", borderBottom: "1px solid #EBEBED" }}
    >
      {/* Logo — gauche */}
      <div className="flex flex-1 items-center">
        <Image src="/logo-recurrence.png" alt="Récurrence" width={120} height={26} style={{ objectFit: "contain" }} priority />
      </div>

      {/* Vendeur(euse) — centre */}
      {sellerName && (
        <div className="flex flex-col items-center gap-0.5">
          <div
            className="flex h-8 w-8 items-center justify-center rounded-full text-sm font-black"
            style={{ background: "#EEF0FF", color: "#5865F2" }}
          >
            {sellerName[0].toUpperCase()}
          </div>
          <div className="text-center leading-none">
            <p className="text-[11px] font-semibold" style={{ color: "#1C1C1E" }}>{sellerName}</p>
            <p className="text-[9px]" style={{ color: "#AEAEB2" }}>Vendeur(euse)</p>
          </div>
        </div>
      )}

      {/* Déconnexion — droite */}
      <div className="flex flex-1 justify-end">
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
