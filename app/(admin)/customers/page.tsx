import { getShopId } from "@/lib/supabase/server";
import { getSupabaseAdminClient } from "@/lib/supabase/admin";
import { CustomerSearchBar } from "@/components/admin/CustomerSearchBar";
import { CustomerRegisterForm } from "./CustomerRegisterForm";
import { formatCustomerName, customerInitial } from "@/lib/utils";
import Link from "next/link";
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

  const { data: shopData } = await admin
    .from("shops")
    .select("shop_type")
    .eq("id", shopId)
    .single();
  const isGrooming = (shopData as any)?.shop_type === "grooming";

  const { data: customers } = await admin
    .from("customers")
    .select("id, first_name, last_name, email, visit_count, opted_in, created_at, unsubscribed_at")
    .eq("shop_id", shopId)
    .order("last_name", { ascending: true })
    .limit(50);

  let silencieux: Array<{ customerId: string; firstName: string | null; lastName: string | null; phone: string | null; lastAppt: string }> = [];

  if (isGrooming) {
    const eightWeeksAgo = new Date();
    eightWeeksAgo.setDate(eightWeeksAgo.getDate() - 56);

    const { data: appts } = await admin
      .from("appointments")
      .select("customer_id, starts_at, customer:customers(id, first_name, last_name, phone)")
      .eq("shop_id", shopId)
      .not("status", "in", '("cancelled","no_show","pending_payment")')
      .order("starts_at", { ascending: false })
      .limit(3000);

    const latestByCustomer = new Map<string, { firstName: string | null; lastName: string | null; phone: string | null; lastAppt: string }>();
    for (const appt of appts ?? []) {
      if (!appt.customer_id) continue;
      const cust = (appt as any).customer;
      if (!latestByCustomer.has(appt.customer_id)) {
        latestByCustomer.set(appt.customer_id, {
          firstName: cust?.first_name ?? null,
          lastName: cust?.last_name ?? null,
          phone: cust?.phone ?? null,
          lastAppt: appt.starts_at,
        });
      }
    }

    for (const [customerId, data] of latestByCustomer.entries()) {
      if (new Date(data.lastAppt) < eightWeeksAgo) {
        silencieux.push({ customerId, ...data });
      }
    }

    silencieux.sort((a, b) => new Date(a.lastAppt).getTime() - new Date(b.lastAppt).getTime());
    silencieux = silencieux.slice(0, 30);
  }

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <h1 className="text-2xl font-bold" style={{ color: T.text }}>Mes client(e)s</h1>
        <CustomerRegisterForm shopId={shopId} />
      </div>

      <CustomerSearchBar shopId={shopId} />

      {isGrooming && silencieux.length > 0 && (
        <div>
          <div className="flex items-center gap-2 mb-3">
            <p className="text-[10px] font-semibold uppercase tracking-widest" style={{ color: "#FF9500" }}>
              {silencieux.length} client{silencieux.length > 1 ? "s" : ""} silencieux
            </p>
            <span className="text-[10px]" style={{ color: "#AEAEB2" }}>— pas vus depuis + de 8 semaines</span>
          </div>
          <div className="rounded-2xl overflow-hidden" style={{ border: "1px solid #FDE68A" }}>
            {silencieux.map((c, idx) => {
              const weeksAgo = Math.floor((Date.now() - new Date(c.lastAppt).getTime()) / (7 * 24 * 60 * 60 * 1000));
              return (
                <Link
                  key={c.customerId}
                  href={`/admin/customers/${c.customerId}`}
                  className="flex items-center justify-between px-4 py-3 transition-all hover:bg-[#FFFBEB] active:bg-[#FEF3C7]"
                  style={idx > 0 ? { borderTop: "1px solid #FDE68A" } : undefined}
                >
                  <div className="flex items-center gap-3 min-w-0">
                    <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full text-xs font-bold"
                      style={{ background: "#FFF3E0", color: "#FF9500" }}>
                      {(c.firstName?.[0] ?? c.lastName?.[0] ?? "?").toUpperCase()}
                    </div>
                    <div className="min-w-0">
                      <p className="truncate text-sm font-semibold" style={{ color: "#1C1C1E" }}>
                        {[c.firstName, c.lastName].filter(Boolean).join(" ") || "Client"}
                      </p>
                      {c.phone && (
                        <p className="text-xs truncate" style={{ color: "#8E8E93" }}>{c.phone}</p>
                      )}
                    </div>
                  </div>
                  <div className="ml-4 shrink-0">
                    <span className="text-[11px] font-semibold" style={{ color: "#FF9500" }}>
                      {weeksAgo} sem.
                    </span>
                  </div>
                </Link>
              );
            })}
          </div>
        </div>
      )}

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
