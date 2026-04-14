import { NextRequest, NextResponse } from "next/server";
import { randomBytes } from "crypto";
import { guardSuperRoute } from "@/lib/supergestion59-guard";
import { getDb } from "@/lib/db/client";
import { dispatchCampaign } from "@/lib/campaigns/dispatch";

function opaqueId() {
  return randomBytes(8).toString("hex");
}

/**
 * POST /api/supergestion59/dispatch
 *
 * Crée une campagne dans la DB d'une boutique et l'envoie immédiatement.
 * Permet au superadmin de piloter les campagnes sans se connecter sur chaque compte boutique.
 */
export async function POST(request: NextRequest) {
  const { error } = await guardSuperRoute(request);
  if (error) return error;

  const body = await request.json();
  const {
    shopId,
    segment,         // valeur RFM ou null (= tous les clients)
    subject,
    maily_json,
    campaign_name,
    cap_decision = "queue",
    expires_at,
  } = body;

  if (!shopId || !subject?.trim()) {
    return NextResponse.json({ error: "shopId et subject requis" }, { status: 400 });
  }

  if (!maily_json) {
    return NextResponse.json({ error: "maily_json requis" }, { status: 400 });
  }

  const db = getDb(shopId);
  const now = new Date().toISOString();
  const id = opaqueId();

  const segmentType = segment ? "builtin" : "all";
  const segmentRules = segment
    ? JSON.stringify({ conditions: [{ type: "rfm", value: segment }] })
    : null;

  const offer = JSON.stringify({
    mode: "email",
    email: {
      subject: subject.trim(),
      maily_json,
    },
  });

  db.prepare(
    `INSERT INTO campaigns
       (id, shop_id, name, type, objective, status, offer, segment_type, segment_rules, channels, created_at, updated_at)
     VALUES (?, ?, ?, 'ponctuelle', 'reengage', 'draft', ?, ?, ?, '["email"]', ?, ?)`
  ).run(
    id,
    shopId,
    (campaign_name?.trim() || subject.trim()).slice(0, 120),
    offer,
    segmentType,
    segmentRules,
    now,
    now
  );

  try {
    const result = await dispatchCampaign(id, shopId, {
      capDecision: cap_decision,
      expiresAt: expires_at ?? null,
    });

    return NextResponse.json({ campaignId: id, ...result });
  } catch (e: any) {
    console.error("[sg/dispatch] error for shop", shopId, e);
    // Marquer la campagne comme échouée
    db.prepare("UPDATE campaigns SET status = 'failed', updated_at = ? WHERE id = ?").run(
      new Date().toISOString(),
      id
    );
    return NextResponse.json({ error: e?.message ?? "Erreur lors de l'envoi" }, { status: 500 });
  }
}
