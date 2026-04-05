import { NextRequest, NextResponse } from "next/server";
import { getSupabaseAdminClient } from "@/lib/supabase/admin";
import { dispatchCampaign } from "@/lib/campaigns/dispatch";
import { requireAdmin } from "@/lib/auth-guards";

/**
 * GET /api/admin/campaigns — liste les campagnes de la boutique
 * POST /api/admin/campaigns — crée une nouvelle campagne
 */
export async function GET() {
  const { error: authError, ctx } = await requireAdmin();
  if (authError) return authError;
  const { shopId } = ctx!;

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
  const { error: authError, ctx } = await requireAdmin();
  if (authError) return authError;
  const { shopId } = ctx!;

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

  // Si envoi immédiat, exécuter le dispatch de manière synchrone
  if (status === "active" && timing?.immediate === true && data?.id) {
    try {
      await dispatchCampaign(data.id as string, shopId);
    } catch (e) {
      console.error("[campaigns POST] dispatch error", e);
      // La campagne est créée même si le dispatch échoue — le statut sera corrigé manuellement
    }
  }

  return NextResponse.json(data, { status: 201 });
}
