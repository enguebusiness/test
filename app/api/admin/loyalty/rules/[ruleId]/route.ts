import { NextRequest, NextResponse } from "next/server";
import { getSupabaseServerClient, getShopId } from "@/lib/supabase/server";
import { getSupabaseAdminClient } from "@/lib/supabase/admin";

interface Params { params: Promise<{ ruleId: string }> }

export async function PATCH(request: NextRequest, { params }: Params) {
  const { ruleId } = await params;
  const supabase = await getSupabaseServerClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user || user.app_metadata?.role !== "admin") {
    return NextResponse.json({ error: "Accès refusé" }, { status: 403 });
  }
  const shopId = await getShopId();
  if (!shopId) return NextResponse.json({ error: "Boutique non configurée" }, { status: 403 });

  const body = await request.json();
  const allowed = [
    "name", "is_default", "segment_type", "segment_threshold",
    "visit_threshold", "reward_type", "reward_pct", "reward_amount_euros",
    "reward_min_purchase_euros", "reward_label",
  ] as const;
  const updates: Record<string, unknown> = { updated_at: new Date().toISOString() };
  for (const k of allowed) {
    if (k in body) updates[k] = body[k] ?? null;
  }

  const admin = getSupabaseAdminClient();
  const { data: rule, error } = await admin
    .from("reward_rules")
    .update(updates)
    .eq("id", ruleId)
    .eq("shop_id", shopId)
    .select("*")
    .single();

  if (error || !rule) return NextResponse.json({ error: error?.message ?? "Règle introuvable" }, { status: 404 });

  await admin.from("reward_rules_history").insert({
    rule_id: rule.id, shop_id: shopId, action: "updated", snapshot: rule,
  });

  return NextResponse.json({ rule });
}

export async function DELETE(_req: NextRequest, { params }: Params) {
  const { ruleId } = await params;
  const supabase = await getSupabaseServerClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user || user.app_metadata?.role !== "admin") {
    return NextResponse.json({ error: "Accès refusé" }, { status: 403 });
  }
  const shopId = await getShopId();
  if (!shopId) return NextResponse.json({ error: "Boutique non configurée" }, { status: 403 });

  const admin = getSupabaseAdminClient();

  // Snapshot before deactivating
  const { data: rule } = await admin.from("reward_rules").select("*").eq("id", ruleId).eq("shop_id", shopId).single();
  if (!rule) return NextResponse.json({ error: "Règle introuvable" }, { status: 404 });

  // Soft delete: set active = false
  await admin.from("reward_rules").update({ active: false, updated_at: new Date().toISOString() }).eq("id", ruleId);
  await admin.from("reward_rules_history").insert({
    rule_id: ruleId, shop_id: shopId, action: "deleted", snapshot: rule,
  });

  return NextResponse.json({ success: true });
}
