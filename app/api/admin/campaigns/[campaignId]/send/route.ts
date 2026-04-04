import { NextRequest, NextResponse } from "next/server";
import { getSupabaseServerClient, getShopId } from "@/lib/supabase/server";
import { dispatchCampaign } from "@/lib/campaigns/dispatch";

interface RouteParams {
  params: Promise<{ campaignId: string }>;
}

export async function POST(_req: NextRequest, { params }: RouteParams) {
  const { campaignId } = await params;

  const supabase = await getSupabaseServerClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user || user.app_metadata?.role !== "admin") {
    return NextResponse.json({ error: "Non autorisé" }, { status: 403 });
  }

  const shopId = await getShopId();
  if (!shopId) return NextResponse.json({ error: "Boutique non configurée" }, { status: 403 });

  try {
    const result = await dispatchCampaign(campaignId, shopId);
    return NextResponse.json(result);
  } catch (e) {
    console.error("[campaign/send]", e);
    return NextResponse.json({ error: String(e) }, { status: 500 });
  }
}
