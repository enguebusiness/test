import { NextRequest, NextResponse } from "next/server";
import { getSupabaseServerClient, getShopId } from "@/lib/supabase/server";
import { getSupabaseAdminClient } from "@/lib/supabase/admin";

async function requireAdmin() {
  const supabase = await getSupabaseServerClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user || user.app_metadata?.role !== "admin") return null;
  const shopId = await getShopId();
  return shopId ? { shopId } : null;
}

/** GET /api/wheel/campaigns — liste les campagnes de la boutique */
export async function GET() {
  const ctx = await requireAdmin();
  if (!ctx) return NextResponse.json({ error: "Non autorisé" }, { status: 403 });

  const admin = getSupabaseAdminClient();
  const { data: campaigns } = await admin
    .from("wheel_campaigns")
    .select("id, title, prizes, status, sent_count, created_at")
    .eq("shop_id", ctx.shopId)
    .order("created_at", { ascending: false });

  // Count wins per campaign
  const ids = (campaigns ?? []).map((c: any) => c.id);
  let winsByCampaign: Record<string, number> = {};
  if (ids.length > 0) {
    const { data: spins } = await admin
      .from("wheel_spins")
      .select("campaign_id")
      .in("campaign_id", ids)
      .not("spun_at", "is", null);
    for (const s of spins ?? []) {
      winsByCampaign[s.campaign_id] = (winsByCampaign[s.campaign_id] ?? 0) + 1;
    }
  }

  return NextResponse.json(
    (campaigns ?? []).map((c: any) => ({ ...c, winsCount: winsByCampaign[c.id] ?? 0 }))
  );
}

/** POST /api/wheel/campaigns — crée un brouillon */
export async function POST(request: NextRequest) {
  const ctx = await requireAdmin();
  if (!ctx) return NextResponse.json({ error: "Non autorisé" }, { status: 403 });

  const body = await request.json();
  const { title = "Roue de la Fortune", prizes = [] } = body as { title?: string; prizes?: import("@/types/database").Json[] };

  const admin = getSupabaseAdminClient();
  const { data, error } = await admin
    .from("wheel_campaigns")
    .insert({ shop_id: ctx.shopId, title, prizes })
    .select()
    .single();

  if (error) return NextResponse.json({ error: error.message }, { status: 500 });
  return NextResponse.json(data, { status: 201 });
}
