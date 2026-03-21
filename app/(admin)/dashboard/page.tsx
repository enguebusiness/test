import { getSupabaseServerClient, getShopId } from "@/lib/supabase/server";
import { Card, CardTitle, CardValue } from "@/components/ui/card";
import { CustomerSearchBar } from "@/components/admin/CustomerSearchBar";
import { formatDate } from "@/lib/utils";
import { Users, Star, Tag, TrendingUp } from "lucide-react";
import Link from "next/link";
import theme from "@/theme.config";

export const metadata = { title: "Tableau de bord" };

async function getStats(shopId: string) {
  const supabase = await getSupabaseServerClient();
  const now = new Date();
  const startOfMonth = new Date(now.getFullYear(), now.getMonth(), 1).toISOString();

  const [customersRes, visitsRes, vouchersRes, recentVisitsRes] = await Promise.all([
    supabase.from("customers").select("id", { count: "exact", head: true }).eq("shop_id", shopId),
    supabase.from("visits").select("id", { count: "exact", head: true }).eq("shop_id", shopId).gte("created_at", startOfMonth),
    supabase.from("vouchers").select("id", { count: "exact", head: true }).eq("shop_id", shopId).is("redeemed_at", null),
    supabase
      .from("visits")
      .select("id, created_at, visit_count, tags, customer:customers(first_name, email)")
      .eq("shop_id", shopId)
      .order("created_at", { ascending: false })
      .limit(5),
  ]);

  return {
    totalCustomers: customersRes.count ?? 0,
    visitsThisMonth: visitsRes.count ?? 0,
    activeVouchers: vouchersRes.count ?? 0,
    recentVisits: recentVisitsRes.data ?? [],
  };
}

export default async function DashboardPage() {
  const shopId = await getShopId();
  if (!shopId) return null;

  const stats = await getStats(shopId);

  return (
    <div className="space-y-8">
      {/* En-tête */}
      <div>
        <h1 className="text-xl font-semibold text-gray-900">Tableau de bord</h1>
        <p className="mt-0.5 text-sm text-gray-500">
          {new Intl.DateTimeFormat("fr-FR", { weekday: "long", day: "numeric", month: "long" }).format(new Date())}
        </p>
      </div>

      {/* Recherche rapide */}
      <div>
        <p className="mb-2 text-xs font-medium uppercase tracking-wider text-gray-400">Recherche rapide</p>
        <CustomerSearchBar shopId={shopId} />
      </div>

      {/* Métriques */}
      <div className="grid grid-cols-2 gap-3 sm:grid-cols-3">
        <Card>
          <div className="flex items-start justify-between">
            <div>
              <CardTitle>Clients</CardTitle>
              <CardValue>{stats.totalCustomers}</CardValue>
            </div>
            <Users className="h-4 w-4 text-gray-300" />
          </div>
        </Card>

        <Card>
          <div className="flex items-start justify-between">
            <div>
              <CardTitle>Visites ce mois</CardTitle>
              <CardValue>{stats.visitsThisMonth}</CardValue>
            </div>
            <TrendingUp className="h-4 w-4 text-gray-300" />
          </div>
        </Card>

        <Card className="col-span-2 sm:col-span-1">
          <div className="flex items-start justify-between">
            <div>
              <CardTitle>Bons actifs</CardTitle>
              <CardValue>{stats.activeVouchers}</CardValue>
            </div>
            <Tag className="h-4 w-4 text-gray-300" />
          </div>
          {stats.activeVouchers > 0 && (
            <Link href="/admin/vouchers" className="mt-2 inline-block text-xs text-[var(--color-secondary)] hover:underline">
              Voir les bons →
            </Link>
          )}
        </Card>
      </div>

      {/* Visites récentes */}
      {stats.recentVisits.length > 0 && (
        <div>
          <p className="mb-3 text-xs font-medium uppercase tracking-wider text-gray-400">Dernières visites</p>
          <div className="divide-y divide-gray-50 rounded border border-gray-100 bg-white">
            {stats.recentVisits.map((visit: any) => (
              <Link
                key={visit.id}
                href={`/admin/customers/${(visit.customer as any)?.id ?? ""}`}
                className="flex items-center justify-between px-4 py-3 hover:bg-gray-50 transition-colors"
              >
                <div className="flex items-center gap-3 min-w-0">
                  <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-gray-100 text-xs font-semibold text-gray-500">
                    {((visit.customer as any)?.first_name?.[0] ?? (visit.customer as any)?.email?.[0] ?? "?").toUpperCase()}
                  </div>
                  <div className="min-w-0">
                    <p className="truncate text-sm font-medium text-gray-900">
                      {(visit.customer as any)?.first_name ?? (visit.customer as any)?.email ?? "—"}
                    </p>
                    {visit.tags?.length > 0 && (
                      <p className="text-xs text-gray-400 truncate">{visit.tags.join(", ")}</p>
                    )}
                  </div>
                </div>
                <div className="ml-4 shrink-0 text-right">
                  <p className="text-xs text-gray-400">{formatDate(visit.created_at)}</p>
                  <p className="text-xs font-medium" style={{ color: "var(--color-primary)" }}>
                    Visite {visit.visit_count}
                  </p>
                </div>
              </Link>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}
