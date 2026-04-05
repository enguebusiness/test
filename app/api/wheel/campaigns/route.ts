import { NextRequest, NextResponse } from "next/server";
import { requireAdmin } from "@/lib/auth-guards";
import { getDb } from "@/lib/db/client";
import { randomBytes, createHash } from "crypto";

function opaqueId() {
  return createHash("md5").update(randomBytes(16)).digest("hex");
}

/** GET /api/wheel/campaigns — liste les campagnes de la boutique */
export async function GET() {
  const { error: authError, ctx } = await requireAdmin();
  if (authError) return authError;
  const { shopId } = ctx!;

  const db = getDb(shopId);

  const campaigns = db
    .prepare(
      "SELECT id, title, prizes, status, sent_count, created_at FROM wheel_campaigns WHERE shop_id = ? ORDER BY created_at DESC"
    )
    .all(shopId) as any[];

  const parsed = campaigns.map((c) => ({
    ...c,
    prizes: JSON.parse(c.prizes || "null"),
  }));

  // Count wins per campaign
  const ids = parsed.map((c) => c.id);
  const winsByCampaign: Record<string, number> = {};
  if (ids.length > 0) {
    const placeholders = ids.map(() => "?").join(",");
    const spins = db
      .prepare(
        `SELECT campaign_id FROM wheel_spins WHERE campaign_id IN (${placeholders}) AND spun_at IS NOT NULL`
      )
      .all(...ids) as any[];
    for (const s of spins) {
      winsByCampaign[s.campaign_id] = (winsByCampaign[s.campaign_id] ?? 0) + 1;
    }
  }

  return NextResponse.json(
    parsed.map((c) => ({ ...c, winsCount: winsByCampaign[c.id] ?? 0 }))
  );
}

/** POST /api/wheel/campaigns — crée un brouillon */
export async function POST(request: NextRequest) {
  const { error: authError, ctx } = await requireAdmin();
  if (authError) return authError;
  const { shopId } = ctx!;

  const body = await request.json();
  const { title = "Roue de la Fortune", prizes = [] } = body as { title?: string; prizes?: unknown[] };

  const db  = getDb(shopId);
  const id  = opaqueId();
  const now = new Date().toISOString();

  db.prepare(
    "INSERT INTO wheel_campaigns (id, shop_id, title, prizes, status, sent_count, created_at) VALUES (?, ?, ?, ?, 'draft', 0, ?)"
  ).run(id, shopId, title, JSON.stringify(prizes), now);

  const row = db
    .prepare("SELECT id, title, prizes, status, sent_count, created_at FROM wheel_campaigns WHERE id = ?")
    .get(id) as any;

  return NextResponse.json({ ...row, prizes: JSON.parse(row.prizes || "null") }, { status: 201 });
}
