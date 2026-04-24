"use client";

import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import { LogOut, LayoutDashboard } from "lucide-react";
import { useSeller } from "@/hooks/useSeller";

interface SellerNavProps {
  shopName: string;
  shopId?: string;
  isAdminOverride?: boolean;
  platformLogoUrl?: string | null;
}

export function SellerNav({ shopName: _, shopId, isAdminOverride, platformLogoUrl }: SellerNavProps) {
  const router = useRouter();
  const sellerName = useSeller();
  const [todayCount, setTodayCount] = useState(0);

  useEffect(() => {
    const load = async () => {
      if (!shopId) return;
      const start = new Date(); start.setHours(0, 0, 0, 0);
      const end   = new Date(); end.setHours(23, 59, 59, 999);
      try {
        const res = await fetch(`/api/visits/count?from=${encodeURIComponent(start.toISOString())}&to=${encodeURIComponent(end.toISOString())}`);
        if (res.ok) { const d = await res.json(); setTodayCount(d.count ?? 0); }
      } catch { /* */ }
    };
    load();
    const handler = () => setTodayCount(n => n + 1);
    window.addEventListener("sellerVisitAdded", handler);
    return () => window.removeEventListener("sellerVisitAdded", handler);
  }, [shopId]);

  const handleLogout = async () => {
    sessionStorage.removeItem("seller_name");
    sessionStorage.removeItem("seller_last_activity");
    await fetch("/api/auth/logout", { method: "POST" });
    router.push("/login");
  };

  const handleSwitchToAdmin = async () => {
    await fetch("/api/admin/view-mode", { method: "DELETE" });
    window.location.href = "/admin/dashboard";
  };

  return (
    <header
      className="flex h-14 shrink-0 items-center px-4"
      style={{ background: "#FFFFFF", borderBottom: "1px solid #EBEBED" }}
    >
      {/* Logo — gauche */}
      <div className="flex flex-1 items-center">
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img src={platformLogoUrl ?? "/logo-recurrence.png"} alt="Récurrence" style={{ height: 40, width: "auto", maxWidth: 160, objectFit: "contain" }} />
      </div>

      {/* Vendeur(euse) + compteur — centre */}
      {sellerName && (
        <div className="flex items-center gap-3">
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
          {todayCount > 0 && (
            <div className="flex flex-col items-center">
              <p className="text-lg font-black tabular-nums leading-none" style={{ color: "#1C1C1E" }}>{todayCount}</p>
              <p className="text-[9px]" style={{ color: "#AEAEB2" }}>aujourd'hui</p>
            </div>
          )}
        </div>
      )}

      {/* Actions — droite */}
      <div className="flex flex-1 items-center justify-end gap-2">
        {isAdminOverride && (
          <button
            onClick={handleSwitchToAdmin}
            className="flex items-center gap-1.5 rounded-xl px-3 py-1.5 text-[11px] font-bold transition-colors"
            style={{ background: "#EEF0FF", color: "#5865F2" }}
            title="Revenir à la vue gérant"
          >
            <LayoutDashboard className="h-3.5 w-3.5" />
            Vue gérant
          </button>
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
