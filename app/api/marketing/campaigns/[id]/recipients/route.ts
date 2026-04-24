import { NextRequest, NextResponse } from "next/server";
import { requireAdmin } from "@/lib/auth-guards";
import { getDb } from "@/lib/db/client";
import { shopKey, decryptRow } from "@/lib/db/crypto";

const PII = ["first_name", "last_name", "email"] as const;

export async function GET(
  _req: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  const { error: authError, ctx } = await requireAdmin();
  if (authError) return authError;
  const { shopId } = ctx!;

  const { id } = await params;
  const db  = getDb(shopId);
  const key = shopKey(shopId);

  const campaign = db.prepare(
    "SELECT id, segment_rules, sent_count FROM campaigns WHERE id = ? AND shop_id = ? LIMIT 1"
  ).get(id, shopId) as any;

  if (!campaign) return NextResponse.json({ error: "Campagne introuvable" }, { status: 404 });

  // recipient_ids stockés dans segment_rules.recipientIds après envoi
  let recipientIds: string[] | null = null;
  try {
    const rules = JSON.parse(campaign.segment_rules || "{}");
    recipientIds = rules.recipientIds ?? null;
  } catch { /* ignore */ }

  if (!recipientIds || recipientIds.length === 0) {
    return NextResponse.json({ recipients: [], total: campaign.sent_count ?? 0 });
  }

  const preview = recipientIds.slice(0, 200);
  const rows = db.prepare(
    `SELECT id, first_name, last_name, visit_count, email
     FROM customers
     WHERE shop_id = ? AND id IN (${preview.map(() => "?").join(",")})
     ORDER BY last_name ASC`
  ).all(shopId, ...preview) as any[];

  const recipients = rows.map((r) => decryptRow(r, key, PII));

  return NextResponse.json({
    recipients,
    total: recipientIds.length,
  });
}
