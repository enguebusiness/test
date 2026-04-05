import { NextRequest, NextResponse } from "next/server";
import { requireAdmin } from "@/lib/auth-guards";
import { getDb } from "@/lib/db/client";
import { shopKey, decrypt } from "@/lib/db/crypto";

type CustomerRow = {
  id: string;
  first_name: string | null;
  last_name: string | null;
  email: string | null;
  visit_count: number;
};

type CustomerOut = {
  id: string;
  first_name: string | null;
  last_name: string | null;
  email: string | null;
  visit_count: number;
};

function decryptCustomer(row: CustomerRow, key: Buffer): CustomerOut {
  return {
    id:          row.id,
    first_name:  decrypt(row.first_name, key),
    last_name:   decrypt(row.last_name, key),
    email:       decrypt(row.email, key),
    visit_count: row.visit_count,
  };
}

export async function GET(request: NextRequest) {
  const { error: authError, ctx } = await requireAdmin();
  if (authError) return authError;
  const { shopId } = ctx!;

  const { searchParams } = new URL(request.url);
  const type = searchParams.get("type") ?? "";
  const days = parseInt(searchParams.get("days") ?? "30");

  const db  = getDb(shopId);
  const key = shopKey(shopId);

  let customers: CustomerOut[] = [];

  if (type === "reengagement") {
    const threshold = new Date();
    threshold.setDate(threshold.getDate() - days);

    // IDs des clients actifs récemment
    const activeVisits = db.prepare(
      "SELECT DISTINCT customer_id FROM visits WHERE shop_id = ? AND created_at >= ? LIMIT 50000"
    ).all(shopId, threshold.toISOString()) as Array<{ customer_id: string }>;
    const activeIds = new Set(activeVisits.map(v => v.customer_id));

    const rows = db.prepare(
      "SELECT id, first_name, last_name, email, visit_count FROM customers WHERE shop_id = ? AND opted_in = 1 AND unsubscribed_at IS NULL AND email IS NOT NULL ORDER BY last_name ASC LIMIT 1000"
    ).all(shopId) as CustomerRow[];

    customers = rows
      .map(r => decryptCustomer(r, key))
      .filter(c => c.email && !activeIds.has(c.id));

  } else if (type === "birthday") {
    const rows = db.prepare(
      "SELECT id, first_name, last_name, email, visit_count FROM customers WHERE shop_id = ? AND opted_in = 1 AND unsubscribed_at IS NULL AND email IS NOT NULL AND birth_month_day IS NOT NULL ORDER BY last_name ASC LIMIT 500"
    ).all(shopId) as CustomerRow[];
    customers = rows.map(r => decryptCustomer(r, key)).filter(c => c.email);

  } else if (type === "pet_birthday") {
    const petOwnerRows = db.prepare(
      "SELECT DISTINCT customer_id FROM pets WHERE shop_id = ? AND birth_date IS NOT NULL LIMIT 5000"
    ).all(shopId) as Array<{ customer_id: string }>;
    const petOwnerIds = [...new Set(petOwnerRows.map(p => p.customer_id))];
    if (petOwnerIds.length === 0) return NextResponse.json({ customers: [], total: 0 });

    const batches: CustomerOut[][] = [];
    for (let i = 0; i < Math.min(petOwnerIds.length, 300); i += 100) {
      const batch = petOwnerIds.slice(i, i + 100);
      const placeholders = batch.map(() => "?").join(", ");
      const rows = db.prepare(
        `SELECT id, first_name, last_name, email, visit_count FROM customers WHERE shop_id = ? AND opted_in = 1 AND unsubscribed_at IS NULL AND email IS NOT NULL AND id IN (${placeholders})`
      ).all(shopId, ...batch) as CustomerRow[];
      batches.push(rows.map(r => decryptCustomer(r, key)).filter(c => c.email));
    }
    customers = batches.flat().sort((a, b) => (a.last_name ?? "").localeCompare(b.last_name ?? ""));

  } else {
    // All opted-in customers
    const rows = db.prepare(
      "SELECT id, first_name, last_name, email, visit_count FROM customers WHERE shop_id = ? AND opted_in = 1 AND unsubscribed_at IS NULL AND email IS NOT NULL ORDER BY last_name ASC LIMIT 500"
    ).all(shopId) as CustomerRow[];
    customers = rows.map(r => decryptCustomer(r, key)).filter(c => c.email);
  }

  return NextResponse.json({ customers: customers.slice(0, 200), total: customers.length });
}
