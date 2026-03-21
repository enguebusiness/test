import { getSupabaseAdminClient } from "@/lib/supabase/admin";
import { formatDateShort } from "@/lib/utils";
import { Store, TrendingUp, Users, AlertTriangle } from "lucide-react";

export const metadata = { title: "Vue globale — SG59" };

interface KpiCardProps {
  label: string;
  value: string | number;
  sub?: string;
  icon: React.ReactNode;
  accent?: boolean;
}
function KpiCard({ label, value, sub, icon, accent }: KpiCardProps) {
  return (
    <div className={`rounded-xl border p-5 ${accent ? "border-indigo-800 bg-indigo-950" : "border-gray-800 bg-gray-900"}`}>
      <div className="flex items-start justify-between">
        <div>
          <p className="text-xs font-medium uppercase tracking-wider text-gray-500">{label}</p>
          <p className="mt-1.5 text-3xl font-bold tabular-nums text-white">{value}</p>
          {sub && <p className="mt-0.5 text-xs text-gray-500">{sub}</p>}
        </div>
        <div className="rounded-lg bg-gray-800 p-2 text-gray-400">{icon}</div>
      </div>
    </div>
  );
}

async function getGlobalStats() {
  const admin = getSupabaseAdminClient();
  const now = new Date();
  const startOfMonth = new Date(now.getFullYear(), now.getMonth(), 1).toISOString();
  const lastMonth = new Date(now.getFullYear(), now.getMonth() - 1, 1).toISOString();

  const [shopsRes, activeRes, customersRes, visitsMonthRes, newShopsRes, massAlertsRes] = await Promise.all([
    // Total boutiques
    admin.from("shops").select("id, name, active, setup_paid, plan_start_at, plan_price_cents, created_at").order("created_at", { ascending: false }),
    // Boutiques actives
    admin.from("shops").select("id", { count: "exact", head: true }).eq("active", true),
    // Total clients toutes boutiques
    admin.from("customers").select("id", { count: "exact", head: true }),
    // Visites ce mois
    admin.from("visits").select("id", { count: "exact", head: true }).gte("created_at", startOfMonth),
    // Nouvelles boutiques ce mois
    admin.from("shops").select("id", { count: "exact", head: true }).gte("created_at", startOfMonth),
    // Alertes de suppression en masse non vues
    admin.from("audit_logs").select("id", { count: "exact", head: true }).eq("action", "alert.mass_delete").gte("created_at", lastMonth),
  ]);

  const shops = shopsRes.data ?? [];
  const mrr = shops
    .filter((s) => s.active && s.plan_start_at)
    .reduce((acc, s) => acc + s.plan_price_cents, 0) / 100;

  // MRR mensuel des 6 derniers mois
  const mrrHistory: { month: string; mrr: number; count: number }[] = [];
  for (let i = 5; i >= 0; i--) {
    const d = new Date(now.getFullYear(), now.getMonth() - i, 1);
    const label = d.toLocaleDateString("fr-FR", { month: "short", year: "2-digit" });
    const count = shops.filter((s) => s.plan_start_at && new Date(s.plan_start_at) <= d && s.active).length;
    mrrHistory.push({ month: label, mrr: (count * 89), count });
  }

  return {
    totalShops: shops.length,
    activeShops: activeRes.count ?? 0,
    suspendedShops: shops.filter((s) => !s.active).length,
    totalCustomers: customersRes.count ?? 0,
    visitsThisMonth: visitsMonthRes.count ?? 0,
    newShopsThisMonth: newShopsRes.count ?? 0,
    massAlerts: massAlertsRes.count ?? 0,
    mrr,
    mrrHistory,
    recentShops: shops.slice(0, 5),
  };
}

export default async function SuperDashboardPage() {
  const stats = await getGlobalStats();
  const maxMrr = Math.max(...stats.mrrHistory.map((m) => m.mrr), 1);

  return (
    <div className="space-y-8">
      <div>
        <h1 className="text-2xl font-semibold text-white">Vue globale</h1>
        <p className="mt-0.5 text-sm text-gray-500">
          {new Intl.DateTimeFormat("fr-FR", { weekday: "long", day: "numeric", month: "long", year: "numeric" }).format(new Date())}
        </p>
      </div>

      {/* Alerte sécurité */}
      {stats.massAlerts > 0 && (
        <div className="flex items-center gap-3 rounded-xl border border-red-900 bg-red-950 px-4 py-3">
          <AlertTriangle className="h-5 w-5 shrink-0 text-red-400" />
          <p className="text-sm text-red-300">
            <span className="font-semibold">{stats.massAlerts} alerte{stats.massAlerts > 1 ? "s" : ""}</span> de suppression en masse détectée{stats.massAlerts > 1 ? "s" : ""} ce mois — vérifiez les journaux d'audit.
          </p>
        </div>
      )}

      {/* KPIs */}
      <div className="grid grid-cols-2 gap-4 lg:grid-cols-4">
        <KpiCard
          label="MRR"
          value={`${stats.mrr.toFixed(0)} €`}
          sub={`${stats.activeShops} boutiques actives`}
          icon={<TrendingUp className="h-4 w-4" />}
          accent
        />
        <KpiCard
          label="Boutiques"
          value={stats.totalShops}
          sub={stats.suspendedShops > 0 ? `${stats.suspendedShops} suspendues` : "toutes actives"}
          icon={<Store className="h-4 w-4" />}
        />
        <KpiCard
          label="Clients total"
          value={stats.totalCustomers.toLocaleString("fr-FR")}
          sub="toutes boutiques"
          icon={<Users className="h-4 w-4" />}
        />
        <KpiCard
          label="Visites ce mois"
          value={stats.visitsThisMonth.toLocaleString("fr-FR")}
          sub={`+${stats.newShopsThisMonth} boutique${stats.newShopsThisMonth !== 1 ? "s" : ""} ce mois`}
          icon={<TrendingUp className="h-4 w-4" />}
        />
      </div>

      {/* Courbe MRR */}
      <div className="rounded-xl border border-gray-800 bg-gray-900 p-5">
        <p className="mb-4 text-sm font-medium text-gray-300">MRR — 6 derniers mois</p>
        <div className="flex h-24 items-end gap-2">
          {stats.mrrHistory.map((m) => (
            <div key={m.month} className="flex flex-1 flex-col items-center gap-1">
              <span className="text-[10px] text-gray-500">{m.mrr > 0 ? `${m.mrr}€` : ""}</span>
              <div
                className="w-full rounded-t bg-indigo-600 transition-all"
                style={{ height: `${Math.max((m.mrr / maxMrr) * 80, m.mrr > 0 ? 4 : 0)}px` }}
              />
              <span className="text-[10px] text-gray-500">{m.month}</span>
            </div>
          ))}
        </div>
      </div>

      {/* Boutiques récentes */}
      <div>
        <p className="mb-3 text-xs font-medium uppercase tracking-wider text-gray-500">
          Boutiques récentes
        </p>
        <div className="divide-y divide-gray-800 rounded-xl border border-gray-800 bg-gray-900">
          {stats.recentShops.map((shop) => (
            <div key={shop.id} className="flex items-center justify-between px-4 py-3">
              <div>
                <p className="text-sm font-medium text-gray-200">{shop.name}</p>
                <p className="text-xs text-gray-500">
                  Depuis {formatDateShort(shop.created_at)}
                  {!shop.setup_paid && <span className="ml-2 text-amber-500">· Frais de setup en attente</span>}
                </p>
              </div>
              <span className={`rounded-full px-2.5 py-0.5 text-xs font-medium ${shop.active ? "bg-green-900 text-green-400" : "bg-red-900 text-red-400"}`}>
                {shop.active ? "Active" : "Suspendue"}
              </span>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
