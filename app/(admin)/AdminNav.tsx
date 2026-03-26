"use client";

import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { Users, LayoutDashboard, Tag, LogOut, Megaphone, Settings } from "lucide-react";
import { getSupabaseBrowserClient } from "@/lib/supabase/client";
import { useSeller } from "@/hooks/useSeller";
import { cn } from "@/lib/utils";
import type { UserRole } from "@/types/database";

interface AdminNavProps {
  shopName: string;
  role: UserRole;
}

const sellerNav = [
  { href: "/admin/dashboard", label: "Tableau de bord", icon: LayoutDashboard },
  { href: "/admin/customers", label: "Clients", icon: Users },
  { href: "/admin/vouchers", label: "Bons", icon: Tag },
];

const adminNav = [
  { href: "/admin/dashboard", label: "Tableau de bord", icon: LayoutDashboard },
  { href: "/admin/customers", label: "Clients", icon: Users },
  { href: "/admin/vouchers", label: "Bons", icon: Tag },
  { href: "/admin/marketing", label: "Marketing", icon: Megaphone },
  { href: "/admin/settings", label: "Paramètres", icon: Settings },
];

export function AdminNav({ shopName, role }: AdminNavProps) {
  const pathname = usePathname();
  const router = useRouter();
  const sellerName = useSeller();
  const navItems = role === "admin" ? adminNav : sellerNav;

  const handleLogout = async () => {
    const supabase = getSupabaseBrowserClient();
    await supabase.auth.signOut();
    sessionStorage.removeItem("seller_name");
    sessionStorage.removeItem("seller_last_activity");
    router.push("/login");
  };

  return (
    <header className="border-b border-gray-100 bg-white">
      <div className="mx-auto flex h-14 max-w-4xl items-center justify-between px-4 sm:px-6 lg:px-8">
        {/* Logo + identité vendeur(euse) */}
        <div className="flex items-center gap-3">
          <Link
            href="/admin/dashboard"
            className="text-sm font-semibold tracking-tight"
            style={{ color: "var(--color-primary)" }}
          >
            {shopName}
          </Link>
          {role === "seller" && sellerName && (
            <span className="hidden sm:inline-flex items-center rounded bg-gray-100 px-2 py-0.5 text-xs text-gray-600">
              {sellerName}
            </span>
          )}
          {role === "admin" && (
            <span className="hidden sm:inline-flex items-center rounded bg-[var(--color-primary)] px-2 py-0.5 text-xs text-white">
              Admin
            </span>
          )}
        </div>

        {/* Navigation desktop */}
        <nav className="hidden sm:flex items-center gap-1">
          {navItems.map(({ href, label, icon: Icon }) => (
            <Link
              key={href}
              href={href}
              className={cn(
                "flex items-center gap-1.5 rounded px-3 py-1.5 text-sm transition-colors",
                pathname.startsWith(href)
                  ? "bg-[var(--color-primary)] text-white"
                  : "text-gray-500 hover:bg-gray-100 hover:text-gray-900"
              )}
            >
              <Icon className="h-3.5 w-3.5" />
              {label}
            </Link>
          ))}
        </nav>

        {/* Déconnexion */}
        <button
          onClick={handleLogout}
          className="flex items-center gap-1.5 text-xs text-gray-400 hover:text-gray-600 transition-colors"
        >
          <LogOut className="h-3.5 w-3.5" />
          <span className="hidden sm:inline">
            {role === "seller" ? "Changer" : "Déconnexion"}
          </span>
        </button>
      </div>

      {/* Navigation mobile */}
      <nav className="sm:hidden flex border-t border-gray-100 overflow-x-auto">
        {navItems.map(({ href, label, icon: Icon }) => (
          <Link
            key={href}
            href={href}
            className={cn(
              "flex shrink-0 flex-col items-center gap-1 px-4 py-3 text-xs transition-colors",
              pathname.startsWith(href)
                ? "text-[var(--color-primary)]"
                : "text-gray-400"
            )}
          >
            <Icon className="h-5 w-5" />
            {label}
          </Link>
        ))}
      </nav>
    </header>
  );
}
