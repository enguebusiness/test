import { getShopId } from "@/lib/supabase/server";
import { getSupabaseAdminClient } from "@/lib/supabase/admin";
import { CustomerSearchBar } from "@/components/admin/CustomerSearchBar";
import { CustomerRegisterForm } from "./CustomerRegisterForm";
import { CustomersListWithFilter } from "./CustomersListWithFilter";
import { GroomingCustomersList } from "./GroomingCustomersList";
import { PageWrapper } from "@/components/ui/PageWrapper";
import type { Metadata } from "next";

export const dynamic = "force-dynamic";
export const metadata: Metadata = { title: "Clients" };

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
    .select("id, first_name, last_name, email, visit_count, opted_in, created_at, unsubscribed_at, last_visit_at")
    .eq("shop_id", shopId)
    .order("last_visit_at", { ascending: false, nullsFirst: false })
    .limit(200);

  if (!isGrooming) {
    return (
      <PageWrapper className="space-y-6">
        <div className="flex items-center justify-between">
          <h1 className="text-2xl font-bold" style={{ color: "#1C1C1E" }}>Mes client(e)s</h1>
          <CustomerRegisterForm shopId={shopId} />
        </div>
        <CustomerSearchBar shopId={shopId} />
        <CustomersListWithFilter customers={customers ?? []} />
      </PageWrapper>
    );
  }

  // ─── Grooming: fetch extra data ───────────────────────────────────────────

  const now = new Date();
  const todayStart = new Date(now.getFullYear(), now.getMonth(), now.getDate()).toISOString();
  const todayEnd = new Date(now.getFullYear(), now.getMonth(), now.getDate(), 23, 59, 59).toISOString();
  const eightWeeksAgo = new Date(now.getTime() - 56 * 86_400_000).toISOString();

  // Upcoming 7 days for birthdays (month-day format "MM-DD")
  const next7Days: string[] = [];
  for (let i = 0; i <= 7; i++) {
    const d = new Date(now.getTime() + i * 86_400_000);
    const mm = String(d.getMonth() + 1).padStart(2, "0");
    const dd = String(d.getDate()).padStart(2, "0");
    next7Days.push(`${mm}-${dd}`);
  }

  const [todayApptsRes, recallApptsRes, birthdayPetsRes] = await Promise.all([
    // RDV aujourd'hui
    admin
      .from("appointments")
      .select("id, starts_at, status, customer_id, customer:customers(first_name, last_name), pet:pets(name)")
      .eq("shop_id", shopId)
      .not("status", "in", '("cancelled","no_show")')
      .gte("starts_at", todayStart)
      .lte("starts_at", todayEnd)
      .order("starts_at"),
    // Clients à rappeler (sans RDV depuis 8+ semaines)
    admin
      .from("appointments")
      .select("customer_id, starts_at, customer:customers(first_name, last_name), pet:pets(name)")
      .eq("shop_id", shopId)
      .not("status", "in", '("cancelled","no_show","pending_payment")')
      .order("starts_at", { ascending: false })
      .limit(3000),
    // Animaux avec anniversaire dans les 7 prochains jours
    admin
      .from("pets")
      .select("id, name, birth_month_day, customer_id, customer:customers(first_name, last_name)")
      .eq("shop_id", shopId)
      .not("birth_month_day", "is", null)
      .in("birth_month_day", next7Days),
  ]);

  // Build today's appointments
  const todayAppts = ((todayApptsRes.data ?? []) as any[]).map((a) => ({
    customerId: a.customer_id,
    customerName: [a.customer?.first_name, a.customer?.last_name].filter(Boolean).join(" ") || "Client",
    petName: a.pet?.name ?? null,
    time: new Date(a.starts_at).toLocaleTimeString("fr-FR", { hour: "2-digit", minute: "2-digit" }),
    status: a.status,
    appointmentId: a.id,
  }));

  // Build recall customers (latest appt per customer, filter < 8 weeks)
  const latestByCustomer = new Map<string, { name: string; petName: string | null; lastAppt: string }>();
  for (const appt of (recallApptsRes.data ?? []) as any[]) {
    if (!appt.customer_id) continue;
    if (!latestByCustomer.has(appt.customer_id)) {
      const name = [appt.customer?.first_name, appt.customer?.last_name].filter(Boolean).join(" ") || "Cliente";
      latestByCustomer.set(appt.customer_id, { name, petName: appt.pet?.name ?? null, lastAppt: appt.starts_at });
    }
  }
  const recallCustomers: { customerId: string; customerName: string; petName: string | null; lastAppt: string; weeksAgo: number }[] = [];
  for (const [customerId, data] of latestByCustomer.entries()) {
    if (new Date(data.lastAppt) < new Date(eightWeeksAgo)) {
      const weeksAgo = Math.floor((now.getTime() - new Date(data.lastAppt).getTime()) / (7 * 86_400_000));
      recallCustomers.push({ customerId, customerName: data.name, petName: data.petName, lastAppt: data.lastAppt, weeksAgo });
    }
  }
  recallCustomers.sort((a, b) => new Date(a.lastAppt).getTime() - new Date(b.lastAppt).getTime());

  // Build birthday pets
  const birthdayPets = ((birthdayPetsRes.data ?? []) as any[]).map((p) => {
    const [bMm, bDd] = (p.birth_month_day as string).split("-").map(Number);
    const thisYear = new Date(now.getFullYear(), bMm - 1, bDd);
    const daysUntil = Math.round((thisYear.getTime() - now.getTime()) / 86_400_000);
    return {
      customerId: p.customer_id,
      customerName: [p.customer?.first_name, p.customer?.last_name].filter(Boolean).join(" ") || "Cliente",
      petName: p.name as string,
      birthDate: p.birth_month_day as string,
      daysUntil: Math.max(0, daysUntil),
    };
  }).sort((a, b) => a.daysUntil - b.daysUntil);

  return (
    <PageWrapper className="space-y-6">
      <div className="flex items-center justify-between">
        <h1 className="text-2xl font-bold" style={{ color: "#1C1C1E" }}>Clients</h1>
        <CustomerRegisterForm shopId={shopId} />
      </div>

      <CustomerSearchBar shopId={shopId} />

      <GroomingCustomersList
        todayAppts={todayAppts}
        recallCustomers={recallCustomers}
        birthdayPets={birthdayPets}
        allCustomers={customers ?? []}
      />
    </PageWrapper>
  );
}
