import { NextRequest, NextResponse } from "next/server";
import { getDb } from "@/lib/db/client";
import { shopKey, decrypt } from "@/lib/db/crypto";
import { verifyOptinToken } from "@/lib/utils";

/**
 * POST /api/customers/birthday
 * Enregistre le jour et mois d'anniversaire d'une cliente via la page welcome.
 * Authentification par token opt-in (même token que la confirmation d'inscription).
 * On ne collecte que "MM-DD" — aucune année stockée.
 *
 * Body : { token: string, birthMonthDay: string } — format "MM-DD" ex: "03-15"
 */
export async function POST(request: NextRequest) {
  const body = await request.json() as { token?: string; birthMonthDay?: string };
  const { token, birthMonthDay } = body;

  if (!token || !birthMonthDay) {
    return NextResponse.json({ error: "Paramètres manquants" }, { status: 400 });
  }

  // Valider le format MM-DD
  if (!/^\d{2}-\d{2}$/.test(birthMonthDay)) {
    return NextResponse.json({ error: "Format invalide (MM-DD attendu)" }, { status: 400 });
  }
  const [mm, dd] = birthMonthDay.split("-").map(Number);
  if (mm < 1 || mm > 12 || dd < 1 || dd > 31) {
    return NextResponse.json({ error: "Date invalide" }, { status: 400 });
  }

  const payload = await verifyOptinToken(token, process.env.OPTIN_SECRET ?? "");
  if (!payload) {
    return NextResponse.json({ error: "Lien expiré" }, { status: 401 });
  }

  const { shopId, email } = payload;
  const db = getDb(shopId);
  const key = shopKey(shopId);

  // Find customer by decrypted email
  const customers = db.prepare(
    "SELECT id, email FROM customers WHERE shop_id = ?"
  ).all(shopId) as { id: string; email: string }[];

  const customer = customers.find((c) => {
    try { return decrypt(c.email, key) === email; } catch { return false; }
  });

  if (!customer) {
    return NextResponse.json({ error: "Client introuvable" }, { status: 404 });
  }

  db.prepare(
    "UPDATE customers SET birth_month_day = ? WHERE id = ? AND shop_id = ?"
  ).run(birthMonthDay, customer.id, shopId);

  return NextResponse.json({ success: true });
}
