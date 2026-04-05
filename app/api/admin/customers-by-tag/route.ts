import { NextRequest, NextResponse } from "next/server";
import { requireAdmin } from "@/lib/auth-guards";
import { getDb } from "@/lib/db/client";
import { shopKey, decryptRow } from "@/lib/db/crypto";

const PII = ["email", "first_name", "last_name", "phone"] as const;

/**
 * GET /api/admin/customers-by-tag?tag=Maille&days=30
 * Retourne les clients ayant acheté dans cette catégorie.
 */
export async function GET(request: NextRequest) {
  const { error: authError, ctx } = await requireAdmin();
  if (authError) return authError;
  const { shopId } = ctx!;

  const tag = request.nextUrl.searchParams.get("tag");
  if (!tag) return NextResponse.json({ error: "tag requis" }, { status: 400 });

  const days = parseInt(request.nextUrl.searchParams.get("days") ?? "30", 10);
  const since = new Date(Date.now() - days * 86_400_000).toISOString();

  const db = getDb(shopId);
  const key = shopKey(shopId);

  // Visites avec tags non-null depuis N jours
  const visitRows = db.prepare(`
    SELECT v.customer_id, v.created_at, v.tags,
           c.id as c_id, c.first_name, c.last_name, c.email, c.visit_count
    FROM visits v
    JOIN customers c ON c.id = v.customer_id AND c.shop_id = v.shop_id
    WHERE v.shop_id = ? AND v.created_at >= ? AND v.tags IS NOT NULL
  `).all(shopId, since) as any[];

  // Filtre côté JS : tag parent correspond
  const matchingVisits = visitRows.filter((v) => {
    const tags: string[] = v.tags ? JSON.parse(v.tags) : [];
    return tags.some((t: string) => t.split(/\s*>\s*/)[0].trim() === tag);
  });

  // Dédoublonnage par client (garde la visite la plus récente)
  const byCustomer = new Map<string, {
    id: string;
    first_name: string | null;
    last_name: string | null;
    email: string;
    visit_count: number;
    last_seen: string;
  }>();

  for (const v of matchingVisits) {
    const cid = v.c_id as string;
    if (!byCustomer.has(cid) || v.created_at > (byCustomer.get(cid)!.last_seen)) {
      // Decrypt PII inline for the customer fields
      const customerRow = { id: v.c_id, first_name: v.first_name, last_name: v.last_name, email: v.email, visit_count: v.visit_count };
      const decrypted = decryptRow(customerRow as any, key, PII);
      byCustomer.set(cid, {
        id:          cid,
        first_name:  decrypted.first_name ?? null,
        last_name:   decrypted.last_name  ?? null,
        email:       decrypted.email      ?? "",
        visit_count: v.visit_count ?? 0,
        last_seen:   v.created_at,
      });
    }
  }

  const customers = [...byCustomer.values()]
    .sort((a, b) => b.visit_count - a.visit_count)
    .slice(0, 50);

  return NextResponse.json({ customers, total: customers.length, tag });
}
