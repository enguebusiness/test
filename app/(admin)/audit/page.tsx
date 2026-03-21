import { getSupabaseServerClient, getShopId } from "@/lib/supabase/server";
import { getAuditLogs } from "@/lib/audit";
import { formatDateShort } from "@/lib/utils";
import { redirect } from "next/navigation";
import { ShieldAlert } from "lucide-react";

export const metadata = { title: "Journal d'audit" };

const ACTION_LABELS: Record<string, { label: string; color: string }> = {
  "customer.register":         { label: "Inscription",         color: "text-blue-600 bg-blue-50" },
  "customer.delete":           { label: "Suppression",         color: "text-red-600 bg-red-50" },
  "visit.create":              { label: "Passage",             color: "text-green-600 bg-green-50" },
  "voucher.redeem":            { label: "Bon utilisé",         color: "text-amber-600 bg-amber-50" },
  "deletion_request.create":   { label: "Demande suppression", color: "text-orange-600 bg-orange-50" },
  "deletion_request.approve":  { label: "Suppression approuvée", color: "text-red-700 bg-red-100" },
  "deletion_request.reject":   { label: "Demande refusée",    color: "text-gray-600 bg-gray-100" },
  "alert.mass_delete":         { label: "⚠ ALERTE MASSE",     color: "text-white bg-red-600" },
};

export default async function AuditPage() {
  const supabase = await getSupabaseServerClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) redirect("/login");

  const role = user.app_metadata?.role ?? "seller";
  if (role !== "admin") redirect("/admin/dashboard");

  const shopId = await getShopId();
  if (!shopId) redirect("/login?error=no-shop");

  const logs = await getAuditLogs(shopId, 100);
  const alerts = logs.filter((l) => l.action === "alert.mass_delete");

  return (
    <div className="space-y-8">
      <div>
        <h1 className="text-2xl font-semibold text-gray-900">Journal d'audit</h1>
        <p className="mt-0.5 text-sm text-gray-500">100 dernières opérations enregistrées</p>
      </div>

      {/* Alerte si suppression en masse détectée */}
      {alerts.length > 0 && (
        <div className="flex items-start gap-3 rounded-xl border border-red-200 bg-red-50 p-4">
          <ShieldAlert className="mt-0.5 h-5 w-5 shrink-0 text-red-500" />
          <div>
            <p className="font-semibold text-red-800">Suppressions en masse détectées</p>
            <p className="mt-0.5 text-sm text-red-700">
              {alerts.length} alerte{alerts.length > 1 ? "s" : ""} dans les dernières 24 heures.
              Vérifiez les entrées marquées <span className="font-mono">ALERTE MASSE</span> ci-dessous.
            </p>
          </div>
        </div>
      )}

      {/* Table des logs */}
      <div className="overflow-hidden rounded-xl border border-gray-100">
        <table className="w-full text-sm">
          <thead className="border-b border-gray-100 bg-gray-50">
            <tr>
              <th className="px-4 py-2.5 text-left text-xs font-medium uppercase tracking-wider text-gray-400">Action</th>
              <th className="px-4 py-2.5 text-left text-xs font-medium uppercase tracking-wider text-gray-400">Rôle</th>
              <th className="px-4 py-2.5 text-left text-xs font-medium uppercase tracking-wider text-gray-400">Détail</th>
              <th className="px-4 py-2.5 text-left text-xs font-medium uppercase tracking-wider text-gray-400">Date</th>
              <th className="px-4 py-2.5 text-left text-xs font-medium uppercase tracking-wider text-gray-400">IP</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-gray-50 bg-white">
            {logs.length === 0 && (
              <tr>
                <td colSpan={5} className="px-4 py-8 text-center text-gray-400">
                  Aucun événement enregistré
                </td>
              </tr>
            )}
            {logs.map((log) => {
              const style = ACTION_LABELS[log.action] ?? { label: log.action, color: "text-gray-600 bg-gray-100" };
              const meta = (log.metadata as Record<string, unknown>) ?? {};
              const detail =
                (meta.customer_email as string) ??
                (meta.email as string) ??
                (meta.name as string) ??
                (log.resource_id ? `#${(log.resource_id as string).slice(0, 8)}` : "—");

              return (
                <tr key={log.id} className={log.action === "alert.mass_delete" ? "bg-red-50" : ""}>
                  <td className="px-4 py-3">
                    <span className={`inline-flex items-center rounded-full px-2 py-0.5 text-xs font-medium ${style.color}`}>
                      {style.label}
                    </span>
                  </td>
                  <td className="px-4 py-3 text-xs text-gray-500">{log.user_role ?? "—"}</td>
                  <td className="px-4 py-3 text-xs text-gray-700 max-w-xs truncate">{detail}</td>
                  <td className="px-4 py-3 text-xs text-gray-400 whitespace-nowrap">
                    {formatDateShort(log.created_at)}
                  </td>
                  <td className="px-4 py-3 font-mono text-xs text-gray-300">{(log.ip as string) ?? "—"}</td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
    </div>
  );
}
