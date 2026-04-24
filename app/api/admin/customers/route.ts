import { NextRequest, NextResponse } from "next/server";
import { requireAdmin } from "@/lib/auth-guards";
import { getDb } from "@/lib/db/client";
import { shopKey, decryptRow } from "@/lib/db/crypto";

const PII = ["email", "first_name", "last_name", "phone"] as const;

/**
 * GET /api/admin/customers?q=marie&limit=10   — recherche par nom / email
 * GET /api/admin/customers?id=uuid             — récupère un client par son ID
 */
export async function GET(request: NextRequest) {
  const { error: authError, ctx } = await requireAdmin();
  if (authError) return authError;
  const { shopId } = ctx!;

  const db = getDb(shopId);
  const key = shopKey(shopId);
  const { searchParams } = request.nextUrl;
  const id    = searchParams.get("id")?.trim() ?? "";
  const q     = searchParams.get("q")?.trim()  ?? "";
  const limit = Math.min(20, parseInt(searchParams.get("limit") ?? "10", 10));

  // Récupération par ID unique
  if (id) {
    const row = db.prepare(
      "SELECT id, first_name, last_name, email, points_balance, visit_count, birth_month_day, email_bounce_at, email_bounce_reason FROM customers WHERE shop_id = ? AND id = ? LIMIT 1"
    ).get(shopId, id) as any;
    if (!row) return NextResponse.json({ customers: [] });
    const customer = decryptRow(row, key, PII);
    return NextResponse.json({ customers: [customer] });
  }

  // Recherche textuelle (minimum 2 caractères)
  if (q.length < 2) {
    return NextResponse.json({ customers: [] });
  }

  // PII chiffrée : on charge tout et on filtre en mémoire
  const allRows = db.prepare(
    "SELECT id, first_name, last_name, email, points_balance, visit_count, birth_month_day, email_bounce_at, email_bounce_reason FROM customers WHERE shop_id = ?"
  ).all(shopId) as any[];

  const customers = allRows.map(r => decryptRow(r, key, PII));

  const ql = q.toLowerCase();
  const filtered = customers
    .filter(c =>
      c.first_name?.toLowerCase().includes(ql) ||
      c.last_name?.toLowerCase().includes(ql) ||
      c.email?.toLowerCase().includes(ql)
    )
    .slice(0, limit);

  return NextResponse.json({ customers: filtered });
}
