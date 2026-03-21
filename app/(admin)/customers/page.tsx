import { getSupabaseServerClient, getShopId } from "@/lib/supabase/server";
import { CustomerSearchBar } from "@/components/admin/CustomerSearchBar";
import { CustomerRegisterForm } from "./CustomerRegisterForm";
import { formatDate, formatCustomerName, customerInitial } from "@/lib/utils";
import { Badge } from "@/components/ui/badge";
import Link from "next/link";
import { Download } from "lucide-react";

export const metadata = { title: "Clients" };

export default async function CustomersPage() {
  const shopId = await getShopId();
  if (!shopId) return null;

  const supabase = await getSupabaseServerClient();
  const { data: customers } = await supabase
    .from("customers")
    .select("*")
    .eq("shop_id", shopId)
    .order("last_name", { ascending: true })
    .limit(50);

  return (
    <div className="space-y-8">
      <div className="flex items-center justify-between">
        <h1 className="text-xl font-semibold text-gray-900">Clients</h1>
        <div className="flex items-center gap-2">
          <a
            href="/api/customers/export"
            className="flex items-center gap-1.5 rounded border border-gray-200 bg-white px-3 py-1.5 text-xs text-gray-600 transition-colors hover:bg-gray-50"
            download
          >
            <Download className="h-3.5 w-3.5" />
            Exporter CSV
          </a>
          <CustomerRegisterForm shopId={shopId} />
        </div>
      </div>

      {/* Recherche */}
      <CustomerSearchBar shopId={shopId} />

      {/* Liste */}
      <div>
        <p className="mb-3 text-xs font-medium uppercase tracking-wider text-gray-400">
          {customers?.length ?? 0} client{(customers?.length ?? 0) > 1 ? "s" : ""}
        </p>
        <div className="divide-y divide-gray-50 rounded border border-gray-100 bg-white">
          {customers?.map((customer) => (
            <Link
              key={customer.id}
              href={`/admin/customers/${customer.id}`}
              className="flex items-center justify-between px-4 py-3 hover:bg-gray-50 transition-colors"
            >
              <div className="flex items-center gap-3 min-w-0">
                <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-[var(--color-primary)] text-white text-xs font-semibold">
                  {customerInitial(customer)}
                </div>
                <div className="min-w-0">
                  <p className="truncate text-sm font-medium text-gray-900">
                    {formatCustomerName(customer)}
                  </p>
                  <p className="text-xs text-gray-500 truncate">{customer.email}</p>
                </div>
              </div>
              <div className="ml-4 shrink-0 flex items-center gap-2">
                {!customer.opted_in && (
                  <Badge variant="warning">En attente</Badge>
                )}
                <p className="text-xs text-gray-400">{formatDate(customer.created_at)}</p>
              </div>
            </Link>
          ))}

          {(!customers || customers.length === 0) && (
            <div className="px-4 py-8 text-center text-sm text-gray-400">
              Aucun client enregistré
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
