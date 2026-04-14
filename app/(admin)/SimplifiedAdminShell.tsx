import { getDb } from "@/lib/db/client";
import { LogOut, TrendingUp, Users, Mail, CheckCircle, Gift } from "lucide-react";

// ─── Types ────────────────────────────────────────────────────────────────────

interface Campaign {
  id: string;
  name: string;
  sent_at: string;
  sent: number;
  opened: number;
}

interface Stats {
  passagesCeMois: number;
  retoursApresEmail: number;
  recompensesCeMois: number;
  clientsTotal: number;
}

// ─── Données ──────────────────────────────────────────────────────────────────

function getShopStats(shopId: string): Stats {
  const db = getDb(shopId);
  const startOfMonth = new Date(new Date().getFullYear(), new Date().getMonth(), 1).toISOString();

  const { cnt: passagesCeMois } = db
    .prepare("SELECT COUNT(*) as cnt FROM visits WHERE shop_id = ? AND created_at >= ?")
    .get(shopId, startOfMonth) as { cnt: number };

  const { cnt: clientsTotal } = db
    .prepare("SELECT COUNT(*) as cnt FROM customers WHERE shop_id = ? AND email IS NOT NULL AND optin_email = 1")
    .get(shopId) as { cnt: number };

  // Retours après email : clients qui ont visité ce mois ET reçu un email dans les 7 jours précédant la visite
  let retoursApresEmail = 0;
  try {
    const { cnt } = db
      .prepare(
        `SELECT COUNT(DISTINCT v.customer_id) as cnt
         FROM visits v
         WHERE v.shop_id = ? AND v.created_at >= ?
           AND EXISTS (
             SELECT 1 FROM campaign_sends cs
             WHERE cs.customer_id = v.customer_id
               AND cs.shop_id = ?
               AND cs.sent_at BETWEEN datetime(v.created_at, '-7 days') AND v.created_at
           )`
      )
      .get(shopId, startOfMonth, shopId) as { cnt: number };
    retoursApresEmail = cnt;
  } catch { retoursApresEmail = 0; }

  // Récompenses déclenchées ce mois
  let recompensesCeMois = 0;
  try {
    const { cnt } = db
      .prepare(
        "SELECT COUNT(*) as cnt FROM reward_redemptions WHERE shop_id = ? AND redeemed_at >= ?"
      )
      .get(shopId, startOfMonth) as { cnt: number };
    recompensesCeMois = cnt;
  } catch { recompensesCeMois = 0; }

  return { passagesCeMois, retoursApresEmail, recompensesCeMois, clientsTotal };
}

function getRecentCampaigns(shopId: string): Campaign[] {
  const db = getDb(shopId);
  return db
    .prepare(
      `SELECT id, name, sent_at,
         COALESCE(CAST(json_extract(stats, '$.sent') AS INTEGER), 0)   as sent,
         COALESCE(CAST(json_extract(stats, '$.opened') AS INTEGER), 0) as opened
       FROM campaigns
       WHERE shop_id = ? AND status = 'sent'
       ORDER BY sent_at DESC LIMIT 5`
    )
    .all(shopId) as Campaign[];
}

// ─── Composants ───────────────────────────────────────────────────────────────

function KpiCard({
  label, value, sub, icon, accent,
}: {
  label: string; value: string | number; sub?: string;
  icon: React.ReactNode; accent?: boolean;
}) {
  return (
    <div className={`rounded-xl border p-5 ${accent ? "border-indigo-200 bg-indigo-50" : "border-gray-200 bg-white"}`}>
      <div className="flex items-start justify-between">
        <div>
          <p className="text-xs font-medium uppercase tracking-wider text-gray-500">{label}</p>
          <p className="mt-1.5 text-3xl font-bold tabular-nums text-gray-900">{value}</p>
          {sub && <p className="mt-0.5 text-xs text-gray-500">{sub}</p>}
        </div>
        <div className={`rounded-lg p-2 ${accent ? "bg-indigo-100 text-indigo-600" : "bg-gray-100 text-gray-500"}`}>
          {icon}
        </div>
      </div>
    </div>
  );
}

// ─── Shell ────────────────────────────────────────────────────────────────────

interface Props {
  shopId: string;
  shopName: string;
}

export function SimplifiedAdminShell({ shopId, shopName }: Props) {
  const stats = getShopStats(shopId);
  const campaigns = getRecentCampaigns(shopId);

  const monthLabel = new Date().toLocaleDateString("fr-FR", { month: "long", year: "numeric" });

  return (
    <div className="flex min-h-screen flex-col bg-[#F5F4F0]">
      {/* Header */}
      <header className="flex h-14 items-center justify-between border-b border-gray-200 bg-white px-6">
        <div className="flex items-center gap-2">
          <div className="flex h-7 w-7 items-center justify-center rounded-lg bg-indigo-600 text-xs font-bold text-white">
            {shopName.charAt(0).toUpperCase()}
          </div>
          <span className="text-sm font-semibold text-gray-900">{shopName}</span>
        </div>
        <form action="/api/auth/logout" method="POST">
          <button type="submit" className="flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs text-gray-500 hover:bg-gray-100">
            <LogOut className="h-3.5 w-3.5" />
            Déconnexion
          </button>
        </form>
      </header>

      <main className="mx-auto w-full max-w-3xl space-y-8 px-6 py-8">
        {/* Titre */}
        <div>
          <h1 className="text-xl font-semibold text-gray-900">Votre programme fidélité</h1>
          <p className="mt-0.5 text-sm text-gray-500 capitalize">{monthLabel}</p>
        </div>

        {/* KPIs */}
        <div className="grid grid-cols-2 gap-4 sm:grid-cols-4">
          <KpiCard
            label="Passages"
            value={stats.passagesCeMois}
            sub="ce mois"
            icon={<Users className="h-4 w-4" />}
            accent
          />
          <KpiCard
            label="Retours email"
            value={stats.retoursApresEmail}
            sub="après campagne"
            icon={<TrendingUp className="h-4 w-4" />}
          />
          <KpiCard
            label="Récompenses"
            value={stats.recompensesCeMois}
            sub="débloquées"
            icon={<Gift className="h-4 w-4" />}
          />
          <KpiCard
            label="Clients"
            value={stats.clientsTotal}
            sub="avec email"
            icon={<CheckCircle className="h-4 w-4" />}
          />
        </div>

        {/* Campagnes */}
        <div>
          <h2 className="mb-3 text-sm font-semibold text-gray-900">Campagnes envoyées</h2>
          {campaigns.length === 0 ? (
            <div className="rounded-xl border border-dashed border-gray-300 bg-white p-8 text-center">
              <Mail className="mx-auto mb-2 h-8 w-8 text-gray-300" />
              <p className="text-sm text-gray-500">Aucune campagne envoyée pour l'instant</p>
              <p className="mt-1 text-xs text-gray-400">Votre consultant s'en occupe</p>
            </div>
          ) : (
            <div className="divide-y divide-gray-100 overflow-hidden rounded-xl border border-gray-200 bg-white">
              {campaigns.map((c) => {
                const openRate = c.sent > 0 ? Math.round((c.opened / c.sent) * 100) : 0;
                const date = new Date(c.sent_at).toLocaleDateString("fr-FR", {
                  day: "numeric", month: "short", year: "numeric",
                });
                return (
                  <div key={c.id} className="flex items-center justify-between gap-4 px-5 py-4">
                    <div className="min-w-0">
                      <p className="truncate text-sm font-medium text-gray-900">{c.name}</p>
                      <p className="text-xs text-gray-500">{date}</p>
                    </div>
                    <div className="flex shrink-0 items-center gap-4 text-sm">
                      <div className="text-right">
                        <p className="font-semibold text-gray-900">{c.sent}</p>
                        <p className="text-xs text-gray-500">envoyés</p>
                      </div>
                      {openRate > 0 && (
                        <div className="text-right">
                          <p className={`font-semibold ${openRate >= 30 ? "text-emerald-600" : openRate >= 15 ? "text-amber-600" : "text-red-500"}`}>
                            {openRate}%
                          </p>
                          <p className="text-xs text-gray-500">ouverture</p>
                        </div>
                      )}
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>

        {/* Message consulant */}
        <div className="rounded-xl border border-indigo-100 bg-indigo-50 px-5 py-4">
          <p className="text-sm font-medium text-indigo-900">Votre consultant s'occupe de tout</p>
          <p className="mt-1 text-xs text-indigo-700">
            Campagnes, relances, segmentation — vous n'avez rien à configurer.
            Concentrez-vous sur votre boutique.
          </p>
        </div>
      </main>
    </div>
  );
}
