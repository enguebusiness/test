import { getSupabaseServerClient, getShopId } from "@/lib/supabase/server";
import { formatCustomerName, customerInitial } from "@/lib/utils";
import { getSupabaseAdminClient } from "@/lib/supabase/admin";
import { Users, Repeat2, Tag, Smartphone, TrendingUp, ArrowRight } from "lucide-react";
import Link from "next/link";
import { formatDateShort } from "@/lib/utils";

interface KpiCardProps {
  label: string;
  value: string | number;
  sub?: string;
  icon: React.ReactNode;
  accent?: boolean;
}

function KpiCard({ label, value, sub, icon, accent }: KpiCardProps) {
  return (
    <div className={`rounded-xl border p-5 ${accent ? "border-[var(--color-primary)]/20 bg-[var(--color-primary)]/5" : "border-gray-100 bg-white"}`}>
      <div className="flex items-start justify-between">
        <div>
          <p className="text-xs font-medium uppercase tracking-wider text-gray-400">{label}</p>
          <p className="mt-1.5 text-3xl font-bold text-gray-900 tabular-nums">{value}</p>
          {sub && <p className="mt-0.5 text-xs text-gray-500">{sub}</p>}
        </div>
        <div className="rounded-lg bg-gray-100 p-2 text-gray-400">{icon}</div>
      </div>
    </div>
  );
}

// Graphique sparkline SVG (visites des 14 derniers jours)
function VisitSparkline({ data }: { data: number[] }) {
  if (data.every((v) => v === 0)) return null;
  const max = Math.max(...data, 1);
  const w = 280;
  const h = 48;
  const points = data.map((v, i) => {
    const x = (i / (data.length - 1)) * w;
    const y = h - (v / max) * (h - 4);
    return `${x},${y}`;
  });
  const area = `M${points[0]} L${points.join(" L")} L${w},${h} L0,${h} Z`;
  const line = `M${points[0]} L${points.join(" L")}`;

  return (
    <svg viewBox={`0 0 ${w} ${h}`} className="w-full" preserveAspectRatio="none">
      <path d={area} fill="var(--color-primary)" fillOpacity="0.08" />
      <path d={line} fill="none" stroke="var(--color-primary)" strokeWidth="1.5" strokeLinejoin="round" />
    </svg>
  );
}

async function getAdminStats(shopId: string) {
  const supabase = await getSupabaseServerClient();
  const now = new Date();
  const startOfMonth = new Date(now.getFullYear(), now.getMonth(), 1).toISOString();

  // 14 derniers jours pour le graphique
  const fourteenDaysAgo = new Date(now);
  fourteenDaysAgo.setDate(fourteenDaysAgo.getDate() - 13);
  fourteenDaysAgo.setHours(0, 0, 0, 0);

  const [totalRes, retentionRes, vouchersRes, walletRes, recentVisitsRes, sparklineRes] = await Promise.all([
    // Total clients
    supabase.from("customers").select("id", { count: "exact", head: true }).eq("shop_id", shopId),
    // Taux de retour : clients avec plus de 3 visites
    supabase
      .from("customers")
      .select("id", { count: "exact", head: true })
      .eq("shop_id", shopId)
      .gt("visit_count", 3),
    // Remises ce mois
    supabase
      .from("vouchers")
      .select("id", { count: "exact", head: true })
      .eq("shop_id", shopId)
      .gte("issued_at", startOfMonth),
    // Engagement : clients avec push subscription
    supabase
      .from("push_subscriptions")
      .select("customer_id", { count: "exact", head: true })
      .eq("shop_id", shopId),
    // Visites récentes
    supabase
      .from("visits")
      .select("id, created_at, visit_count, tags, customer:customers(id, first_name, email)")
      .eq("shop_id", shopId)
      .order("created_at", { ascending: false })
      .limit(8),
    // Visites des 14 derniers jours
    supabase
      .from("visits")
      .select("created_at")
      .eq("shop_id", shopId)
      .gte("created_at", fourteenDaysAgo.toISOString()),
  ]);

  const total = totalRes.count ?? 0;
  const returners = retentionRes.count ?? 0;
  const retentionRate = total > 0 ? Math.round((returners / total) * 100) : 0;
  const walletCount = walletRes.count ?? 0;
  const walletRate = total > 0 ? Math.round((walletCount / total) * 100) : 0;

  // Sparkline : agréger par jour
  const sparkline: number[] = Array.from({ length: 14 }, (_, i) => {
    const day = new Date(fourteenDaysAgo);
    day.setDate(day.getDate() + i);
    const dayStr = day.toISOString().slice(0, 10);
    return (sparklineRes.data ?? []).filter(
      (v) => v.created_at.slice(0, 10) === dayStr
    ).length;
  });

  return {
    total,
    retentionRate,
    vouchersThisMonth: vouchersRes.count ?? 0,
    walletRate,
    recentVisits: recentVisitsRes.data ?? [],
    sparkline,
  };
}

export async function AdminCockpit() {
  const shopId = await getShopId();
  if (!shopId) return null;

  const stats = await getAdminStats(shopId);

  return (
    <div className="space-y-8">
      {/* En-tête */}
      <div>
        <h1 className="text-2xl font-semibold text-gray-900">Vue d'ensemble</h1>
        <p className="mt-0.5 text-sm text-gray-500">
          {new Intl.DateTimeFormat("fr-FR", { weekday: "long", day: "numeric", month: "long", year: "numeric" }).format(new Date())}
        </p>
      </div>

      {/* KPI Cards */}
      <div className="grid grid-cols-2 gap-4 lg:grid-cols-4">
        <KpiCard
          label="Total clients"
          value={stats.total}
          icon={<Users className="h-4 w-4" />}
        />
        <KpiCard
          label="Taux de retour"
          value={`${stats.retentionRate}%`}
          sub="clientes revenues 3×+"
          icon={<Repeat2 className="h-4 w-4" />}
          accent
        />
        <KpiCard
          label="Remises ce mois"
          value={stats.vouchersThisMonth}
          sub="-20% accordées"
          icon={<Tag className="h-4 w-4" />}
        />
        <KpiCard
          label="Engagement wallet"
          value={`${stats.walletRate}%`}
          sub="notifications actives"
          icon={<Smartphone className="h-4 w-4" />}
        />
      </div>

      {/* Graphique visites */}
      <div className="rounded-xl border border-gray-100 bg-white p-5">
        <div className="mb-4 flex items-center justify-between">
          <div>
            <p className="text-sm font-medium text-gray-900">Activité — 14 derniers jours</p>
            <p className="text-xs text-gray-400">Passages enregistrés</p>
          </div>
          <TrendingUp className="h-4 w-4 text-gray-300" />
        </div>
        <VisitSparkline data={stats.sparkline} />
        <div className="mt-2 flex justify-between text-[10px] text-gray-300">
          <span>Il y a 14j</span>
          <span>Aujourd'hui</span>
        </div>
      </div>

      {/* Visites récentes */}
      {stats.recentVisits.length > 0 && (
        <div>
          <div className="mb-3 flex items-center justify-between">
            <p className="text-xs font-medium uppercase tracking-wider text-gray-400">
              Derniers passages
            </p>
            <Link
              href="/admin/customers"
              className="flex items-center gap-1 text-xs text-gray-400 hover:text-gray-600"
            >
              Tous les clients <ArrowRight className="h-3 w-3" />
            </Link>
          </div>
          <div className="divide-y divide-gray-50 rounded-xl border border-gray-100 bg-white">
            {stats.recentVisits.map((visit: any) => (
              <Link
                key={visit.id}
                href={`/admin/customers/${visit.customer?.id ?? ""}`}
                className="flex items-center justify-between px-4 py-3 hover:bg-gray-50 transition-colors"
              >
                <div className="flex items-center gap-3 min-w-0">
                  <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-gray-100 text-xs font-semibold text-gray-500">
                    {visit.customer ? customerInitial(visit.customer) : "?"}
                  </div>
                  <div className="min-w-0">
                    <p className="truncate text-sm font-medium text-gray-900">
                      {visit.customer ? formatCustomerName(visit.customer) : "—"}
                    </p>
                    {visit.tags?.length > 0 && (
                      <p className="text-xs text-gray-400 truncate">{visit.tags.join(", ")}</p>
                    )}
                  </div>
                </div>
                <div className="ml-4 shrink-0 text-right">
                  <p className="text-xs text-gray-400">{formatDateShort(visit.created_at)}</p>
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
