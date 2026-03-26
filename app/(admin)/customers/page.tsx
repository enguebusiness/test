import { getShopId } from "@/lib/supabase/server";
import { getSupabaseAdminClient } from "@/lib/supabase/admin";
import { CustomerSearchBar } from "@/components/admin/CustomerSearchBar";
import { CustomerRegisterForm } from "./CustomerRegisterForm";
import { formatCustomerName, customerInitial } from "@/lib/utils";
import Link from "next/link";
import { Download } from "lucide-react";
import type { Metadata } from "next";

export const metadata: Metadata = { title: "Clients" };

const T = {
  text: "#1C1C1E", textSec: "#48484A", textTer: "#8E8E93", textQ: "#AEAEB2",
  border: "1px solid #E5E5EA", borderSubtle: "1px solid #F2F2F7",
  accent: "#5865F2", accentLight: "#EEF0FF",
};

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
  return new Intl.DateTimeFormat("fr-FR", { day: "numeric", month: "short", year: "numeric" }).format(new Date(iso));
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
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <h1 className="text-2xl font-bold" style={{ color: T.text }}>Mes clientes</h1>
        <div className="flex items-center gap-2">
          <a
            href="/api/customers/export"
            className="flex items-center gap-1.5 rounded-xl px-3 py-1.5 text-xs font-medium transition-all hover:opacity-70"
            style={{ background: "#F2F2F7", border: T.border, color: T.textTer }}
            download
          >
            <Download className="h-3.5 w-3.5" />
            Exporter CSV
          </a>
          <CustomerRegisterForm shopId={shopId} />
        </div>
      </div>

      <CustomerSearchBar shopId={shopId} />

      <div>
        <p className="mb-3 text-[10px] font-semibold uppercase tracking-widest" style={{ color: T.textQ }}>
          {customers?.length ?? 0} client{(customers?.length ?? 0) > 1 ? "s" : ""}
        </p>
        <div className="bento-card overflow-hidden">
          {customers?.map((customer, idx) => {
            const isPrestige = (customer.visit_count ?? 0) >= 8;
            return (
              <Link
                key={customer.id}
                href={`/admin/customers/${customer.id}`}
                className="flex items-center justify-between px-4 py-3 transition-all hover:bg-[#F2F2F7] active:bg-[#E5E5EA]"
                style={idx > 0 ? { borderTop: "1px solid #F2F2F7" } : undefined}
              >
                <div className="flex items-center gap-3 min-w-0">
                  <div
                    className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full text-xs font-bold"
                    style={{ background: T.accentLight, color: T.accent }}
                  >
                    {customerInitial(customer)}
                  </div>
                  <div className="min-w-0">
                    <div className="flex items-center gap-2">
                      <p className="truncate text-sm font-semibold" style={{ color: T.text }}>
                        {formatCustomerName(customer)}
                      </p>
                      {isPrestige && (
                        <span
                          className="shrink-0 rounded-full px-2 py-0.5 text-[9px] font-bold tracking-wide"
                          style={{ background: "#FFF3E0", color: "#FF9500" }}
                        >
                          PRESTIGE
                        </span>
                      )}
                    </div>
                    <p className="text-xs truncate" style={{ color: T.textTer }}>{customer.email}</p>
                  </div>
                </div>
                <div className="ml-4 shrink-0 flex items-center gap-3">
                  {!customer.opted_in && (
                    <span
                      className="rounded-full px-2 py-0.5 text-[10px] font-medium"
                      style={{ background: "#FFF9E6", color: "#92610A", border: "1px solid #FDE68A" }}
                    >
                      En attente
                    </span>
                  )}
                  <p className="text-xs" style={{ color: T.textQ }}>{relativeTime(customer.created_at)}</p>
                </div>
              </Link>
            );
          })}

          {(!customers || customers.length === 0) && (
            <div className="px-4 py-10 text-center text-sm" style={{ color: T.textQ }}>
              Aucun client enregistré
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
