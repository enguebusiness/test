"use client";

import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import {
  LayoutDashboard,
  Store,
  Monitor,
  ToggleLeft,
  TrendingUp,
  LogOut,
  ShieldCheck,
  Settings,
  Users,
  Mail,
  BarChart2,
  CalendarClock,
} from "lucide-react";
import { cn } from "@/lib/utils";

const navItems = [
  { href: "/supergestion59/dashboard",      label: "Vue globale",     icon: LayoutDashboard },
  { href: "/supergestion59/pilotage",       label: "Pilotage",         icon: BarChart2 },
  { href: "/supergestion59/shops",          label: "Boutiques",        icon: Store },
  { href: "/supergestion59/monitoring",     label: "Monitoring",       icon: Monitor },
  { href: "/supergestion59/flags",          label: "Feature flags",    icon: ToggleLeft },
  { href: "/supergestion59/insights",       label: "Tendances",        icon: TrendingUp },
  { href: "/supergestion59/prospects",      label: "Prospects",        icon: Users },
  { href: "/supergestion59/communications", label: "Communications",   icon: Mail },
  { href: "/supergestion59/planning",       label: "Planning",          icon: CalendarClock },
  { href: "/supergestion59/settings",       label: "Paramètres",       icon: Settings },
];

export function SuperSidebar() {
  const pathname = usePathname();
  const router = useRouter();

  const handleLogout = async () => {
    await fetch("/api/auth/logout", { method: "POST" });
    router.push("/login");
  };

  return (
    <aside className="flex w-56 shrink-0 flex-col border-r border-gray-800 bg-gray-950">
      {/* Logo */}
      <div className="flex h-14 items-center gap-2 border-b border-gray-800 px-5">
        <ShieldCheck className="h-4 w-4 shrink-0 text-indigo-400" />
        <span className="text-sm font-semibold text-indigo-400 tracking-tight">Hooklab</span>
        <span className="ml-auto rounded bg-indigo-900 px-1.5 py-0.5 text-[10px] font-bold text-indigo-300">
          SG59
        </span>
      </div>

      {/* Navigation */}
      <nav className="flex flex-1 flex-col gap-0.5 px-3 py-4">
        {navItems.map(({ href, label, icon: Icon }) => {
          const active = pathname === href || pathname.startsWith(href + "/");
          return (
            <Link
              key={href}
              href={href}
              className={cn(
                "flex items-center gap-2.5 rounded-md px-3 py-2 text-sm transition-colors",
                active
                  ? "bg-indigo-600 font-medium text-white"
                  : "text-gray-400 hover:bg-gray-800 hover:text-gray-100"
              )}
            >
              <Icon className="h-4 w-4 shrink-0" />
              {label}
            </Link>
          );
        })}
      </nav>

      {/* Déconnexion */}
      <div className="border-t border-gray-800 px-3 py-3">
        <button
          onClick={handleLogout}
          className="flex w-full items-center gap-2.5 rounded-md px-3 py-2 text-sm text-gray-500 transition-colors hover:bg-gray-800 hover:text-gray-300"
        >
          <LogOut className="h-4 w-4 shrink-0" />
          Déconnexion
        </button>
      </div>
    </aside>
  );
}
