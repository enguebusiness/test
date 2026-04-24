import { NextResponse } from "next/server";
import { requireAdmin } from "@/lib/auth-guards";
import { getDb } from "@/lib/db/client";
import { shopKey, encrypt, decrypt } from "@/lib/db/crypto";
import { randomBytes, createHash } from "crypto";

function opaqueId() {
  return createHash("md5").update(randomBytes(16)).digest("hex");
}

/**
 * POST /api/admin/pos/hiboutik/import
 * Importe les clients existants depuis Hiboutik.
 * - Récupère toutes les pages de /api/customers
 * - Pour chaque client avec email : crée ou met à jour dans la DB locale
 * - Les clients importés sont marqués opted_in = 0 (pas de consentement explicite)
 *   sauf si Hiboutik indique un consentement marketing (opt_in = 1)
 * Retourne : { imported, updated, skipped }
 */
export async function POST() {
  const { error: authError, ctx } = await requireAdmin();
  if (authError) return authError;
  const { shopId } = ctx!;

  const db  = getDb(shopId);
  const key = shopKey(shopId);

  const conn = db.prepare(
    "SELECT merchant_id, access_token FROM pos_connections WHERE shop_id = ? AND provider = 'hiboutik' AND active = 1 LIMIT 1"
  ).get(shopId) as { merchant_id: string; access_token: string | null } | undefined;

  if (!conn?.access_token) {
    return NextResponse.json({ error: "Hiboutik non connecté" }, { status: 400 });
  }

  const credentials = decrypt(conn.access_token, key);
  if (!credentials) {
    return NextResponse.json({ error: "Identifiants Hiboutik invalides" }, { status: 400 });
  }

  const base       = `https://${conn.merchant_id}.hiboutik.com/api`;
  const authHeader = `Basic ${credentials}`;

  let page      = 1;
  let imported  = 0;
  let updated   = 0;
  let skipped   = 0;
  let hasMore   = true;

  while (hasMore) {
    const res = await fetch(`${base}/customers?page=${page}&limit=100`, {
      headers: { Authorization: authHeader, Accept: "application/json" },
    });

    if (!res.ok) {
      console.error(`[hiboutik-import] API ${res.status}: ${await res.text()}`);
      break;
    }

    const data = await res.json();
    const customers: any[] = Array.isArray(data) ? data : (data.customers ?? data.results ?? []);

    if (customers.length === 0) { hasMore = false; break; }

    for (const c of customers) {
      const rawEmail = (c.customers_email ?? c.email ?? "").trim().toLowerCase();
      if (!rawEmail || !rawEmail.includes("@")) { skipped++; continue; }

      const firstName  = (c.customers_first_name ?? c.first_name ?? "").trim();
      const lastName   = (c.customers_last_name  ?? c.last_name  ?? "").trim();
      const phone      = (c.customers_phone ?? c.phone ?? "").trim();
      const birthDate  = c.customers_birthday ?? c.birth_date ?? null; // YYYY-MM-DD ou MM-DD

      // Calculer birth_month_day (MM-DD)
      let birthMonthDay: string | null = null;
      if (birthDate) {
        const parts = String(birthDate).split("-");
        if (parts.length >= 3) birthMonthDay = `${parts[1]}-${parts[2]}`;
        else if (parts.length === 2) birthMonthDay = `${parts[0]}-${parts[1]}`;
      }

      const encEmail     = encrypt(rawEmail, key);
      const encFirstName = firstName ? encrypt(firstName, key) : null;
      const encLastName  = lastName  ? encrypt(lastName, key)  : null;
      const encPhone     = phone     ? encrypt(phone, key)     : null;

      // Consentement marketing : respecter ce que Hiboutik indique
      const optedIn = Number(c.customers_newsletter ?? c.opt_in ?? c.newsletter ?? 0) === 1 ? 1 : 0;

      const existing = db.prepare(
        "SELECT id, first_name, last_name FROM customers WHERE shop_id = ? AND email = ? LIMIT 1"
      ).get(shopId, encEmail) as { id: string } | undefined;

      if (existing) {
        // Enrichir seulement les champs vides
        db.prepare(`
          UPDATE customers SET
            first_name     = COALESCE(NULLIF(first_name, ''), ?),
            last_name      = COALESCE(NULLIF(last_name, ''), ?),
            phone          = COALESCE(NULLIF(phone, ''), ?),
            birth_month_day = COALESCE(NULLIF(birth_month_day, ''), ?)
          WHERE id = ? AND shop_id = ?
        `).run(encFirstName, encLastName, encPhone, birthMonthDay, existing.id, shopId);
        updated++;
      } else {
        db.prepare(`
          INSERT INTO customers
            (id, shop_id, email, first_name, last_name, phone, opted_in, marketing_accepted, birth_month_day, created_at)
          VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, strftime('%Y-%m-%dT%H:%M:%SZ','now'))
        `).run(
          opaqueId(),
          shopId,
          encEmail,
          encFirstName,
          encLastName,
          encPhone,
          optedIn,
          optedIn,
          birthMonthDay,
        );
        imported++;
      }
    }

    // Hiboutik pagination : s'arrêter si on a reçu moins de 100 résultats
    if (customers.length < 100) hasMore = false;
    else page++;
  }

  return NextResponse.json({ imported, updated, skipped });
}
