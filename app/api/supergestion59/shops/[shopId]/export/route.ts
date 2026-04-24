import { NextRequest, NextResponse } from "next/server";
import { getDb } from "@/lib/db/client";
import { shopKey, decrypt } from "@/lib/db/crypto";
import { requireSuperRole } from "@/lib/supergestion59-guard";

export async function GET(_req: NextRequest, { params }: { params: Promise<{ shopId: string }> }) {
  const { response } = await requireSuperRole();
  if (response) return response;

  const { shopId } = await params;

  let customers: {
    first_name: string | null;
    last_name: string | null;
    email: string | null;
    phone: string | null;
    visit_count: number;
    opted_in: number;
    unsubscribed_at: string | null;
    created_at: string;
  }[];

  try {
    const db = getDb(shopId);
    customers = db.prepare(
      "SELECT first_name, last_name, email, phone, visit_count, opted_in, unsubscribed_at, created_at FROM customers ORDER BY created_at DESC"
    ).all() as typeof customers;
  } catch {
    return NextResponse.json({ error: "Boutique introuvable ou base inaccessible" }, { status: 404 });
  }

  const key = shopKey(shopId);

  const header = "Prénom,Nom,Email,Téléphone,Visites,Opt-in confirmé,Désinscrit le,Date d'inscription\n";
  const rows = customers.map((c) => {
    const unsubDate = c.unsubscribed_at
      ? new Date(c.unsubscribed_at).toLocaleDateString("fr-FR")
      : "";
    return [
      decrypt(c.first_name, key) ?? "",
      decrypt(c.last_name, key) ?? "",
      decrypt(c.email, key) ?? "",
      decrypt(c.phone, key) ?? "",
      c.visit_count ?? 0,
      c.opted_in ? "Oui" : "Non",
      unsubDate,
      new Date(c.created_at).toLocaleDateString("fr-FR"),
    ]
      .map((v) => `"${String(v).replace(/"/g, '""')}"`)
      .join(",");
  });

  const csv = header + rows.join("\n");
  const filename = `clients-${shopId.slice(0, 8)}-${new Date().toISOString().slice(0, 10)}.csv`;

  return new NextResponse(csv, {
    headers: {
      "Content-Type": "text/csv; charset=utf-8",
      "Content-Disposition": `attachment; filename="${filename}"`,
    },
  });
}
