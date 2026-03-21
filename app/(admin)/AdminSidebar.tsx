"use client";

import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import {
  LayoutDashboard,
  Users,
  Tag,
  Megaphone,
  Settings,
  LogOut,
  TrendingUp,
  Trash2,
  Shield,
  Store,
  ChevronDown,
  Gift,
} from "lucide-react";
import { getSupabaseBrowserClient } from "@/lib/supabase/client";
import { cn } from "@/lib/utils";

interface AdminSidebarProps {
  shopName: string;
  pendingDeletions?: number;
  pendingPromos?: number;
  isMultiShop?: boolean;
}

const navItems = [
  { href: "/admin/dashboard", label: "Vue d'ensemble", icon: LayoutDashboard },
  { href: "/admin/customers", label: "Base clients", icon: Users },
  { href: "/admin/vouchers", label: "Bons de réduction", icon: Tag },
  { href: "/admin/marketing", label: "Campagnes", icon: Megaphone },
  { href: "/admin/settings", label: "Configuration", icon: Settings },
  { href: "/admin/audit", label: "Audit", icon: Shield },
];

export function AdminSidebar({ shopName, pendingDeletions = 0, pendingPromos = 0, isMultiShop = false }: AdminSidebarProps) {
  const pathname = usePathname();
  const router = useRouter();

  const handleLogout = async () => {
    const supabase = getSupabaseBrowserClient();
    await supabase.auth.signOut();
    await fetch("/api/auth/select-shop", { method: "DELETE" });
    router.push("/login");
  };

  const handleSwitchShop = async () => {
    await fetch("/api/auth/select-shop", { method: "DELETE" });
    router.push("/shop-select");
  };

  return (
    <aside
      className="flex w-56 shrink-0 flex-col"
      style={{ background: "#07070f", borderRight: "0.5px solid rgba(229,229,229,0.12)" }}
    >
      {/* En-tête boutique */}
      <div
        className="flex h-14 items-center px-5"
        style={{ borderBottom: "0.5px solid rgba(229,229,229,0.1)" }}
      >
        <div className="flex items-center gap-2.5 min-w-0">
          <TrendingUp className="h-3.5 w-3.5 shrink-0" style={{ color: "rgba(229,229,229,0.3)" }} />
          <span className="text-sm font-medium truncate text-white" style={{ letterSpacing: "-0.01em" }}>
            {shopName}
          </span>
        </div>
        <span
          className="ml-auto shrink-0 rounded text-[9px] font-medium px-1.5 py-0.5 tracking-wide"
          style={{
            background: "rgba(229,229,229,0.06)",
            color: "rgba(229,229,229,0.4)",
            border: "0.5px solid rgba(229,229,229,0.13)",
          }}
        >
          Admin
        </span>
      </div>

      {/* Sélecteur multi-boutiques */}
      {isMultiShop && (
        <button
          onClick={handleSwitchShop}
          className="flex items-center gap-2 px-5 py-2.5 text-xs text-white/40 hover:text-white/70 transition-colors w-full text-left"
          style={{ borderBottom: "0.5px solid rgba(229,229,229,0.08)" }}
        >
          <Store className="h-3.5 w-3.5 shrink-0" />
          <span className="truncate">Changer de boutique</span>
          <ChevronDown className="h-3 w-3 ml-auto shrink-0" />
        </button>
      )}

      {/* Navigation */}
      <nav className="flex flex-1 flex-col gap-0.5 px-3 py-4">
        {navItems.map(({ href, label, icon: Icon }) => {
          const active = pathname === href || (href !== "/admin/dashboard" && pathname.startsWith(href));
          return (
            <Link
              key={href}
              href={href}
              className={cn(
                "flex items-center gap-2.5 rounded px-3 py-2 text-[13px] transition-colors",
                active
                  ? "bg-white/[0.08] text-white"
                  : "text-white/40 hover:text-white/70 hover:bg-white/[0.04]"
              )}
            >
              <Icon className="h-4 w-4 shrink-0" />
              {label}
            </Link>
          );
        })}

        {/* Récompenses personnalisées avec badge si demandes en attente */}
        {(() => {
          const href = "/admin/custom-promos";
          const active = pathname.startsWith(href);
          return (
            <Link
              href={href}
              className={cn(
                "flex items-center gap-2.5 rounded px-3 py-2 text-[13px] transition-colors",
                active
                  ? "bg-white/[0.08] text-white"
                  : "text-white/40 hover:text-white/70 hover:bg-white/[0.04]"
              )}
            >
              <Gift className="h-4 w-4 shrink-0" />
              <span className="flex-1">Récompenses</span>
              {pendingPromos > 0 && (
                <span
                  className={cn(
                    "ml-auto flex h-5 min-w-5 items-center justify-center rounded-full px-1.5 text-[10px] font-bold",
                    active
                      ? "bg-white/[0.12] text-white/70"
                      : "bg-amber-500/[0.2] text-amber-400"
                  )}
                >
                  {pendingPromos}
                </span>
              )}
            </Link>
          );
        })()}

        {/* Demandes de suppression avec badge si en attente */}
        {(() => {
          const href = "/admin/deletion-requests";
          const active = pathname.startsWith(href);
          return (
            <Link
              href={href}
              className={cn(
                "flex items-center gap-2.5 rounded px-3 py-2 text-[13px] transition-colors",
                active
                  ? "bg-white/[0.08] text-white"
                  : "text-white/40 hover:text-white/70 hover:bg-white/[0.04]"
              )}
            >
              <Trash2 className="h-4 w-4 shrink-0" />
              <span className="flex-1">Suppressions</span>
              {pendingDeletions > 0 && (
                <span
                  className={cn(
                    "ml-auto flex h-5 min-w-5 items-center justify-center rounded-full px-1.5 text-[10px] font-bold",
                    active
                      ? "bg-white/[0.12] text-white/70"
                      : "bg-red-500/[0.15] text-red-400"
                  )}
                >
                  {pendingDeletions}
                </span>
              )}
            </Link>
          );
        })()}
      </nav>

      {/* Déconnexion */}
      <div className="px-3 py-3" style={{ borderTop: "0.5px solid rgba(229,229,229,0.08)" }}>
        <button
          onClick={handleLogout}
          className="flex w-full items-center gap-2.5 rounded px-3 py-2 text-[13px] text-white/30 hover:text-white/60 hover:bg-white/[0.04] transition-colors"
        >
          <LogOut className="h-4 w-4 shrink-0" />
          Déconnexion
        </button>
      </div>
    </aside>
  );
}
