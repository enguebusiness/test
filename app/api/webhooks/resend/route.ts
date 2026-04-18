import { NextRequest, NextResponse } from "next/server";
import { timingSafeEqual as cryptoSafeEqual } from "crypto";
import { getDb, allShopIds } from "@/lib/db/client";

function timingSafeEqual(a: string, b: string): boolean {
  try {
    const ba = Buffer.from(a);
    const bb = Buffer.from(b);
    if (ba.length !== bb.length) return false;
    return cryptoSafeEqual(ba, bb);
  } catch { return false; }
}

/**
 * POST /api/webhooks/resend
 *
 * Reçoit les événements Resend (email.opened, email.clicked).
 * Authentification via header x-resend-signature (ou fallback query param
 * pour la rétrocompatibilité — à supprimer une fois le dashboard Resend mis à jour).
 *
 * Met à jour les stats de campagne en temps réel.
 */
export async function POST(req: NextRequest) {
  const webhookSecret = process.env.RESEND_WEBHOOK_SECRET;
  if (!webhookSecret) {
    console.error("[webhook/resend] RESEND_WEBHOOK_SECRET non configuré — webhook rejeté");
    return NextResponse.json({ error: "Webhook non configuré" }, { status: 503 });
  }
  // Préférer le header HTTP (secret non exposé dans les logs d'accès)
  const incoming = req.headers.get("x-resend-signature")
    ?? req.nextUrl.searchParams.get("secret")
    ?? "";
  if (!timingSafeEqual(incoming, webhookSecret)) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  let body: { type: string; data: { email_id: string } };
  try {
    body = await req.json();
  } catch {
    return NextResponse.json({ error: "Invalid JSON" }, { status: 400 });
  }

  const { type, data } = body;
  if (!data?.email_id) return NextResponse.json({ ok: true });

  if (type !== "email.opened" && type !== "email.clicked") {
    return NextResponse.json({ ok: true });
  }

  // Chercher le campaign_send dans toutes les DBs shops
  let shopId: string | null = null;
  let sendRow: any = null;

  for (const sid of allShopIds()) {
    const db = getDb(sid);
    const row = db.prepare(
      "SELECT campaign_id, shop_id FROM campaign_sends WHERE resend_id = ? LIMIT 1"
    ).get(data.email_id) as any;
    if (row) { shopId = sid; sendRow = row; break; }
  }

  if (!sendRow || !shopId) return NextResponse.json({ ok: true });

  const db = getDb(shopId);

  // Récupérer les stats actuelles depuis la colonne stats (JSON)
  const campaign = db.prepare(
    "SELECT stats FROM campaigns WHERE id = ? AND shop_id = ? LIMIT 1"
  ).get(sendRow.campaign_id, shopId) as any;

  if (!campaign) return NextResponse.json({ ok: true });

  let stats: Record<string, number> = {};
  try { stats = JSON.parse(campaign.stats || "{}"); } catch { /* empty */ }

  const field = type === "email.opened" ? "opened" : "clicked";
  const updatedStats = { ...stats, [field]: (stats[field] ?? 0) + 1 };

  db.prepare(
    "UPDATE campaigns SET stats = ? WHERE id = ? AND shop_id = ?"
  ).run(
    JSON.stringify(updatedStats),
    sendRow.campaign_id,
    shopId,
  );

  return NextResponse.json({ ok: true });
}
