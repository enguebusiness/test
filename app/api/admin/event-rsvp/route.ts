import { NextRequest, NextResponse } from "next/server";
import { requireAdmin } from "@/lib/auth-guards";
import { getDb } from "@/lib/db/client";
import { shopKey, decryptRow } from "@/lib/db/crypto";

export async function GET(request: NextRequest) {
  const { error: authError, ctx } = await requireAdmin();
  if (authError) return authError;
  const { shopId } = ctx!;

  const campaignId = request.nextUrl.searchParams.get("campaignId");
  if (!campaignId) return NextResponse.json({ error: "campaignId requis" }, { status: 400 });

  const db = getDb(shopId);
  const key = shopKey(shopId);

  const rows = db.prepare(`
    SELECT
      cs.customer_id,
      c.first_name,
      c.last_name,
      er.response
    FROM campaign_sends cs
    LEFT JOIN event_rsvp er ON er.campaign_id = cs.campaign_id
      AND er.customer_id = cs.customer_id
      AND er.shop_id = cs.shop_id
    LEFT JOIN customers c ON c.id = cs.customer_id AND c.shop_id = cs.shop_id
    WHERE cs.campaign_id = ? AND cs.shop_id = ?
    ORDER BY er.response DESC NULLS LAST, c.last_name, c.first_name
  `).all(campaignId, shopId) as Array<{ customer_id: string; first_name: string | null; last_name: string | null; response: string | null }>;

  const result = rows.map(r => {
    const dec = decryptRow(
      { first_name: r.first_name, last_name: r.last_name },
      key,
      ["first_name", "last_name"] as any
    );
    return {
      customer_id: r.customer_id,
      first_name: dec.first_name ?? "",
      last_name: dec.last_name ?? "",
      response: r.response ?? null,
    };
  });

  return NextResponse.json(result);
}
