import { redirect } from "next/navigation";
import { cookies } from "next/headers";
import { verifySession } from "@/lib/db/auth";
import { getDb } from "@/lib/db/client";
import { shopKey, decryptRow } from "@/lib/db/crypto";
import { CustomPromoManager } from "./CustomPromoManager";
import type { Metadata } from "next";
import { PageWrapper } from "@/components/ui/PageWrapper";

export const metadata: Metadata = { title: "Récompenses personnalisées" };

const T = { text: "#1C1C1E", textTer: "#8E8E93" };

export default async function CustomPromosPage() {
  const jar = await cookies();
  const token = jar.get("admin_session")?.value;
  if (!token) redirect("/login");
  const session = await verifySession(token);
  if (!session) redirect("/login");
  const { shopId } = session;
  const db = getDb(shopId);
  const key = shopKey(shopId);

  const promoRows = db.prepare(
    `SELECT cpr.*, c.id as c_id, c.first_name as c_first_name, c.last_name as c_last_name, c.email as c_email, c.visit_count as c_visit_count
     FROM custom_promo_requests cpr
     LEFT JOIN customers c ON c.id = cpr.customer_id AND c.shop_id = cpr.shop_id
     WHERE cpr.shop_id = ? AND cpr.status = 'pending'
     ORDER BY cpr.created_at ASC`
  ).all(shopId) as any[];

  const pending = promoRows.map((row) => {
    const decryptedCustomer = row.c_id
      ? decryptRow(
          { id: row.c_id, first_name: row.c_first_name, last_name: row.c_last_name, email: row.c_email, visit_count: row.c_visit_count },
          key,
          ["first_name", "last_name", "email"]
        )
      : null;
    const { c_id, c_first_name, c_last_name, c_email, c_visit_count, ...promo } = row;
    return { ...promo, customer: decryptedCustomer };
  });

  return (
    <PageWrapper className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold" style={{ color: T.text }}>Récompenses personnalisées</h1>
        <p className="mt-0.5 text-sm" style={{ color: T.textTer }}>
          Offrez un cadeau spécial à un(e) client(e), en dehors du programme de fidélité habituel.
        </p>
      </div>
      <CustomPromoManager shopId={shopId} initialPending={pending} />
    </PageWrapper>
  );
}
