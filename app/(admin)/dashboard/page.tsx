import { Suspense } from "react";
import { cookies } from "next/headers";
import { getSupabaseServerClient, getShopId } from "@/lib/supabase/server";
import { getSupabaseAdminClient } from "@/lib/supabase/admin";
import { CheckoutBoard } from "./CheckoutBoard";
import { AdminCockpit } from "./AdminCockpit";
import { GroomingBoard } from "./GroomingBoard";
import { RetailDashboard } from "./RetailDashboard";
import type { UserRole } from "@/types/database";
import type { GroomingKpis } from "./GroomingBoard";

export const dynamic = "force-dynamic";
export const metadata: import("next").Metadata = { title: "Tableau de bord" };

function AdminCockpitSkeleton() {
  return (
    <div className="space-y-8 animate-pulse">
      <div>
        <div className="h-7 w-48 rounded" style={{ background: "#F2F2F7" }} />
        <div className="mt-1.5 h-4 w-32 rounded" style={{ background: "#F2F2F7" }} />
      </div>
      <div className="grid grid-cols-2 gap-4 lg:grid-cols-4">
        {[0, 1, 2, 3].map((i) => (
          <div key={i} className="bento-card p-5 h-24" />
        ))}
      </div>
      <div className="grid gap-4 lg:grid-cols-5">
        <div className="bento-card p-5 h-52 lg:col-span-3" />
        <div className="bento-card p-5 h-52 lg:col-span-2" />
      </div>
      <div className="bento-card p-5 h-24" />
    </div>
  );
}

// ─── KPI fetching for grooming ─────────────────────────────────────────────

function parisMidnightUTC(year: number, month: number, day: number): Date {
  const utcMidnight = new Date(Date.UTC(year, month - 1, day));
  const parisHour = Number(
    new Intl.DateTimeFormat("en-US", {
      timeZone: "Europe/Paris", hour: "numeric", hour12: false,
    }).format(utcMidnight)
  );
  return new Date(utcMidnight.getTime() - parisHour * 3_600_000);
}

async function fetchGroomingKpis(shopId: string): Promise<GroomingKpis> {
  const admin = getSupabaseAdminClient();
  const nowUTC = new Date();
  const parisYMD = new Intl.DateTimeFormat("sv", { timeZone: "Europe/Paris" }).format(nowUTC);
  const [py, pm, pd] = parisYMD.split("-").map(Number);
  const parisNoon = new Date(parisMidnightUTC(py, pm, pd).getTime() + 12 * 3_600_000);
  const parisWeekday = parisNoon.getUTCDay();
  const mondayOffset = parisWeekday === 0 ? -6 : 1 - parisWeekday;

  const thisMonthStart = parisMidnightUTC(py, pm, 1).toISOString();
  const nextMonthStart = parisMidnightUTC(py, pm + 1, 1).toISOString();
  const lastMonthStart = parisMidnightUTC(py, pm - 1, 1).toISOString();
  const thisWeekStart  = parisMidnightUTC(py, pm, pd + mondayOffset).toISOString();
  const nextWeekStart  = parisMidnightUTC(py, pm, pd + mondayOffset + 7).toISOString();
  const churnThreshold = new Date(nowUTC.getTime() - 56 * 86_400_000).toISOString();

  const [
    rdvThisMonthRes,
    rdvLastMonthRes,
    rdvThisWeekRes,
    churnPetsRes,
    newCustomersRes,
    revenueThisMonthRes,
    revenueLastMonthRes,
  ] = await Promise.all([
    admin.from("appointments").select("id", { count: "exact", head: true })
      .eq("shop_id", shopId).not("status", "in", '("cancelled")')
      .gte("starts_at", thisMonthStart).lt("starts_at", nextMonthStart),
    admin.from("appointments").select("id", { count: "exact", head: true })
      .eq("shop_id", shopId).not("status", "in", '("cancelled")')
      .gte("starts_at", lastMonthStart).lt("starts_at", thisMonthStart),
    admin.from("appointments").select("id", { count: "exact", head: true })
      .eq("shop_id", shopId).not("status", "in", '("cancelled")')
      .gte("starts_at", thisWeekStart).lt("starts_at", nextWeekStart),
    admin.from("customers")
      .select("id, first_name, last_name, last_visit_at")
      .eq("shop_id", shopId)
      .not("last_visit_at", "is", null)
      .lt("last_visit_at", churnThreshold)
      .order("last_visit_at", { ascending: true })
      .limit(10),
    admin.from("customers").select("id", { count: "exact", head: true })
      .eq("shop_id", shopId).gte("created_at", thisMonthStart),
    admin.from("appointments").select("price_cents")
      .eq("shop_id", shopId).in("status", ["completed", "done", "ready"])
      .not("price_cents", "is", null)
      .gte("starts_at", thisMonthStart).lt("starts_at", nextMonthStart),
    admin.from("appointments").select("price_cents")
      .eq("shop_id", shopId).in("status", ["completed", "done", "ready"])
      .not("price_cents", "is", null)
      .gte("starts_at", lastMonthStart).lt("starts_at", thisMonthStart),
  ]);

  const rdvThisMonth   = rdvThisMonthRes.count ?? 0;
  const rdvLastMonth   = rdvLastMonthRes.count ?? 0;
  const rdvThisWeek    = rdvThisWeekRes.count ?? 0;
  const newCustomers   = newCustomersRes.count ?? 0;
  const churnCustomers = ((churnPetsRes.data ?? []) as { id: string; first_name: string | null; last_name: string | null; last_visit_at: string | null }[]).map(c => ({
    id: c.id,
    first_name: c.first_name ?? "",
    last_name: c.last_name ?? "",
    days_absent: c.last_visit_at ? Math.floor((Date.now() - new Date(c.last_visit_at).getTime()) / 86_400_000) : 0,
  }));

  const caThisMonth = ((revenueThisMonthRes.data ?? []) as any[]).reduce((s, r) => s + (r.price_cents ?? 0), 0);
  const caLastMonth = ((revenueLastMonthRes.data ?? []) as any[]).reduce((s, r) => s + (r.price_cents ?? 0), 0);

  const caFormatted = (caThisMonth / 100).toLocaleString("fr-FR", { style: "currency", currency: "EUR", maximumFractionDigits: 0 });
  const caTrend: "up" | "down" | "neutral" = caLastMonth === 0 ? "neutral" : caThisMonth > caLastMonth ? "up" : caThisMonth < caLastMonth ? "down" : "neutral";
  const caDiff = caLastMonth > 0
    ? `${caThisMonth > caLastMonth ? "+" : ""}${Math.round((caThisMonth - caLastMonth) / 100)} € vs mois dernier`
    : caThisMonth > 0 ? "Premier mois de données" : "Ajoutez le prix à chaque séance";

  const rdvTrend: "up" | "down" | "neutral" = rdvLastMonth === 0 ? "neutral" : rdvThisMonth > rdvLastMonth ? "up" : rdvThisMonth < rdvLastMonth ? "down" : "neutral";
  const rdvDiff = rdvLastMonth > 0
    ? `${rdvThisMonth > rdvLastMonth ? "+" : ""}${rdvThisMonth - rdvLastMonth} vs mois dernier`
    : "vs mois dernier";

  return {
    caFormatted, caDiff, caTrend,
    rdvThisMonth, rdvDiff, rdvTrend,
    rdvThisWeek, newCustomers,
    churnCount: churnCustomers.length,
    churnCustomers,
  };
}

// ─── Page ─────────────────────────────────────────────────────────────────────

export default async function DashboardPage() {
  const supabase = await getSupabaseServerClient();
  const { data: { user } } = await supabase.auth.getUser();
  const role = (user?.app_metadata?.role ?? "seller") as UserRole;
  const cookieStore = await cookies();
  const viewOverride = cookieStore.get("view_override")?.value;
  const effectiveRole: UserRole = role === "admin" && viewOverride === "seller" ? "seller" : role;

  const shopId = await getShopId();
  if (!shopId) return null;

  const admin = getSupabaseAdminClient();
  const [{ data: shop }, posRes, rewardsRes] = await Promise.all([
    admin
      .from("shops")
      .select("visit_tags, visit_reward_threshold, shop_type, endowed_progress_bonus, loyalty_mode")
      .eq("id", shopId)
      .single(),
    (admin as any)
      .from("pos_connections")
      .select("id", { count: "exact", head: true })
      .eq("shop_id", shopId)
      .eq("active", true),
    (admin as any)
      .from("loyalty_rewards")
      .select("id, name, points_cost")
      .eq("shop_id", shopId)
      .eq("active", true)
      .order("points_cost", { ascending: true }),
  ]);

  const shopData = shop as { visit_tags?: string[]; visit_reward_threshold?: number; shop_type?: string; endowed_progress_bonus?: number; loyalty_mode?: string } | null;
  const shopType: string = shopData?.shop_type ?? "retail";
  const rewardThreshold: number = shopData?.visit_reward_threshold ?? 10;
  const endowedBonus: number = shopData?.endowed_progress_bonus ?? 0;
  const loyaltyMode: "visits" | "points" = (shopData?.loyalty_mode === "points") ? "points" : "visits";
  const hasPosConnection: boolean = ((posRes as any).count ?? 0) > 0;
  const loyaltyRewards: { id: string; name: string; points_cost: number }[] = (rewardsRes as any).data ?? [];

  // Grooming: always GroomingBoard for both admin and seller
  if (shopType === "grooming") {
    const kpis = role === "admin" ? await fetchGroomingKpis(shopId) : undefined;
    return (
      <GroomingBoard
        shopId={shopId}
        rewardThreshold={rewardThreshold}
        endowedBonus={endowedBonus}
        kpis={kpis}
        loyaltyMode={loyaltyMode}
      />
    );
  }

  // Retail seller-only view (pas admin)
  if (effectiveRole === "seller") {
    const visitTags: string[] = shopData?.visit_tags ?? [];
    return (
      <CheckoutBoard
        shopId={shopId}
        visitTags={visitTags}
        rewardThreshold={rewardThreshold}
        hasPosConnection={hasPosConnection}
        loyaltyMode={loyaltyMode}
        loyaltyRewards={loyaltyRewards}
      />
    );
  }

  // Retail admin view — onglets Vue d'ensemble + Encaissement
  const visitTags: string[] = shopData?.visit_tags ?? [];
  return (
    <RetailDashboard
      cockpit={
        <Suspense fallback={<AdminCockpitSkeleton />}>
          <AdminCockpit />
        </Suspense>
      }
      sellerBoard={
        <CheckoutBoard
          hasPosConnection={hasPosConnection}
          shopId={shopId}
          visitTags={visitTags}
          rewardThreshold={rewardThreshold}
          loyaltyMode={loyaltyMode}
          loyaltyRewards={loyaltyRewards}
          isAdmin
        />
      }
    />
  );
}
