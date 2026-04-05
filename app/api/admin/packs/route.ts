import { NextRequest, NextResponse } from "next/server";
import { requireAdmin } from "@/lib/auth-guards";
import { getDb } from "@/lib/db/client";
import { shopKey, decryptRow } from "@/lib/db/crypto";
import { randomBytes, createHash } from "crypto";

function opaqueId() {
  return createHash("md5").update(randomBytes(16)).digest("hex");
}

/** GET /api/admin/packs?customerId=xxx&activeOnly=true */
export async function GET(request: NextRequest) {
  const { error: authError, ctx } = await requireAdmin();
  if (authError) return authError;
  const { shopId } = ctx!;

  const customerId = request.nextUrl.searchParams.get("customerId");
  const activeOnly = request.nextUrl.searchParams.get("activeOnly") === "true";

  const db = getDb(shopId);
  const key = shopKey(shopId);

  let sql = `
    SELECT p.id, p.sessions_total, p.sessions_used, p.price_cents, p.paid_at, p.notes, p.created_at,
           c.id as c_id, c.first_name as c_first_name, c.last_name as c_last_name, c.email as c_email
    FROM customer_packs p
    LEFT JOIN customers c ON c.id = p.customer_id
    WHERE p.shop_id = ?
  `;
  const args: unknown[] = [shopId];

  if (customerId) {
    sql += " AND p.customer_id = ?";
    args.push(customerId);
  }
  sql += " ORDER BY p.created_at DESC";

  const rows = db.prepare(sql).all(...args) as any[];

  let packs = rows.map((r) => {
    const customer = decryptRow(
      { id: r.c_id, first_name: r.c_first_name, last_name: r.c_last_name, email: r.c_email },
      key,
      ["first_name", "last_name", "email"]
    );
    return {
      id: r.id,
      sessions_total: r.sessions_total,
      sessions_used: r.sessions_used,
      price_cents: r.price_cents,
      paid_at: r.paid_at,
      notes: r.notes,
      created_at: r.created_at,
      customer,
    };
  });

  if (activeOnly) {
    packs = packs.filter((p) => p.sessions_used < p.sessions_total);
  }

  return NextResponse.json(packs);
}

/** POST /api/admin/packs — créer un nouveau pack pour un client */
export async function POST(request: NextRequest) {
  const { error: authError, ctx } = await requireAdmin();
  if (authError) return authError;
  const { shopId } = ctx!;

  const body = await request.json();
  const { customerId, sessionsTotal, priceCents = 0, paidAt, notes } = body;

  if (!customerId) return NextResponse.json({ error: "customerId requis" }, { status: 400 });
  if (!sessionsTotal || sessionsTotal < 1) {
    return NextResponse.json({ error: "sessionsTotal invalide" }, { status: 400 });
  }

  const db = getDb(shopId);
  const key = shopKey(shopId);

  const customer = db
    .prepare("SELECT id FROM customers WHERE id = ? AND shop_id = ?")
    .get(customerId, shopId) as any;

  if (!customer) return NextResponse.json({ error: "Client introuvable" }, { status: 404 });

  const id = opaqueId();
  const now = new Date().toISOString();

  db.prepare(
    `INSERT INTO customer_packs (id, shop_id, customer_id, sessions_total, sessions_used, price_cents, paid_at, notes, created_at, updated_at)
     VALUES (?, ?, ?, ?, 0, ?, ?, ?, ?, ?)`
  ).run(id, shopId, customerId, sessionsTotal, priceCents, paidAt || null, notes?.trim() || null, now, now);

  const row = db.prepare(`
    SELECT p.id, p.sessions_total, p.sessions_used, p.price_cents, p.paid_at, p.notes, p.created_at,
           c.id as c_id, c.first_name as c_first_name, c.last_name as c_last_name, c.email as c_email
    FROM customer_packs p
    LEFT JOIN customers c ON c.id = p.customer_id
    WHERE p.id = ?
  `).get(id) as any;

  const customerData = decryptRow(
    { id: row.c_id, first_name: row.c_first_name, last_name: row.c_last_name, email: row.c_email },
    key,
    ["first_name", "last_name", "email"]
  );

  return NextResponse.json(
    {
      id: row.id,
      sessions_total: row.sessions_total,
      sessions_used: row.sessions_used,
      price_cents: row.price_cents,
      paid_at: row.paid_at,
      notes: row.notes,
      created_at: row.created_at,
      customer: customerData,
    },
    { status: 201 }
  );
}
