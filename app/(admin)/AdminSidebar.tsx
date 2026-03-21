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
} from "lucide-react";
import { getSupabaseBrowserClient } from "@/lib/supabase/client";
import { cn } from "@/lib/utils";

interface AdminSidebarProps {
  shopName: string;
}

const navItems = [
  { href: "/admin/dashboard", label: "Vue d'ensemble", icon: LayoutDashboard },
  { href: "/admin/customers", label: "Base clients", icon: Users },
  { href: "/admin/vouchers", label: "Bons de réduction", icon: Tag },
  { href: "/admin/marketing", label: "Campagnes", icon: Megaphone },
  { href: "/admin/settings", label: "Configuration", icon: Settings },
];

export function AdminSidebar({ shopName }: AdminSidebarProps) {
  const pathname = usePathname();
  const router = useRouter();

  const handleLogout = async () => {
    const supabase = getSupabaseBrowserClient();
    await supabase.auth.signOut();
    router.push("/login");
  };

  return (
    <aside className="flex w-56 shrink-0 flex-col border-r border-gray-100 bg-white">
      {/* Logo */}
      <div className="flex h-14 items-center border-b border-gray-100 px-5">
        <div className="flex items-center gap-2">
          <TrendingUp className="h-4 w-4 shrink-0" style={{ color: "var(--color-primary)" }} />
          <span className="text-sm font-semibold tracking-tight" style={{ color: "var(--color-primary)" }}>
            {shopName}
          </span>
        </div>
        <span className="ml-auto rounded bg-[var(--color-primary)] px-1.5 py-0.5 text-[10px] font-medium text-white">
          Admin
        </span>
      </div>

      {/* Navigation */}
      <nav className="flex flex-1 flex-col gap-0.5 px-3 py-4">
        {navItems.map(({ href, label, icon: Icon }) => {
          const active = pathname === href || (href !== "/admin/dashboard" && pathname.startsWith(href));
          return (
            <Link
              key={href}
              href={href}
              className={cn(
                "flex items-center gap-2.5 rounded-md px-3 py-2 text-sm transition-colors",
                active
                  ? "bg-[var(--color-primary)] font-medium text-white"
                  : "text-gray-600 hover:bg-gray-100 hover:text-gray-900"
              )}
            >
              <Icon className="h-4 w-4 shrink-0" />
              {label}
            </Link>
          );
        })}
      </nav>

      {/* Déconnexion */}
      <div className="border-t border-gray-100 px-3 py-3">
        <button
          onClick={handleLogout}
          className="flex w-full items-center gap-2.5 rounded-md px-3 py-2 text-sm text-gray-400 transition-colors hover:bg-gray-100 hover:text-gray-600"
        >
          <LogOut className="h-4 w-4 shrink-0" />
          Déconnexion
        </button>
      </div>
    </aside>
  );
}
