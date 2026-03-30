import { NextResponse } from "next/server";
import { getSupabaseAdminClient } from "@/lib/supabase/admin";

/**
 * GET /api/cron/scheduled-campaigns
 * Déclenché toutes les heures par le scheduler externe (Dokploy/cron).
 * Envoie les campagnes planifiées dont la date est passée.
 */
export async function GET(request: import("next/server").NextRequest) {
  if (request.headers.get("x-cron-secret") !== process.env.CRON_SECRET) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }
  const secret = process.env.CRON_SECRET;
  const admin = getSupabaseAdminClient();

  // Find all scheduled campaigns whose time has come
  const { data: campaigns } = await admin
    .from("campaigns")
    .select("id, shop_id")
    .eq("status", "scheduled")
    .lte("scheduled_at", new Date().toISOString());

  if (!campaigns || campaigns.length === 0) {
    return NextResponse.json({ processed: 0 });
  }

  const appUrl = process.env.NEXT_PUBLIC_APP_URL ?? "";
  let processed = 0;

  for (const campaign of campaigns) {
    try {
      // Use the internal send route logic directly via fetch
      const res = await fetch(`${appUrl}/api/marketing/send`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          // Pass a special header to bypass user auth check for scheduled sends
          "x-cron-secret": secret ?? "",
        },
        body: JSON.stringify({ campaignId: campaign.id, shopId: campaign.shop_id }),
      });

      if (res.ok) processed++;
    } catch (err) {
      console.error(`[cron/scheduled-campaigns] Failed for campaign ${campaign.id}:`, err);
    }
  }

  return NextResponse.json({ processed, total: campaigns.length });
}
