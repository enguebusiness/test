import { NextRequest, NextResponse } from "next/server";
import { getSupabaseServerClient, getShopId } from "@/lib/supabase/server";
import { getSupabaseAdminClient } from "@/lib/supabase/admin";
import { dispatchCampaign } from "@/lib/campaigns/dispatch";

/**
 * GET /api/admin/campaigns — liste les campagnes de la boutique
 * POST /api/admin/campaigns — crée une nouvelle campagne
 */
export async function GET() {
  const supabase = await getSupabaseServerClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) return NextResponse.json({ error: "Non authentifié" }, { status: 401 });

  const shopId = await getShopId();
  if (!shopId) return NextResponse.json({ error: "Boutique non configurée" }, { status: 403 });

  const admin = getSupabaseAdminClient();
  const { data, error } = await (admin as any)
    .from("campaigns")
    .select("*")
    .eq("shop_id", shopId)
    .order("created_at", { ascending: false });

  if (error) return NextResponse.json({ error: error.message }, { status: 500 });
  return NextResponse.json(data ?? []);
}

export async function POST(request: NextRequest) {
  const supabase = await getSupabaseServerClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user || user.app_metadata?.role !== "admin") {
    return NextResponse.json({ error: "Non autorisé" }, { status: 403 });
  }

  const shopId = await getShopId();
  if (!shopId) return NextResponse.json({ error: "Boutique non configurée" }, { status: 403 });

  const body = await request.json();
  const { name, type, objective, segment_type, segment_rules, offer, channels, timing, status } = body;

  if (!name?.trim()) return NextResponse.json({ error: "Nom requis" }, { status: 400 });

  const admin = getSupabaseAdminClient();
  const { data, error } = await (admin as any)
    .from("campaigns")
    .insert({
      shop_id: shopId,
      name: name.trim(),
      type: type ?? "ponctuelle",
      objective: objective ?? "fideliser",
      status: status ?? "draft",
      segment_type: segment_type ?? "tous",
      segment_rules: segment_rules ?? null,
      offer: offer ?? {},
      channels: channels ?? ["email"],
      timing: timing ?? {},
    })
    .select("*")
    .single();

  if (error) return NextResponse.json({ error: error.message }, { status: 500 });

  // Si envoi immédiat, déclencher le dispatch en arrière-plan (fire-and-forget)
  if (status === "active" && timing?.immediate === true && data?.id) {
    dispatchCampaign(data.id as string, shopId).catch(e =>
      console.error("[campaigns POST] dispatch error", e)
    );
  }

  return NextResponse.json(data, { status: 201 });
}
