import { NextRequest, NextResponse } from "next/server";
import { requireAuth, requireAdmin } from "@/lib/auth-guards";
import { getDb } from "@/lib/db/client";

/**
 * GET /api/admin/pos/mapping-rules — liste les règles de mapping produit → catégorie
 * PUT /api/admin/pos/mapping-rules — remplace toutes les règles (upsert batch) — admin uniquement
 *
 * Les règles sont stockées dans shops.pos_mapping_rules (JSON).
 */
export async function GET() {
  const { error: authError, ctx } = await requireAuth();
  if (authError) return authError;
  const { shopId } = ctx!;

  const db = getDb(shopId);
  const shop = db.prepare("SELECT pos_mapping_rules FROM shops WHERE id = ? LIMIT 1").get(shopId) as { pos_mapping_rules: string | null } | undefined;

  const rules: Array<{ category: string; keywords: string[] }> = [];
  if (shop?.pos_mapping_rules) {
    try {
      const parsed = JSON.parse(shop.pos_mapping_rules);
      if (Array.isArray(parsed)) rules.push(...parsed);
    } catch { /* ignore */ }
  }

  return NextResponse.json(rules);
}

export async function PUT(request: NextRequest) {
  const { error: authError, ctx } = await requireAdmin();
  if (authError) return authError;
  const { shopId } = ctx!;

  const { rules } = await request.json() as { rules: Array<{ category: string; keywords: string[] }> };
  if (!Array.isArray(rules)) return NextResponse.json({ error: "rules requis" }, { status: 400 });

  const cleaned = rules
    .filter(r => r.category && r.keywords.length > 0)
    .map(r => ({
      category: r.category,
      keywords: r.keywords.map(k => k.toLowerCase().trim()).filter(Boolean),
    }));

  const db = getDb(shopId);
  db.prepare("UPDATE shops SET pos_mapping_rules = ? WHERE id = ?").run(JSON.stringify(cleaned), shopId);

  return NextResponse.json({ success: true, count: cleaned.length });
}
