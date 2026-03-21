import { getSupabaseAdminClient } from "@/lib/supabase/admin";
import { AlertTriangle, CheckCircle2, Clock, Mail } from "lucide-react";

export const metadata = { title: "Monitoring — SG59" };

async function getMonitoringData() {
  const admin = getSupabaseAdminClient();
  const now = new Date();
  const startOfMonth = new Date(now.getFullYear(), now.getMonth(), 1).toISOString();

  const [configRes, emailsRes, massAlertsRes, shopsRes] = await Promise.all([
    // Config système
    admin.from("system_config").select("*"),
    // Emails envoyés ce mois (approx via audit_logs)
    admin.from("audit_logs").select("shop_id, action, metadata").gte("created_at", startOfMonth)
      .in("action", ["customer.register", "visit.create"]),
    // Alertes en masse récentes
    admin.from("audit_logs").select("*").eq("action", "alert.mass_delete")
      .gte("created_at", new Date(now.getTime() - 30 * 24 * 60 * 60 * 1000).toISOString())
      .order("created_at", { ascending: false }).limit(10),
    // Boutiques pour grouper les emails
    admin.from("shops").select("id, name"),
  ]);

  const config: Record<string, string> = {};
  for (const row of configRes.data ?? []) {
    config[row.key] = row.value;
  }

  // Jours restants avant expiration du certificat Apple
  const certExpiry = config.apple_cert_expires_at ? new Date(config.apple_cert_expires_at) : null;
  const certDaysLeft = certExpiry ? Math.ceil((certExpiry.getTime() - now.getTime()) / (1000 * 60 * 60 * 24)) : null;

  // Emails par boutique ce mois (welcome + voucher)
  const shopMap: Record<string, string> = {};
  for (const s of shopsRes.data ?? []) shopMap[s.id] = s.name;

  const emailsByShop: Record<string, number> = {};
  for (const log of emailsRes.data ?? []) {
    // welcome email = customer.register
    // voucher email = visit.create with is_reward = true
    const isEmail = log.action === "customer.register" ||
      (log.action === "visit.create" && (log.metadata as Record<string, unknown>)?.is_reward === true);
    if (isEmail) emailsByShop[log.shop_id] = (emailsByShop[log.shop_id] ?? 0) + 1;
  }

  const totalEmailsMonth = Object.values(emailsByShop).reduce((a, b) => a + b, 0);
  const resendLimit = parseInt(config.resend_monthly_limit ?? "3000");

  return {
    certExpiry,
    certDaysLeft,
    appVersion: config.app_version ?? "—",
    totalEmailsMonth,
    resendLimit,
    emailsByShop: Object.entries(emailsByShop)
      .sort(([, a], [, b]) => b - a)
      .map(([shopId, count]) => ({ name: shopMap[shopId] ?? shopId.slice(0, 8), count })),
    massAlerts: massAlertsRes.data ?? [],
  };
}

export default async function MonitoringPage() {
  const data = await getMonitoringData();
  const emailPct = Math.round((data.totalEmailsMonth / data.resendLimit) * 100);

  return (
    <div className="space-y-8">
      <div>
        <h1 className="text-2xl font-semibold text-white">Monitoring technique</h1>
        <p className="mt-0.5 text-sm text-gray-500">Version app : {data.appVersion}</p>
      </div>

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
            {data.massAlerts.map((alert) => (
              <div key={alert.id} className="flex items-start gap-3 px-4 py-3">
                <Clock className="mt-0.5 h-4 w-4 shrink-0 text-red-400" />
                <div>
                  <p className="text-sm text-red-300">
                    Boutique <span className="font-mono text-xs">{alert.shop_id.slice(0, 8)}</span>
                  </p>
                  <p className="text-xs text-red-500">
                    {new Date(alert.created_at).toLocaleString("fr-FR")}
                    {" · "}
                    {((alert.metadata as Record<string, unknown>)?.count as number)} suppressions / 5 min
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
