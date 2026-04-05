import { NextRequest, NextResponse } from "next/server";
import { getDb } from "@/lib/db/client";
import { shopKey, decrypt } from "@/lib/db/crypto";
import { getAdminSession } from "@/lib/session";

export async function GET(_req: NextRequest) {
  const session = await getAdminSession();
  if (!session) return NextResponse.json({ error: "Non authentifié" }, { status: 401 });

  const { shopId } = session;
  const db = getDb(shopId);
  const key = shopKey(shopId);

  const customers = db.prepare(`
    SELECT first_name, last_name, email, visit_count, opted_in, unsubscribed_at, created_at
    FROM customers
    WHERE shop_id = ?
    ORDER BY created_at DESC
  `).all(shopId) as {
    first_name: string | null;
    last_name: string | null;
    email: string;
    visit_count: number | null;
    opted_in: number;
    unsubscribed_at: string | null;
    created_at: string;
  }[];

  const header = "Prénom,Nom,Email,Visites,Opt-in confirmé,Désinscrit le,Date d'inscription\n";
  const rows = customers.map((c) => {
    const firstName = decrypt(c.first_name, key) ?? "";
    const lastName = decrypt(c.last_name, key) ?? "";
    const email = decrypt(c.email, key) ?? "";
    const unsubDate = c.unsubscribed_at
      ? new Date(c.unsubscribed_at).toLocaleDateString("fr-FR")
      : "";
    return [
      firstName,
      lastName,
      email,
      c.visit_count ?? 0,
      c.opted_in ? "Oui" : "Non",
      unsubDate,
      new Date(c.created_at).toLocaleDateString("fr-FR"),
    ]
      .map((v) => `"${String(v).replace(/"/g, '""')}"`)
      .join(",");
  });

  const csv = header + rows.join("\n");
  const filename = `clients-${new Date().toISOString().slice(0, 10)}.csv`;

  return new NextResponse(csv, {
    headers: {
      "Content-Type": "text/csv; charset=utf-8",
      "Content-Disposition": `attachment; filename="${filename}"`,
    },
  });
}
