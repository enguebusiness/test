import { getShopId } from "@/lib/supabase/server";
import { getSupabaseAdminClient } from "@/lib/supabase/admin";
import { CustomerSearchBar } from "@/components/admin/CustomerSearchBar";
import { CustomerRegisterForm } from "./CustomerRegisterForm";
import { formatCustomerName, customerInitial } from "@/lib/utils";
import Link from "next/link";
import { Download } from "lucide-react";

export const metadata = { title: "Clients" };

function relativeTime(iso: string): string {
  const diff = Date.now() - new Date(iso).getTime();
  const min = Math.floor(diff / 60_000);
  if (min < 2) return "À l'instant";
  if (min < 60) return `Il y a ${min} min`;
  const h = Math.floor(min / 60);
  if (h < 24) return `Il y a ${h}h`;
  const d = Math.floor(h / 24);
  if (d === 1) return "Hier";
  if (d < 30) return `Il y a ${d}j`;
  return new Intl.DateTimeFormat("fr-FR", { day: "numeric", month: "short", year: "numeric" }).format(
    new Date(iso)
  );
}

export default async function CustomersPage() {
  const shopId = await getShopId();
  if (!shopId) return null;

  const admin = getSupabaseAdminClient();
  const { data: customers } = await admin
    .from("customers")
    .select("*")
    .eq("shop_id", shopId)
    .order("last_name", { ascending: true })
    .limit(50);

  return (
    <div className="space-y-8">
      {/* En-tête */}
      <div className="flex items-center justify-between">
        <h1 className="serif text-xl font-semibold text-white">Base clients</h1>
        <div className="flex items-center gap-2">
          <a
            href="/api/customers/export"
            className="flex items-center gap-1.5 rounded px-3 py-1.5 text-xs text-white/45 transition-colors hover:text-white/70"
            style={{ border: "0.5px solid rgba(229,229,229,0.15)" }}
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
        <p className="mb-3 text-[10px] font-medium uppercase tracking-widest text-white/30">
          {customers?.length ?? 0} client{(customers?.length ?? 0) > 1 ? "s" : ""}
        </p>
        <div className="glass-card rounded-xl overflow-hidden">
          {customers?.map((customer, idx) => {
            const isPrestige = (customer.visit_count ?? 0) >= 8;
            return (
              <Link
                key={customer.id}
                href={`/admin/customers/${customer.id}`}
                className="flex items-center justify-between px-4 py-3 transition-colors hover:bg-white/[0.03]"
                style={idx > 0 ? { borderTop: "0.5px solid rgba(229,229,229,0.07)" } : undefined}
              >
                <div className="flex items-center gap-3 min-w-0">
                  <div
                    className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full text-xs font-semibold"
                    style={{
                      background: isPrestige
                        ? "rgba(229,229,229,0.12)"
                        : "rgba(229,229,229,0.06)",
                      color: isPrestige ? "rgba(229,229,229,0.8)" : "rgba(229,229,229,0.4)",
                    }}
                  >
                    {customerInitial(customer)}
                  </div>
                  <div className="min-w-0">
                    <div className="flex items-center gap-2">
                      <p className="truncate text-sm font-medium text-white/80">
                        {formatCustomerName(customer)}
                      </p>
                      {isPrestige && (
                        <span
                          className="shrink-0 rounded px-1.5 py-0.5 text-[9px] font-medium tracking-wide"
                          style={{
                            background: "rgba(229,229,229,0.08)",
                            color: "rgba(229,229,229,0.55)",
                            border: "0.5px solid rgba(229,229,229,0.18)",
                          }}
                        >
                          PRESTIGE
                        </span>
                      )}
                    </div>
                    <p className="text-xs text-white/30 truncate">{customer.email}</p>
                  </div>
                </div>
                <div className="ml-4 shrink-0 flex items-center gap-3">
                  {!customer.opted_in && (
                    <span
                      className="rounded px-1.5 py-0.5 text-[10px] font-medium"
                      style={{
                        background: "rgba(234,179,8,0.1)",
                        color: "rgba(234,179,8,0.7)",
                        border: "0.5px solid rgba(234,179,8,0.2)",
                      }}
                    >
                      En attente
                    </span>
                  )}
                  <p className="text-xs text-white/25">{relativeTime(customer.created_at)}</p>
                </div>
              </Link>
            );
          })}

          {(!customers || customers.length === 0) && (
            <div className="px-4 py-10 text-center text-sm text-white/25">
              Aucun client enregistré
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
