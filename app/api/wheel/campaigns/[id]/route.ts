import { NextRequest, NextResponse } from "next/server";
import { requireAdmin } from "@/lib/auth-guards";
import { getDb } from "@/lib/db/client";
import { shopKey, decryptRow } from "@/lib/db/crypto";

const PAGE_SIZE = 50;

/** GET /api/wheel/campaigns/[id] — détail d'une campagne avec stats et spins paginés
 *  ?offset=0  (défaut 0)
 */
export async function GET(request: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  try {
    const { error: authError, ctx } = await requireAdmin();
    if (authError) return authError;
    const { shopId } = ctx!;

    const { id } = await params;
    const offset = Math.max(0, parseInt(request.nextUrl.searchParams.get("offset") ?? "0", 10));

    const db  = getDb(shopId);
    const key = shopKey(shopId);

    const campaignRow = db
      .prepare(
        "SELECT id, title, prizes, status, sent_count, created_at FROM wheel_campaigns WHERE id = ? AND shop_id = ? LIMIT 1"
      )
      .get(id, shopId) as any;

    if (!campaignRow) {
      return NextResponse.json({ error: "Campagne introuvable" }, { status: 404 });
    }

    const campaign = { ...campaignRow, prizes: JSON.parse(campaignRow.prizes || "null") };

    // Compteurs
    const played = (
      db
        .prepare("SELECT COUNT(*) as cnt FROM wheel_spins WHERE campaign_id = ? AND shop_id = ? AND spun_at IS NOT NULL")
        .get(id, shopId) as any
    ).cnt as number;

    const redeemed = (
      db
        .prepare("SELECT COUNT(*) as cnt FROM wheel_spins WHERE campaign_id = ? AND shop_id = ? AND redeemed_at IS NOT NULL")
        .get(id, shopId) as any
    ).cnt as number;

    // Répartition par lot (max 1000)
    const breakdownRows = db
      .prepare(
        "SELECT prize_label, redeemed_at FROM wheel_spins WHERE campaign_id = ? AND shop_id = ? AND spun_at IS NOT NULL LIMIT 1000"
      )
      .all(id, shopId) as any[];

    const prizeMap: Record<string, { count: number; redeemed: number }> = {};
    for (const s of breakdownRows) {
      const label = s.prize_label ?? "Lot inconnu";
      if (!prizeMap[label]) prizeMap[label] = { count: 0, redeemed: 0 };
      prizeMap[label].count++;
      if (s.redeemed_at) prizeMap[label].redeemed++;
    }
    const prizeBreakdown = Object.entries(prizeMap)
      .map(([label, v]) => ({ label, ...v }))
      .sort((a, b) => b.count - a.count);

    // Liste paginée
    const spinRows = db
      .prepare(
        "SELECT id, prize_label, prize_description, spun_at, redeemed_at, customer_id FROM wheel_spins WHERE campaign_id = ? AND shop_id = ? AND spun_at IS NOT NULL ORDER BY spun_at DESC LIMIT ? OFFSET ?"
      )
      .all(id, shopId, PAGE_SIZE, offset) as any[];

    // Enrichissement clients
    const customerIds = [...new Set(spinRows.map((s) => s.customer_id).filter(Boolean))] as string[];
    const customerMap: Record<string, { id: string; first_name: string | null; email: string }> = {};
    if (customerIds.length > 0) {
      const placeholders = customerIds.map(() => "?").join(",");
      const custRows = db
        .prepare(
          `SELECT id, first_name, email FROM customers WHERE id IN (${placeholders}) AND shop_id = ?`
        )
        .all(...customerIds, shopId) as any[];
      for (const c of custRows) {
        const decrypted = decryptRow(c, key, ["first_name", "email"] as any[]);
        customerMap[c.id] = decrypted as any;
      }
    }

    const spins = spinRows.map((s) => ({
      id: s.id,
      prize_label: s.prize_label,
      prize_description: s.prize_description ?? null,
      spun_at: s.spun_at,
      redeemed_at: s.redeemed_at,
      customer: s.customer_id ? (customerMap[s.customer_id] ?? null) : null,
    }));

    return NextResponse.json({
      campaign,
      spins,
      stats: { played, redeemed, prizeBreakdown },
      pagination: { offset, pageSize: PAGE_SIZE, total: played, hasMore: offset + PAGE_SIZE < played },
    });
  } catch (err) {
    console.error("[GET /api/wheel/campaigns/[id]]", err);
    return NextResponse.json({ error: "Erreur serveur" }, { status: 500 });
  }
}

/** PATCH /api/wheel/campaigns/[id] — met à jour titre et prizes d'un brouillon */
export async function PATCH(request: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const { error: authError, ctx } = await requireAdmin();
  if (authError) return authError;
  const { shopId } = ctx!;

  const { id } = await params;
  const body = await request.json();
  const { title, prizes } = body as { title?: string; prizes?: unknown[] };

  const db = getDb(shopId);

  const setClauses: string[] = [];
  const args: unknown[]      = [];
  if (title  !== undefined) { setClauses.push("title = ?");  args.push(title); }
  if (prizes !== undefined) { setClauses.push("prizes = ?"); args.push(JSON.stringify(prizes)); }

  if (setClauses.length === 0) {
    return NextResponse.json({ error: "Rien à mettre à jour" }, { status: 400 });
  }

  args.push(id, shopId);
  const result = db
    .prepare(
      `UPDATE wheel_campaigns SET ${setClauses.join(", ")} WHERE id = ? AND shop_id = ? AND status = 'draft'`
    )
    .run(...args);

  if (result.changes === 0) {
    return NextResponse.json({ error: "Campagne introuvable ou déjà envoyée" }, { status: 404 });
  }

  const row = db
    .prepare("SELECT id, title, prizes, status, sent_count, created_at FROM wheel_campaigns WHERE id = ?")
    .get(id) as any;

  return NextResponse.json({ ...row, prizes: JSON.parse(row.prizes || "null") });
}

/** DELETE /api/wheel/campaigns/[id] — supprime un brouillon */
export async function DELETE(_request: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const { error: authError, ctx } = await requireAdmin();
  if (authError) return authError;
  const { shopId } = ctx!;

  const { id } = await params;
  const db = getDb(shopId);

  db.prepare(
    "DELETE FROM wheel_campaigns WHERE id = ? AND shop_id = ? AND status = 'draft'"
  ).run(id, shopId);

  return NextResponse.json({ success: true });
}
