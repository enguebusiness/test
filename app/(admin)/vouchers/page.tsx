import { redirect } from "next/navigation";
import { cookies } from "next/headers";
import { verifySession } from "@/lib/db/auth";
import { getDb } from "@/lib/db/client";
import { shopKey, decryptRow } from "@/lib/db/crypto";
import { VouchersClient } from "./VouchersClient";
import type { Metadata } from "next";
import { PageWrapper } from "@/components/ui/PageWrapper";

export const metadata: Metadata = { title: "Bons de réduction" };

export default async function VouchersPage() {
  const jar = await cookies();
  const token = jar.get("admin_session")?.value;
  if (!token) redirect("/login");
  const session = await verifySession(token);
  if (!session) redirect("/login");
  const { shopId } = session;

  const db = getDb(shopId);
  const key = shopKey(shopId);

  // Vouchers with customer PII
  const voucherRaws = db.prepare(
    `SELECT v.*, c.first_name AS cust_first_name, c.email AS cust_email, c.id AS cust_id
     FROM vouchers v
     LEFT JOIN customers c ON c.id = v.customer_id
     WHERE v.shop_id=? ORDER BY v.issued_at DESC LIMIT 100`
  ).all(shopId) as any[];
  const vouchers = voucherRaws.map(r => {
    const dec = decryptRow(r, key, ["cust_first_name", "cust_email"]);
    return {
      ...r,
      customer: r.cust_id ? { first_name: dec.cust_first_name, email: dec.cust_email, id: r.cust_id } : null,
    };
  });

  // Wheel spins with customer PII
  const wheelSpinRaws = db.prepare(
    `SELECT ws.*, c.first_name AS cust_first_name, c.email AS cust_email, c.id AS cust_id
     FROM wheel_spins ws
     LEFT JOIN customers c ON c.id = ws.customer_id
     WHERE ws.shop_id=? AND ws.spun_at IS NOT NULL ORDER BY ws.spun_at DESC LIMIT 100`
  ).all(shopId) as any[];
  const wheelSpins = wheelSpinRaws.map(r => {
    const dec = decryptRow(r, key, ["cust_first_name", "cust_email"]);
    return {
      ...r,
      customer: r.cust_id ? { first_name: dec.cust_first_name, email: dec.cust_email, id: r.cust_id } : null,
    };
  });

  const now = new Date();
  const sevenDaysAgo = new Date(now.getTime() - 7 * 24 * 60 * 60 * 1000);
  const active = vouchers.filter((v) => !v.redeemed_at && new Date(v.expires_at) > now);
  const used = vouchers.filter((v) => v.redeemed_at);
  const expired = vouchers.filter((v) => !v.redeemed_at && new Date(v.expires_at) <= now);
  const wheelsActive = wheelSpins.filter((s) => !s.redeemed_at && new Date(s.spun_at!) > sevenDaysAgo);
  const wheelsUsed = wheelSpins.filter((s) => s.redeemed_at);
  const wheelsExpired = wheelSpins.filter((s) => !s.redeemed_at && new Date(s.spun_at!) <= sevenDaysAgo);

  return (
    <PageWrapper className="space-y-8">
      <div>
        <h1 className="text-2xl font-bold" style={{ color: "#1C1C1E" }}>Remises</h1>
        <p className="mt-0.5 text-sm" style={{ color: "#8E8E93" }}>
          {active.length} bon{active.length !== 1 ? "s" : ""} actif{active.length !== 1 ? "s" : ""} · {wheelsActive.length} lot{wheelsActive.length !== 1 ? "s" : ""} roue actif{wheelsActive.length !== 1 ? "s" : ""}
        </p>
      </div>
      <VouchersClient
        active={active} used={used} expired={expired}
        wheelsActive={wheelsActive} wheelsUsed={wheelsUsed} wheelsExpired={wheelsExpired}
      />
    </PageWrapper>
  );
}
