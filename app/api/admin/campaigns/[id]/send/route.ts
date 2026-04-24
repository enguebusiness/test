import { NextRequest, NextResponse } from "next/server";
import { requireAdmin } from "@/lib/auth-guards";
import { dispatchCampaign } from "@/lib/campaigns/dispatch";

interface RouteParams {
  params: Promise<{ id: string }>;
}

export async function POST(_req: NextRequest, { params }: RouteParams) {
  const { id: campaignId } = await params;

  const { error: authError, ctx } = await requireAdmin();
  if (authError) return authError;
  const { shopId } = ctx!;

  try {
    const result = await dispatchCampaign(campaignId, shopId);
    return NextResponse.json(result);
  } catch (e) {
    console.error("[campaign/send]", e);
    return NextResponse.json({ error: String(e) }, { status: 500 });
  }
}
