import { NextRequest, NextResponse } from "next/server";
import { getSupabaseServerClient, getShopId } from "@/lib/supabase/server";
import { getSupabaseAdminClient } from "@/lib/supabase/admin";

async function requireAdmin() {
  const supabase = await getSupabaseServerClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user || user.app_metadata?.role !== "admin") return null;
  return user;
}

export async function GET() {
  const user = await requireAdmin();
  if (!user) return NextResponse.json({ error: "Accès refusé" }, { status: 403 });
  const shopId = await getShopId();
  if (!shopId) return NextResponse.json({ error: "Boutique non configurée" }, { status: 403 });

  const admin = getSupabaseAdminClient();
  const { data, error } = await (admin as any)
    .from("loyalty_rewards")
    .select("*")
    .eq("shop_id", shopId)
    .eq("active", true)
    .order("sort_order", { ascending: true })
    .order("points_cost", { ascending: true });

  if (error) return NextResponse.json({ error: error.message }, { status: 500 });
  return NextResponse.json({ rewards: data ?? [] });
}

export async function POST(request: NextRequest) {
  const user = await requireAdmin();
  if (!user) return NextResponse.json({ error: "Accès refusé" }, { status: 403 });
  const shopId = await getShopId();
  if (!shopId) return NextResponse.json({ error: "Boutique non configurée" }, { status: 403 });

  const { name, points_cost, sort_order } = await request.json();
  if (!name || !points_cost) return NextResponse.json({ error: "Champs obligatoires manquants" }, { status: 400 });

  const admin = getSupabaseAdminClient();
  const { data: reward, error } = await (admin as any)
    .from("loyalty_rewards")
    .insert({ shop_id: shopId, name, points_cost: Number(points_cost), sort_order: sort_order ?? 0 })
    .select("*")
    .single();

  if (error || !reward) return NextResponse.json({ error: error?.message ?? "Erreur" }, { status: 500 });
  return NextResponse.json({ reward }, { status: 201 });
}
