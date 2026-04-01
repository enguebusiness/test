import { redirect } from "next/navigation";
import Link from "next/link";
import type { Metadata } from "next";
import { getSupabaseServerClient, getShopId } from "@/lib/supabase/server";
import { getSupabaseAdminClient } from "@/lib/supabase/admin";
import {
  ShoppingBag, Mail, Award, Package, Share2, Settings, BarChart2,
  ChevronRight,
} from "lucide-react";

export const metadata: Metadata = { title: "Boutique" };
export const dynamic = "force-dynamic";

export default async function BoutiquePage() {
  const supabase = await getSupabaseServerClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user || user.app_metadata?.role !== "admin") redirect("/admin/dashboard");

  const shopId = await getShopId();
  if (!shopId) redirect("/login");

  const admin = getSupabaseAdminClient();

  const [shopRes, automationRes] = await Promise.all([
    admin.from("shops").select("shop_type").eq("id", shopId).single(),
    admin.from("automation_configs").select("reengagement_enabled, birthday_enabled, post_session_enabled, consumable_enabled, pet_birthday_enabled, loyalty_milestone_enabled, reward_unlocked_enabled").eq("shop_id", shopId).maybeSingle(),
  ]);

  if ((shopRes.data as any)?.shop_type !== "grooming") redirect("/admin/dashboard");

  const cfg = automationRes.data as Record<string, boolean> | null;
  const activeAutomations = cfg
    ? Object.values(cfg).filter(Boolean).length
    : 0;

  const cards = [
    {
      href: "/admin/products",
      icon: ShoppingBag,
      iconBg: "#EEF0FF",
      iconColor: "#5865F2",
      title: "Catalogue produits",
      description: "Gérez vos produits et leurs suggestions par type de poil",
    },
    {
      href: "/admin/boutique/messages",
      icon: Mail,
      iconBg: "#E8FAF0",
      iconColor: "#34C759",
      title: "Messages",
      description: "Campagnes manuelles et messages automatiques",
      badge: activeAutomations > 0 ? activeAutomations : undefined,
    },
    {
      href: "/admin/loyalty",
      icon: Award,
      iconBg: "#FFF3E0",
      iconColor: "#FF9500",
      title: "Fidélité",
      description: "Programme de points et récompenses",
    },
    {
      href: "/admin/packs",
      icon: Package,
      iconBg: "#F3E8FF",
      iconColor: "#9B59B6",
      title: "Packs & Abonnements",
      description: "Packs de séances prépayés et formules récurrentes",
    },
    {
      href: "/admin/campagne-parrainage",
      icon: Share2,
      iconBg: "#FEF9C3",
      iconColor: "#CA8A04",
      title: "Parrainage",
      description: "Codes de parrainage et récompenses pour vos clientes",
    },
    {
      href: "/admin/boutique/insights",
      icon: BarChart2,
      iconBg: "#EEF0FF",
      iconColor: "#5865F2",
      title: "Insights",
      description: "Fréquentation, revenus et rétention clients",
    },
    {
      href: "/admin/settings",
      icon: Settings,
      iconBg: "#F2F2F7",
      iconColor: "#8E8E93",
      title: "Réglages",
      description: "Équipe, intégrations, données et RGPD",
    },
  ];

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-xl font-bold" style={{ color: "#1C1C1E", letterSpacing: "-0.02em" }}>
          Boutique
        </h1>
        <p className="mt-0.5 text-sm" style={{ color: "#8E8E93" }}>
          Configurez et pilotez votre salon
        </p>
      </div>

      <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3">
        {cards.map(({ href, icon: Icon, iconBg, iconColor, title, description, badge }) => (
          <Link
            key={href}
            href={href}
            className="group flex items-center gap-4 rounded-2xl p-4 transition-all hover:shadow-sm"
            style={{ background: "#FFFFFF", border: "1px solid #E5E5EA" }}
          >
            <div
              className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl transition-transform group-hover:scale-105"
              style={{ background: iconBg }}
            >
              <Icon className="h-5 w-5" style={{ color: iconColor }} />
            </div>
            <div className="min-w-0 flex-1">
              <div className="flex items-center gap-2">
                <p className="text-sm font-semibold" style={{ color: "#1C1C1E" }}>
                  {title}
                </p>
                {badge !== undefined && (
                  <span
                    className="flex h-5 min-w-5 items-center justify-center rounded-full px-1.5 text-[10px] font-bold"
                    style={{ background: "#E8FAF0", color: "#15803D" }}
                  >
                    {badge}
                  </span>
                )}
              </div>
              <p className="mt-0.5 text-xs leading-relaxed" style={{ color: "#8E8E93" }}>
                {description}
              </p>
            </div>
            <ChevronRight className="h-4 w-4 shrink-0 transition-transform group-hover:translate-x-0.5" style={{ color: "#C7C7CC" }} />
          </Link>
        ))}
      </div>
    </div>
  );
}
