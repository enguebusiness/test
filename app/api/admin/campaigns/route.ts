import { NextRequest, NextResponse } from "next/server";
import { requireAdmin } from "@/lib/auth-guards";
import { getDb } from "@/lib/db/client";
import { randomBytes, createHash } from "crypto";
import { dispatchCampaign } from "@/lib/campaigns/dispatch";

function opaqueId() {
  return createHash("md5").update(randomBytes(16)).digest("hex");
}

function parseCampaign(row: Record<string, unknown>) {
  const parsed = {
    ...row,
    offer:         JSON.parse((row.offer as string) || "null"),
    channels:      JSON.parse((row.channels as string) || "null"),
    segment_rules: JSON.parse((row.segment_rules as string) || "null"),
    timing:        JSON.parse((row.timing as string) || "null"),
    stats:         JSON.parse((row.stats as string) || "null"),
  };
  // If stats.sent is 0 but we have a computed count from campaign_sends, prefer the count
  const computedSent = (row._sends_count as number) ?? 0;
  if (computedSent > 0 && (parsed.stats?.sent ?? 0) === 0) {
    parsed.stats = { ...(parsed.stats ?? {}), sent: computedSent };
  }
  // Merge open_count (pixel tracker) into stats.opened if higher
  const openCount = (row.open_count as number) ?? 0;
  if (openCount > (parsed.stats?.opened ?? 0)) {
    parsed.stats = { ...(parsed.stats ?? {}), opened: openCount };
  }
  // Remove internal computed column
  delete (parsed as Record<string, unknown>)._sends_count;
  return parsed;
}

/**
 * GET /api/admin/campaigns — liste les campagnes de la boutique
 * POST /api/admin/campaigns — crée une nouvelle campagne
 */
export async function GET() {
  const { error: authError, ctx } = await requireAdmin();
  if (authError) return authError;
  const { shopId } = ctx!;

  const db = getDb(shopId);
  const rows = db
    .prepare(`
      SELECT c.*, (SELECT COUNT(*) FROM campaign_sends cs WHERE cs.campaign_id = c.id AND cs.shop_id = c.shop_id) AS _sends_count
      FROM campaigns c WHERE c.shop_id = ? ORDER BY c.created_at DESC
    `)
    .all(shopId) as Record<string, unknown>[];

  return NextResponse.json(rows.map(parseCampaign));
}

export async function POST(request: NextRequest) {
  const { error: authError, ctx } = await requireAdmin();
  if (authError) return authError;
  const { shopId } = ctx!;

  const body = await request.json();
  const { name, type, objective, segment_type, segment_rules, offer, channels, timing, status, capDecision, expiresAt } = body;

  if (!name?.trim()) return NextResponse.json({ error: "Nom requis" }, { status: 400 });

  const id = opaqueId();
  const db = getDb(shopId);

  db.prepare(`
    INSERT INTO campaigns (id, shop_id, name, type, objective, status, segment_type, segment_rules, offer, channels, timing)
    VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
  `).run(
    id,
    shopId,
    name.trim(),
    type ?? "ponctuelle",
    objective ?? "fideliser",
    status ?? "draft",
    segment_type ?? "tous",
    segment_rules != null ? JSON.stringify(segment_rules) : null,
    JSON.stringify(offer ?? {}),
    JSON.stringify(channels ?? ["email"]),
    JSON.stringify({
      ...(timing ?? {}),
      // Persiste cap decision pour que le cron puisse l'utiliser lors de l'envoi planifié
      capDecision: capDecision ?? "queue",
      ...(expiresAt ? { capExpiresAt: expiresAt } : {}),
    }),
  );

  const row = db.prepare("SELECT * FROM campaigns WHERE id = ?").get(id) as Record<string, unknown>;
  const data = parseCampaign(row);

  // Si envoi immédiat, exécuter le dispatch de manière synchrone
  if (status === "active" && timing?.immediate === true) {
    try {
      await dispatchCampaign(id, shopId, {
        capDecision: capDecision ?? "queue",
        expiresAt: expiresAt ?? undefined,
      });
    } catch (e) {
      console.error("[campaigns POST] dispatch error", e);
      // La campagne est créée même si le dispatch échoue — le statut sera corrigé manuellement
    }
  }

  return NextResponse.json(data, { status: 201 });
}
