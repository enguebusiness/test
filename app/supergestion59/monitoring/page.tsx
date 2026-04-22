import { listShops } from "@/lib/db/superadmin";
import { getDb } from "@/lib/db/client";
import { requireSuperRole } from "@/lib/supergestion59-guard";
import { redirect } from "next/navigation";
import { AlertTriangle, CheckCircle2, Clock, Mail } from "lucide-react";
import { TriggerCronClient } from "./TriggerCronClient";

export const metadata = { title: "Monitoring — SG59" };

function getMonitoringData() {
  const shops = listShops();
  const now = new Date();
  const startOfMonth = new Date(now.getFullYear(), now.getMonth(), 1).toISOString();
  const thirtyDaysAgo = new Date(now.getTime() - 30 * 24 * 60 * 60 * 1000).toISOString();

  // System config: try to read from first available shop DB or use env
  let certExpiry: Date | null = null;
  let appVersion = process.env.APP_VERSION ?? "—";
  let resendLimit = 3000;

  // Aggregate per-shop metrics
  const emailsByShop: { name: string; count: number }[] = [];
  const massAlerts: { shopId: string; shopName: string; created_at: string; metadata: Record<string, unknown> | null }[] = [];
  let totalEmailsMonth = 0;

  for (const shop of shops) {
    try {
      const db = getDb(shop.id);

      // System config (apple cert, resend limit)
      try {
        const configRows = db.prepare("SELECT key, value FROM system_config").all() as { key: string; value: string }[];
        for (const row of configRows) {
          if (row.key === "apple_cert_expires_at" && !certExpiry) {
            certExpiry = new Date(row.value);
          }
          if (row.key === "resend_monthly_limit") {
            resendLimit = parseInt(row.value) || resendLimit;
          }
          if (row.key === "app_version") {
            appVersion = row.value;
          }
        }
      } catch { /* table might not exist */ }

      // Emails this month via audit_logs
      const emailLogs = db.prepare(
        "SELECT action, metadata FROM audit_logs WHERE created_at >= ? AND action IN ('customer.register', 'visit.create')"
      ).all(startOfMonth) as { action: string; metadata: string | null }[];

      let shopEmailCount = 0;
      for (const log of emailLogs) {
        const meta = log.metadata ? (() => { try { return JSON.parse(log.metadata!); } catch { return null; } })() : null;
        const isEmail =
          log.action === "customer.register" ||
          (log.action === "visit.create" && meta?.is_reward === true);
        if (isEmail) shopEmailCount++;
      }

      if (shopEmailCount > 0) {
        emailsByShop.push({ name: shop.name, count: shopEmailCount });
        totalEmailsMonth += shopEmailCount;
      }

      // Mass delete alerts
      const alertRows = db.prepare(
        "SELECT created_at, metadata FROM audit_logs WHERE action = 'alert.mass_delete' AND created_at >= ? ORDER BY created_at DESC LIMIT 10"
      ).all(thirtyDaysAgo) as { created_at: string; metadata: string | null }[];

      for (const row of alertRows) {
        const metadata = row.metadata ? (() => { try { return JSON.parse(row.metadata!); } catch { return null; } })() : null;
        massAlerts.push({ shopId: shop.id, shopName: shop.name, created_at: row.created_at, metadata });
      }
    } catch {
      // Shop DB might not exist yet
    }
  }

  // Sort emails by count desc
  emailsByShop.sort((a, b) => b.count - a.count);
  // Sort alerts by date desc, keep most recent 10
  massAlerts.sort((a, b) => b.created_at.localeCompare(a.created_at));

  const certDaysLeft = certExpiry
    ? Math.ceil((certExpiry.getTime() - now.getTime()) / (1000 * 60 * 60 * 24))
    : null;

  return {
    certExpiry,
    certDaysLeft,
    appVersion,
    totalEmailsMonth,
    resendLimit,
    emailsByShop,
    massAlerts: massAlerts.slice(0, 10),
  };
}

export default async function MonitoringPage() {
  const { response } = await requireSuperRole();
  if (response) redirect("/supergestion59/login");

  const data = getMonitoringData();
  const emailPct = Math.round((data.totalEmailsMonth / data.resendLimit) * 100);

  return (
    <div className="space-y-8">
      <div>
        <h1 className="text-2xl font-semibold text-white">Monitoring technique</h1>
        <p className="mt-0.5 text-sm text-gray-500">Version app : {data.appVersion}</p>
      </div>

      <TriggerCronClient />

      <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
        {/* Certificat Apple */}
        <div className={`rounded-xl border p-5 ${
          data.certDaysLeft !== null && data.certDaysLeft <= 30
            ? "border-red-800 bg-red-950"
            : "border-gray-800 bg-gray-900"
        }`}>
          <div className="mb-3 flex items-center gap-2">
            {data.certDaysLeft !== null && data.certDaysLeft <= 30 ? (
              <AlertTriangle className="h-5 w-5 text-red-400" />
            ) : (
              <CheckCircle2 className="h-5 w-5 text-green-400" />
            )}
            <p className="font-medium text-white">Certificat Apple Developer</p>
          </div>
          {data.certDaysLeft !== null ? (
            <>
              <p className={`text-2xl font-bold tabular-nums ${data.certDaysLeft <= 30 ? "text-red-300" : "text-white"}`}>
                {data.certDaysLeft}j
              </p>
              <p className="mt-1 text-xs text-gray-500">
                Expire le {data.certExpiry?.toLocaleDateString("fr-FR")}
              </p>
              {data.certDaysLeft <= 30 && (
                <p className="mt-2 text-xs text-red-400">
                  Renouvellez sur developer.apple.com avant expiration — les Apple Wallet ne se mettront plus à jour.
                </p>
              )}
            </>
          ) : (
            <p className="text-sm text-gray-500">Date non configurée dans system_config</p>
          )}
        </div>

        {/* Quota Resend */}
        <div className="rounded-xl border border-gray-800 bg-gray-900 p-5">
          <div className="mb-3 flex items-center gap-2">
            <Mail className="h-5 w-5 text-indigo-400" />
            <p className="font-medium text-white">Emails ce mois (Resend)</p>
          </div>
          <p className="text-2xl font-bold tabular-nums text-white">
            {data.totalEmailsMonth}
            <span className="ml-2 text-sm font-normal text-gray-500">/ {data.resendLimit}</span>
          </p>
          <div className="mt-3 h-2 w-full overflow-hidden rounded-full bg-gray-800">
            <div
              className={`h-full rounded-full transition-all ${emailPct > 80 ? "bg-amber-500" : "bg-indigo-500"}`}
              style={{ width: `${Math.min(emailPct, 100)}%` }}
            />
          </div>
          <p className="mt-1 text-xs text-gray-500">{emailPct}% du quota mensuel utilisé</p>
          {emailPct > 80 && (
            <p className="mt-2 text-xs text-amber-400">
              Passage au plan payant Resend recommandé avant la fin du mois.
            </p>
          )}
        </div>
      </div>

      {/* Emails par boutique */}
      {data.emailsByShop.length > 0 && (
        <div>
          <p className="mb-3 text-xs font-medium uppercase tracking-wider text-gray-500">
            Emails par boutique ce mois
          </p>
          <div className="divide-y divide-gray-800 rounded-xl border border-gray-800 bg-gray-900">
            {data.emailsByShop.map((row) => (
              <div key={row.name} className="flex items-center justify-between px-4 py-2.5">
                <p className="text-sm text-gray-300">{row.name}</p>
                <span className="text-sm font-semibold tabular-nums text-white">{row.count}</span>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Alertes masse */}
      <div>
        <p className="mb-3 text-xs font-medium uppercase tracking-wider text-gray-500">
          Alertes suppressions en masse (30 derniers jours)
        </p>
        {data.massAlerts.length === 0 ? (
          <div className="flex items-center gap-2 rounded-xl border border-gray-800 bg-gray-900 px-4 py-3">
            <CheckCircle2 className="h-4 w-4 text-green-400" />
            <p className="text-sm text-gray-400">Aucune alerte</p>
          </div>
        ) : (
          <div className="divide-y divide-gray-800 rounded-xl border border-red-900 bg-red-950">
            {data.massAlerts.map((alert, i) => (
              <div key={i} className="flex items-start gap-3 px-4 py-3">
                <Clock className="mt-0.5 h-4 w-4 shrink-0 text-red-400" />
                <div>
                  <p className="text-sm text-red-300">
                    Boutique <span className="font-mono text-xs">{alert.shopName}</span>
                  </p>
                  <p className="text-xs text-red-500">
                    {new Date(alert.created_at).toLocaleString("fr-FR")}
                    {alert.metadata?.count !== undefined && (
                      <> · {alert.metadata.count as number} suppressions / 5 min</>
                    )}
                  </p>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
