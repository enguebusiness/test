"use client";

import Image from "next/image";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import {
  Home,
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
  Award,
  CalendarDays,
  ShoppingBag,
  Eye,
  Package,
  UserPlus,
  Repeat,
} from "lucide-react";
import { getSupabaseBrowserClient } from "@/lib/supabase/client";
import { cn } from "@/lib/utils";

interface AdminSidebarProps {
  shopName: string;
  shopType?: string;
  pendingDeletions?: number;
  pendingPromos?: number;
  isMultiShop?: boolean;
}

// ─── Structure groupée ────────────────────────────────────────────────────────

type NavItem = {
  href: string;
  label: string;
  icon: React.ComponentType<{ className?: string }>;
};

type NavGroup = {
  section?: string;
  items: NavItem[];
};

const navGroups: NavGroup[] = [
  {
    items: [
      { href: "/admin/dashboard",   label: "Accueil",       icon: Home  },
      { href: "/admin/customers",   label: "Mes client(e)s",  icon: Users },
    ],
  },
  {
    section: "Communiquer",
    items: [
      { href: "/admin/marketing",    label: "Campagnes",      icon: Megaphone },
      { href: "/admin/automations",  label: "Messages auto",  icon: Bot       },
    ],
  },
  {
    section: "Récompenser",
    items: [
      { href: "/admin/loyalty",    label: "Programmes", icon: Award  },
      { href: "/admin/vouchers",   label: "Remises",    icon: Tag   },
      { href: "/admin/wheel",      label: "Roue",       icon: Dices },
      { href: "/admin/referral",   label: "Parrainage", icon: Share2 },
    ],
  },
  {
    section: "Gérer",
    items: [
      { href: "/admin/settings", label: "Réglages", icon: Settings },
      { href: "/admin/audit",    label: "Audit",     icon: Shield   },
    ],
  },
];

// ─── Component ────────────────────────────────────────────────────────────────

export function AdminSidebar({ shopName, shopType = "retail", pendingDeletions = 0, pendingPromos = 0, isMultiShop = false }: AdminSidebarProps) {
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

  const handleSwitchToSeller = async () => {
    await fetch("/api/admin/view-mode", { method: "POST" });
    window.location.href = "/admin/dashboard";
  };

  function isActive(href: string) {
    return pathname === href || (href !== "/admin/dashboard" && pathname.startsWith(href));
  }

  function NavLink({ href, label, icon: Icon }: NavItem) {
    const active = isActive(href);
    return (
      <Link
        href={href}
        className={cn(
          "flex items-center gap-2.5 rounded-xl px-3 py-2 text-[13px] font-medium transition-all",
          active ? "text-[#5865F2]" : "text-[#8E8E93] hover:text-[#1C1C1E] hover:bg-[#F2F2F7]"
        )}
        style={active ? { background: "#EEF0FF" } : undefined}
      >
        <Icon className="h-4 w-4 shrink-0" />
        {label}
      </Link>
    );
  }

  function BadgeLink({
    href, label, icon: Icon, count, badgeBg, badgeColor,
  }: NavItem & { count: number; badgeBg: string; badgeColor: string }) {
    const active = isActive(href);
    return (
      <Link
        href={href}
        className={cn(
          "flex items-center gap-2.5 rounded-xl px-3 py-2 text-[13px] font-medium transition-all",
          active ? "text-[#5865F2]" : "text-[#8E8E93] hover:text-[#1C1C1E] hover:bg-[#F2F2F7]"
        )}
        style={active ? { background: "#EEF0FF" } : undefined}
      >
        <Icon className="h-4 w-4 shrink-0" />
        <span className="flex-1">{label}</span>
        {count > 0 && (
          <span
            className="ml-auto flex h-5 min-w-5 items-center justify-center rounded-full px-1.5 text-[10px] font-bold"
            style={{ background: badgeBg, color: badgeColor }}
          >
            {count}
          </span>
        )}
      </Link>
    );
  }

  return (
    <aside
      className="flex w-56 shrink-0 flex-col sticky top-0 h-screen overflow-y-auto"
      style={{ background: "#FFFFFF", borderRight: "1px solid #E5E5EA" }}
    >
      {/* Logo Récurrence */}
      <div className="flex h-12 items-center px-5" style={{ borderBottom: "1px solid #F2F2F7" }}>
        <Image src="/logo-recurrence.png" alt="Récurrence" width={110} height={24} style={{ objectFit: "contain" }} priority />
      </div>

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

      {/* Navigation groupée */}
      <nav className="flex flex-1 flex-col px-3 py-3 gap-0">
        {shopType === "grooming" ? (
          /* ── Nav toilettage : 5 liens essentiels uniquement ── */
          <div className="flex flex-col gap-0.5">
            <NavLink href="/admin/dashboard"              label="Accueil"    icon={Home}        />
            <NavLink href="/admin/agenda"                 label="Agenda"     icon={CalendarDays} />
            <NavLink href="/admin/customers"              label="Clientes"   icon={Users}       />
            <NavLink href="/admin/packs"                  label="Packs"      icon={Package}     />
            <NavLink href="/admin/abonnements"            label="Abonnements" icon={Repeat}     />
            <NavLink href="/admin/products"               label="Produits"   icon={ShoppingBag} />
            <NavLink href="/admin/automations"            label="Marketing"  icon={Bot}         />
            <NavLink href="/admin/campagne-parrainage"    label="Parrainage" icon={UserPlus}    />
            <NavLink href="/admin/settings"               label="Réglages"   icon={Settings}    />
          </div>
        ) : (
          /* ── Nav retail : tous les liens ── */
          <>
            {navGroups.map((group, gi) => (
              <div key={gi}>
                {group.section && (
                  <div className="mt-3 mb-1 px-3">
                    <p className="text-[9px] font-bold uppercase tracking-widest" style={{ color: "#C7C7CC" }}>
                      {group.section}
                    </p>
                  </div>
                )}
                <div className="flex flex-col gap-0.5">
                  {group.items.map((item) => (
                    <NavLink key={item.href} {...item} />
                  ))}
                </div>
              </div>
            ))}
            <div className="mt-0.5">
              <BadgeLink
                href="/admin/custom-promos"
                label="Cadeaux sur-mesure"
                icon={Gift}
                count={pendingPromos}
                badgeBg="#FFF3E0"
                badgeColor="#FF9500"
              />
            </div>
            <div className="mt-0.5">
              <BadgeLink
                href="/admin/deletion-requests"
                label="Suppressions"
                icon={Trash2}
                count={pendingDeletions}
                badgeBg="#FFE5E5"
                badgeColor="#FF3B30"
              />
            </div>
          </>
        )}
      </nav>

      {/* Vue vendeuse + Déconnexion */}
      <div className="px-3 py-3 space-y-1" style={{ borderTop: "1px solid #F2F2F7" }}>
        {shopType === "grooming" && (
          <button
            onClick={handleSwitchToSeller}
            className="flex w-full items-center gap-2.5 rounded-xl px-3 py-2 text-[13px] font-medium text-[#8E8E93] hover:text-[#5865F2] hover:bg-[#EEF0FF] transition-all"
          >
            <Eye className="h-4 w-4 shrink-0" />
            Vue vendeuse
          </button>
        )}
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
