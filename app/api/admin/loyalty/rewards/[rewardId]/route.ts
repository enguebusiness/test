import { NextRequest, NextResponse } from "next/server";
import { getSupabaseServerClient, getShopId } from "@/lib/supabase/server";
import { getSupabaseAdminClient } from "@/lib/supabase/admin";

interface Params { params: Promise<{ rewardId: string }> }

async function requireAdmin() {
  const supabase = await getSupabaseServerClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user || user.app_metadata?.role !== "admin") return null;
  return user;
}

export async function PATCH(request: NextRequest, { params }: Params) {
  const { rewardId } = await params;
  const user = await requireAdmin();
  if (!user) return NextResponse.json({ error: "Accès refusé" }, { status: 403 });
  const shopId = await getShopId();
  if (!shopId) return NextResponse.json({ error: "Boutique non configurée" }, { status: 403 });

  const body = await request.json();
  const updates: Record<string, unknown> = {};
  if ("name" in body) updates.name = body.name;
  if ("points_cost" in body) updates.points_cost = Number(body.points_cost);
  if ("sort_order" in body) updates.sort_order = Number(body.sort_order);

  const admin = getSupabaseAdminClient();
  const { data: reward, error } = await (admin as any)
    .from("loyalty_rewards")
    .update(updates)
    .eq("id", rewardId)
    .eq("shop_id", shopId)
    .select("*")
    .single();

  if (error || !reward) return NextResponse.json({ error: error?.message ?? "Introuvable" }, { status: 404 });
  return NextResponse.json({ reward });
}

export async function DELETE(_req: NextRequest, { params }: Params) {
  const { rewardId } = await params;
  const user = await requireAdmin();
  if (!user) return NextResponse.json({ error: "Accès refusé" }, { status: 403 });
  const shopId = await getShopId();
  if (!shopId) return NextResponse.json({ error: "Boutique non configurée" }, { status: 403 });

  const admin = getSupabaseAdminClient();
  const { error } = await (admin as any)
    .from("loyalty_rewards")
    .update({ active: false })
    .eq("id", rewardId)
    .eq("shop_id", shopId);

  if (error) return NextResponse.json({ error: error.message }, { status: 500 });
  return NextResponse.json({ success: true });
}
