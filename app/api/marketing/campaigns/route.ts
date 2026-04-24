import { NextRequest, NextResponse } from "next/server";
import { requireAdmin } from "@/lib/auth-guards";
import { getDb } from "@/lib/db/client";
import { randomBytes, createHash } from "crypto";

function opaqueId() {
  return createHash("md5").update(randomBytes(16)).digest("hex");
}

/**
 * POST /api/marketing/campaigns
 * Crée une campagne marketing.
 * Garde le même contrat API que l'ancienne version Supabase :
 *   title, message, targetTags, targetCustomerIds, targetCity,
 *   channel, imageUrl, scheduledAt, segmentType
 */
export async function POST(request: NextRequest) {
  const { error: authError, ctx } = await requireAdmin();
  if (authError) return authError;
  const { shopId } = ctx!;

  const {
    title,
    message,
    targetTags,
    targetCustomerIds,
    targetCity,
    channel,
    imageUrl,
    scheduledAt,
    segmentType,
  } = await request.json();

  if (!title || !message) {
    return NextResponse.json({ error: "Titre et message requis" }, { status: 400 });
  }

  const isScheduled = !!scheduledAt;
  const id = opaqueId();
  const db = getDb(shopId);

  // Stocker les champs du contrat API dans les colonnes JSON du schéma SQLite
  const segmentRules = JSON.stringify({
    message,
    targetTags:         (!targetCustomerIds?.length && targetTags?.length)  ? targetTags  : null,
    targetCustomerIds:  targetCustomerIds?.length                           ? targetCustomerIds : null,
    targetCity:         (!targetCustomerIds?.length && targetCity)          ? targetCity  : null,
    imageUrl:           imageUrl ?? null,
    segmentType:        segmentType ?? null,
  });

  const timing = JSON.stringify({
    scheduledAt: isScheduled ? scheduledAt : null,
  });

  const status = isScheduled ? "scheduled" : "draft";

  db.prepare(`
    INSERT INTO campaigns (id, shop_id, name, type, objective, status, segment_type, segment_rules, offer, channels, timing)
    VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
  `).run(
    id,
    shopId,
    title,
    "ponctuelle",
    "fideliser",
    status,
    segmentType ?? "tous",
    segmentRules,
    JSON.stringify({ message, imageUrl: imageUrl ?? null }),
    JSON.stringify([channel ?? "email"]),
    timing,
  );

  return NextResponse.json({ campaignId: id });
}
