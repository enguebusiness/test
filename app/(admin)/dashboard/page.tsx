import { Suspense } from "react";
import { redirect } from "next/navigation";
import { cookies } from "next/headers";
import { verifySession } from "@/lib/db/auth";
import { getDb } from "@/lib/db/client";
import { shopKey, decryptRow } from "@/lib/db/crypto";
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

function fetchGroomingKpis(shopId: string): GroomingKpis {
  const db = getDb(shopId);
  const key = shopKey(shopId);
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

  const rdvThisMonth = (db.prepare(
    "SELECT COUNT(*) as cnt FROM appointments WHERE shop_id=? AND status!='cancelled' AND starts_at>=? AND starts_at<?"
  ).get(shopId, thisMonthStart, nextMonthStart) as { cnt: number }).cnt;

  const rdvLastMonth = (db.prepare(
    "SELECT COUNT(*) as cnt FROM appointments WHERE shop_id=? AND status!='cancelled' AND starts_at>=? AND starts_at<?"
  ).get(shopId, lastMonthStart, thisMonthStart) as { cnt: number }).cnt;

  const rdvThisWeek = (db.prepare(
    "SELECT COUNT(*) as cnt FROM appointments WHERE shop_id=? AND status!='cancelled' AND starts_at>=? AND starts_at<?"
  ).get(shopId, thisWeekStart, nextWeekStart) as { cnt: number }).cnt;

  const newCustomers = (db.prepare(
    "SELECT COUNT(*) as cnt FROM customers WHERE shop_id=? AND created_at>=?"
  ).get(shopId, thisMonthStart) as { cnt: number }).cnt;

  const churnRaw = db.prepare(
    "SELECT id, first_name, last_name, last_visit_at FROM customers WHERE shop_id=? AND last_visit_at IS NOT NULL AND last_visit_at<? ORDER BY last_visit_at ASC LIMIT 10"
  ).all(shopId, churnThreshold) as any[];
  const churnCustomers = churnRaw
    .map(c => decryptRow(c, key, ["first_name", "last_name"]))
    .map(c => ({
      id: c.id as string,
      first_name: (c.first_name as string | null) ?? "",
      last_name: (c.last_name as string | null) ?? "",
      days_absent: c.last_visit_at ? Math.floor((Date.now() - new Date(c.last_visit_at as string).getTime()) / 86_400_000) : 0,
    }));

  const revenueThisMonth = db.prepare(
    "SELECT SUM(price_cents) as total FROM appointments WHERE shop_id=? AND status IN ('completed','done','ready') AND price_cents IS NOT NULL AND starts_at>=? AND starts_at<?"
  ).get(shopId, thisMonthStart, nextMonthStart) as { total: number | null };
  const revenueLastMonth = db.prepare(
    "SELECT SUM(price_cents) as total FROM appointments WHERE shop_id=? AND status IN ('completed','done','ready') AND price_cents IS NOT NULL AND starts_at>=? AND starts_at<?"
  ).get(shopId, lastMonthStart, thisMonthStart) as { total: number | null };

  const caThisMonth = revenueThisMonth.total ?? 0;
  const caLastMonth = revenueLastMonth.total ?? 0;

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
  const jar = await cookies();
  const token = jar.get("admin_session")?.value;
  if (!token) redirect("/login");
  const session = await verifySession(token);
  if (!session) redirect("/login");
  const { shopId } = session;

  const viewOverride = jar.get("view_override")?.value;

  const db = getDb(shopId);

  const shopRow = db.prepare(
    "SELECT visit_tags, visit_reward_threshold, shop_type, endowed_progress_bonus, loyalty_mode FROM shops WHERE id=?"
  ).get(shopId) as {
    visit_tags?: string | null;
    visit_reward_threshold?: number;
    shop_type?: string;
    endowed_progress_bonus?: number;
    loyalty_mode?: string;
  } | null;

  const shopType: string = shopRow?.shop_type ?? "retail";
  const rewardThreshold: number = shopRow?.visit_reward_threshold ?? 10;
  const endowedBonus: number = shopRow?.endowed_progress_bonus ?? 0;
  const loyaltyMode: "visits" | "points" = shopRow?.loyalty_mode === "points" ? "points" : "visits";

  // visit_tags stored as JSON string or array
  let visitTags: string[] = [];
  if (shopRow?.visit_tags) {
    try { visitTags = JSON.parse(shopRow.visit_tags as string); } catch { visitTags = []; }
  }

  const posRow = db.prepare(
    "SELECT COUNT(*) as cnt FROM pos_connections WHERE shop_id=? AND active=1"
  ).get(shopId) as { cnt: number } | undefined;
  const hasPosConnection: boolean = (posRow?.cnt ?? 0) > 0;

  const loyaltyRewardsRaw = db.prepare(
    "SELECT id, name, points_cost FROM loyalty_rewards WHERE shop_id=? AND active=1 ORDER BY points_cost ASC"
  ).all(shopId) as { id: string; name: string; points_cost: number }[];
  const loyaltyRewards = loyaltyRewardsRaw;

  // Determine role from session (admin_users table has a single role per shop)
  const adminUser = db.prepare("SELECT id FROM admin_users WHERE id=? AND shop_id=?").get(session.userId, shopId);
  const role: UserRole = adminUser ? "admin" : "seller";
  const effectiveRole: UserRole = role === "admin" && viewOverride === "seller" ? "seller" : role;

  // Grooming: always GroomingBoard
  if (shopType === "grooming") {
    const kpis = role === "admin" ? fetchGroomingKpis(shopId) : undefined;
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

  // Retail seller-only view
  if (effectiveRole === "seller") {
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
        />
      }
    />
  );
}
