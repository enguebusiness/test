import { getSupabaseServerClient, getShopId } from "@/lib/supabase/server";
import { getSupabaseAdminClient } from "@/lib/supabase/admin";
import { redirect } from "next/navigation";
import { formatDateShort } from "@/lib/utils";
import { DeletionReviewButtons } from "./DeletionReviewButtons";

export const metadata = { title: "Demandes de suppression" };

export default async function DeletionRequestsPage() {
  const supabase = await getSupabaseServerClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) redirect("/login");

  const role = user.app_metadata?.role ?? "seller";
  if (role !== "admin") redirect("/admin/dashboard");

  const shopId = await getShopId();
  if (!shopId) redirect("/login?error=no-shop");

  const admin = getSupabaseAdminClient();
  const { data: requests } = await admin
    .from("deletion_requests")
    .select("*")
    .eq("shop_id", shopId)
    .order("created_at", { ascending: false });

  const pending = (requests ?? []).filter((r) => r.status === "pending");
  const processed = (requests ?? []).filter((r) => r.status !== "pending");

  return (
    <div className="space-y-8">
      <div>
        <h1 className="text-2xl font-semibold text-gray-900">Demandes de suppression</h1>
        <p className="mt-0.5 text-sm text-gray-500">Droit à l'effacement — RGPD art. 17</p>
      </div>

      {/* Demandes en attente */}
      <div>
        <p className="mb-3 text-xs font-medium uppercase tracking-wider text-gray-400">
          En attente ({pending.length})
        </p>

        {pending.length === 0 ? (
          <div className="rounded-xl border border-gray-100 bg-white px-4 py-8 text-center text-sm text-gray-400">
            Aucune demande en attente
          </div>
        ) : (
          <div className="divide-y divide-gray-50 rounded-xl border border-gray-100 bg-white">
            {pending.map((req) => (
              <div key={req.id} className="px-4 py-4">
                <div className="flex items-start justify-between gap-4">
                  <div className="min-w-0">
                    <p className="font-medium text-gray-900">
                      {req.customer_name ?? req.customer_email}
                    </p>
                    <p className="text-xs text-gray-500">{req.customer_email}</p>
                    <p className="mt-1 text-xs text-gray-400">
                      Demandé par <span className="text-gray-600">{req.requested_by_name}</span>
                      {" · "}
                      {formatDateShort(req.created_at)}
                    </p>
                    {req.reason && (
                      <p className="mt-1.5 rounded bg-gray-50 px-2 py-1 text-xs text-gray-600">
                        « {req.reason} »
                      </p>
                    )}
                    {!req.customer_id && (
                      <p className="mt-1 text-xs text-amber-600">
                        Le compte a déjà été supprimé
                      </p>
                    )}
                  </div>
                  <DeletionReviewButtons requestId={req.id} />
                </div>
              </div>
            ))}
          </div>
        )}
      </div>

      {/* Historique */}
      {processed.length > 0 && (
        <div>
          <p className="mb-3 text-xs font-medium uppercase tracking-wider text-gray-400">
            Historique ({processed.length})
          </p>
          <div className="divide-y divide-gray-50 rounded-xl border border-gray-100 bg-white">
            {processed.map((req) => (
              <div key={req.id} className="flex items-center justify-between px-4 py-3">
                <div>
                  <p className="text-sm font-medium text-gray-700">
                    {req.customer_name ?? req.customer_email}
                  </p>
                  <p className="text-xs text-gray-400">
                    {req.requested_by_name} · {formatDateShort(req.created_at)}
                  </p>
                </div>
                <span
                  className={`rounded-full px-2.5 py-0.5 text-xs font-medium ${
                    req.status === "approved"
                      ? "bg-green-50 text-green-700"
                      : "bg-gray-100 text-gray-500"
                  }`}
                >
                  {req.status === "approved" ? "Approuvé" : "Refusé"}
                </span>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}
