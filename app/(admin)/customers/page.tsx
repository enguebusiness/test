import { redirect } from "next/navigation";
import { cookies } from "next/headers";
import { verifySession } from "@/lib/db/auth";
import { getDb } from "@/lib/db/client";
import { shopKey, decryptRow } from "@/lib/db/crypto";
import { CustomerSearchBar } from "@/components/admin/CustomerSearchBar";
import { CustomerRegisterForm } from "./CustomerRegisterForm";
import { CustomersListWithFilter } from "./CustomersListWithFilter";
import { GroomingCustomersList } from "./GroomingCustomersList";
import { PageWrapper } from "@/components/ui/PageWrapper";
import type { Metadata } from "next";

export const dynamic = "force-dynamic";
export const metadata: Metadata = { title: "Clients" };

export default async function CustomersPage() {
  const jar = await cookies();
  const token = jar.get("admin_session")?.value;
  if (!token) redirect("/login");
  const session = await verifySession(token);
  if (!session) redirect("/login");
  const { shopId } = session;

  const db = getDb(shopId);
  const key = shopKey(shopId);

  const shopRow = db.prepare("SELECT shop_type FROM shops WHERE id=?").get(shopId) as { shop_type?: string } | null;
  const isGrooming = shopRow?.shop_type === "grooming";

  const customerRaws = db.prepare(
    "SELECT id, first_name, last_name, email, visit_count, opted_in, created_at, unsubscribed_at, last_visit_at FROM customers WHERE shop_id=? ORDER BY last_visit_at DESC NULLS LAST LIMIT 200"
  ).all(shopId) as any[];
  const customers = customerRaws.map(r => decryptRow(r, key, ["first_name", "last_name", "email"]));

  if (!isGrooming) {
    return (
      <PageWrapper className="space-y-6">
        <div className="flex items-center justify-between">
          <h1 className="text-2xl font-bold" style={{ color: "#1C1C1E" }}>Mes client(e)s</h1>
          <CustomerRegisterForm shopId={shopId} />
        </div>
        <CustomerSearchBar shopId={shopId} />
        <CustomersListWithFilter customers={customers} />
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

  // RDV aujourd'hui
  const todayApptsRaw = db.prepare(
    `SELECT a.id, a.starts_at, a.status, a.customer_id,
            c.first_name AS cust_first_name, c.last_name AS cust_last_name,
            p.name AS pet_name
     FROM appointments a
     LEFT JOIN customers c ON c.id = a.customer_id
     LEFT JOIN pets p ON p.id = a.pet_id
     WHERE a.shop_id=? AND a.status NOT IN ('cancelled','no_show')
       AND a.starts_at>=? AND a.starts_at<=?
     ORDER BY a.starts_at`
  ).all(shopId, todayStart, todayEnd) as any[];

  const todayAppts = todayApptsRaw.map(a => {
    const dec = decryptRow(a, key, ["cust_first_name", "cust_last_name"]);
    return {
      customerId: a.customer_id as string,
      customerName: [dec.cust_first_name, dec.cust_last_name].filter(Boolean).join(" ") || "Client",
      petName: (a.pet_name as string | null) ?? null,
      time: new Date(a.starts_at as string).toLocaleTimeString("fr-FR", { hour: "2-digit", minute: "2-digit" }),
      status: a.status as string,
      appointmentId: a.id as string,
    };
  });

  // Clients à rappeler
  const recallApptsRaw = db.prepare(
    `SELECT a.customer_id, a.starts_at,
            c.first_name AS cust_first_name, c.last_name AS cust_last_name,
            p.name AS pet_name
     FROM appointments a
     LEFT JOIN customers c ON c.id = a.customer_id
     LEFT JOIN pets p ON p.id = a.pet_id
     WHERE a.shop_id=? AND a.status NOT IN ('cancelled','no_show','pending_payment')
     ORDER BY a.starts_at DESC
     LIMIT 3000`
  ).all(shopId) as any[];

  const latestByCustomer = new Map<string, { name: string; petName: string | null; lastAppt: string }>();
  for (const appt of recallApptsRaw) {
    if (!appt.customer_id) continue;
    if (!latestByCustomer.has(appt.customer_id)) {
      const dec = decryptRow(appt, key, ["cust_first_name", "cust_last_name"]);
      const name = [dec.cust_first_name, dec.cust_last_name].filter(Boolean).join(" ") || "Cliente";
      latestByCustomer.set(appt.customer_id, { name, petName: appt.pet_name ?? null, lastAppt: appt.starts_at });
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

  // Animaux avec anniversaire dans les 7 prochains jours
  const placeholders = next7Days.map(() => "?").join(",");
  const birthdayPetsRaw = db.prepare(
    `SELECT p.id, p.name, strftime('%m-%d', p.birth_date) AS birth_month_day, p.customer_id,
            c.first_name AS cust_first_name, c.last_name AS cust_last_name
     FROM pets p
     LEFT JOIN customers c ON c.id = p.customer_id
     WHERE p.shop_id=? AND p.birth_date IS NOT NULL
       AND strftime('%m-%d', p.birth_date) IN (${placeholders})`
  ).all(shopId, ...next7Days) as any[];

  const birthdayPets = birthdayPetsRaw.map(p => {
    const dec = decryptRow(p, key, ["cust_first_name", "cust_last_name"]);
    const [bMm, bDd] = (p.birth_month_day as string).split("-").map(Number);
    const thisYear = new Date(now.getFullYear(), bMm - 1, bDd);
    const daysUntil = Math.round((thisYear.getTime() - now.getTime()) / 86_400_000);
    return {
      customerId: p.customer_id as string,
      customerName: [dec.cust_first_name, dec.cust_last_name].filter(Boolean).join(" ") || "Cliente",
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
        allCustomers={customers}
      />
    </PageWrapper>
  );
}
