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
  Trash2,
  Shield,
  Store,
  ChevronDown,
  Gift,
  Share2,
  Dices,
  Bot,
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
  { href: "/admin/wheel", label: "Roue Fortune", icon: Dices },
  { href: "/admin/automations", label: "Automatisations", icon: Bot },
  { href: "/admin/referral", label: "Parrainage", icon: Share2 },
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
      style={{ background: "#FFFFFF", borderRight: "1px solid #E5E5EA" }}
    >
      {/* En-tête boutique */}
      <div
        className="flex h-14 items-center px-5"
        style={{ borderBottom: "1px solid #F2F2F7" }}
      >
        <div className="min-w-0 flex-1">
          <span
            className="block truncate text-sm font-bold text-[#1C1C1E]"
            style={{ letterSpacing: "-0.01em" }}
          >
            {shopName}
          </span>
        </div>
        <span
          className="ml-2 shrink-0 rounded-md px-1.5 py-0.5 text-[9px] font-bold tracking-wide"
          style={{ background: "#EEF0FF", color: "#5865F2" }}
        >
          Admin
        </span>
      </div>

      {/* Sélecteur multi-boutiques */}
      {isMultiShop && (
        <button
          onClick={handleSwitchShop}
          className="flex items-center gap-2 px-5 py-2.5 text-xs text-[#8E8E93] hover:text-[#5865F2] transition-colors w-full text-left"
          style={{ borderBottom: "1px solid #F2F2F7" }}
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
                "flex items-center gap-2.5 rounded-xl px-3 py-2 text-[13px] font-medium transition-all",
                active
                  ? "text-[#5865F2]"
                  : "text-[#8E8E93] hover:text-[#1C1C1E] hover:bg-[#F2F2F7]"
              )}
              style={active ? { background: "#EEF0FF" } : undefined}
            >
              <Icon className="h-4 w-4 shrink-0" />
              {label}
            </Link>
          );
        })}

        {/* Récompenses personnalisées avec badge */}
        {(() => {
          const href = "/admin/custom-promos";
          const active = pathname.startsWith(href);
          return (
            <Link
              href={href}
              className={cn(
                "flex items-center gap-2.5 rounded-xl px-3 py-2 text-[13px] font-medium transition-all",
                active
                  ? "text-[#5865F2]"
                  : "text-[#8E8E93] hover:text-[#1C1C1E] hover:bg-[#F2F2F7]"
              )}
              style={active ? { background: "#EEF0FF" } : undefined}
            >
              <Gift className="h-4 w-4 shrink-0" />
              <span className="flex-1">Récompenses</span>
              {pendingPromos > 0 && (
                <span
                  className="ml-auto flex h-5 min-w-5 items-center justify-center rounded-full px-1.5 text-[10px] font-bold"
                  style={{ background: "#FFF3E0", color: "#FF9500" }}
                >
                  {pendingPromos}
                </span>
              )}
            </Link>
          );
        })()}

        {/* Demandes de suppression avec badge */}
        {(() => {
          const href = "/admin/deletion-requests";
          const active = pathname.startsWith(href);
          return (
            <Link
              href={href}
              className={cn(
                "flex items-center gap-2.5 rounded-xl px-3 py-2 text-[13px] font-medium transition-all",
                active
                  ? "text-[#5865F2]"
                  : "text-[#8E8E93] hover:text-[#1C1C1E] hover:bg-[#F2F2F7]"
              )}
              style={active ? { background: "#EEF0FF" } : undefined}
            >
              <Trash2 className="h-4 w-4 shrink-0" />
              <span className="flex-1">Suppressions</span>
              {pendingDeletions > 0 && (
                <span
                  className="ml-auto flex h-5 min-w-5 items-center justify-center rounded-full px-1.5 text-[10px] font-bold"
                  style={{ background: "#FFE5E5", color: "#FF3B30" }}
                >
                  {pendingDeletions}
                </span>
              )}
            </Link>
          );
        })()}
      </nav>

      {/* Déconnexion */}
      <div className="px-3 py-3" style={{ borderTop: "1px solid #F2F2F7" }}>
        <button
          onClick={handleLogout}
          className="flex w-full items-center gap-2.5 rounded-xl px-3 py-2 text-[13px] font-medium text-[#AEAEB2] hover:text-[#FF3B30] hover:bg-[#FFF5F5] transition-all"
        >
          <LogOut className="h-4 w-4 shrink-0" />
          Déconnexion
        </button>
      </div>
    </aside>
  );
}
