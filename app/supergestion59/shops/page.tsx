import { getSupabaseAdminClient } from "@/lib/supabase/admin";
import { formatDateShort } from "@/lib/utils";
import Link from "next/link";
import { ShopRowActions } from "./ShopRowActions";
import { Plus } from "lucide-react";

export const metadata = { title: "Boutiques — SG59" };

export default async function ShopsPage() {
  const admin = getSupabaseAdminClient();
  const { data: shops } = await admin
    .from("shops")
    .select("id, name, slug, admin_email, active, setup_paid, plan_start_at, plan_price_cents, created_at")
    .order("created_at", { ascending: false });

  const list = shops ?? [];
  const mrr = list.filter((s) => s.active && s.plan_start_at)
    .reduce((acc, s) => acc + s.plan_price_cents, 0) / 100;

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-semibold text-white">Boutiques</h1>
          <p className="mt-0.5 text-sm text-gray-500">
            {list.length} boutique{list.length !== 1 ? "s" : ""} · MRR {mrr.toFixed(0)} €/mois
          </p>
        </div>
        <Link
          href="/supergestion59/shops/new"
          className="flex items-center gap-1.5 rounded-lg bg-indigo-600 px-4 py-2 text-sm font-medium text-white hover:bg-indigo-500 transition-colors"
        >
          <Plus className="h-4 w-4" />
          Nouvelle boutique
        </Link>
      </div>

      <div className="overflow-hidden rounded-xl border border-gray-800">
        <table className="w-full text-sm">
          <thead className="border-b border-gray-800 bg-gray-900">
            <tr>
              <th className="px-4 py-3 text-left text-xs font-medium uppercase tracking-wider text-gray-500">Boutique</th>
              <th className="px-4 py-3 text-left text-xs font-medium uppercase tracking-wider text-gray-500">Setup</th>
              <th className="px-4 py-3 text-left text-xs font-medium uppercase tracking-wider text-gray-500">Plan</th>
              <th className="px-4 py-3 text-left text-xs font-medium uppercase tracking-wider text-gray-500">Depuis</th>
              <th className="px-4 py-3 text-left text-xs font-medium uppercase tracking-wider text-gray-500">Statut</th>
              <th className="px-4 py-3 text-right text-xs font-medium uppercase tracking-wider text-gray-500">Actions</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-gray-800 bg-gray-950">
            {list.map((shop) => (
              <tr key={shop.id} className={shop.active ? "" : "opacity-50"}>
                <td className="px-4 py-3">
                  <Link href={`/supergestion59/shops/${shop.id}`} className="font-medium text-white hover:text-indigo-400">
                    {shop.name}
                  </Link>
                  <p className="text-xs text-gray-500">{shop.admin_email}</p>
                </td>
                <td className="px-4 py-3">
                  {shop.setup_paid ? (
                    <span className="text-xs text-green-400">Payé</span>
                  ) : (
                    <span className="text-xs text-amber-400">En attente</span>
                  )}
                </td>
                <td className="px-4 py-3 text-xs text-gray-400">
                  {(shop.plan_price_cents / 100).toFixed(0)} €/mois
                </td>
                <td className="px-4 py-3 text-xs text-gray-500">
                  {shop.plan_start_at ? formatDateShort(shop.plan_start_at) : "—"}
                </td>
                <td className="px-4 py-3">
                  <span className={`rounded-full px-2 py-0.5 text-xs font-medium ${shop.active ? "bg-green-900 text-green-400" : "bg-red-900 text-red-400"}`}>
                    {shop.active ? "Active" : "Suspendue"}
                  </span>
                </td>
                <td className="px-4 py-3 text-right">
                  <ShopRowActions shopId={shop.id} active={shop.active} adminEmail={shop.admin_email} />
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}
