import { NextRequest, NextResponse } from "next/server";
import { getSupabaseServerClient, getShopId } from "@/lib/supabase/server";
import { getSupabaseAdminClient } from "@/lib/supabase/admin";

export async function GET() {
  const supabase = await getSupabaseServerClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user || user.app_metadata?.role !== "admin") {
    return NextResponse.json({ error: "Accès refusé" }, { status: 403 });
  }
  const shopId = await getShopId();
  if (!shopId) return NextResponse.json({ error: "Boutique non configurée" }, { status: 403 });

  const admin = getSupabaseAdminClient();
  const { data, error } = await admin
    .from("reward_rules")
    .select("*")
    .eq("shop_id", shopId)
    .eq("active", true)
    .order("is_default", { ascending: false }) // default first
    .order("priority", { ascending: false });

  if (error) return NextResponse.json({ error: error.message }, { status: 500 });
  return NextResponse.json({ rules: data ?? [] });
}

export async function POST(request: NextRequest) {
  const supabase = await getSupabaseServerClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user || user.app_metadata?.role !== "admin") {
    return NextResponse.json({ error: "Accès refusé" }, { status: 403 });
  }
  const shopId = await getShopId();
  if (!shopId) return NextResponse.json({ error: "Boutique non configurée" }, { status: 403 });

  const body = await request.json();
  const {
    name, is_default = false, segment_type = "all", segment_threshold,
    visit_threshold, reward_type, reward_pct, reward_amount_euros,
    reward_min_purchase_euros, reward_label,
  } = body;

  if (!name || !visit_threshold || !reward_type) {
    return NextResponse.json({ error: "Champs obligatoires manquants" }, { status: 400 });
  }

  const admin = getSupabaseAdminClient();
  const { data: rule, error } = await admin
    .from("reward_rules")
    .insert({
      shop_id: shopId, name, is_default,
      segment_type, segment_threshold: segment_threshold ?? null,
      visit_threshold, reward_type,
      reward_pct: reward_pct ?? null,
      reward_amount_euros: reward_amount_euros ?? null,
      reward_min_purchase_euros: reward_min_purchase_euros ?? null,
      reward_label: reward_label ?? null,
    })
    .select("*")
    .single();

  if (error || !rule) return NextResponse.json({ error: error?.message ?? "Erreur" }, { status: 500 });

  await admin.from("reward_rules_history").insert({
    rule_id: rule.id, shop_id: shopId, action: "created", snapshot: rule,
  });

  return NextResponse.json({ rule });
}
