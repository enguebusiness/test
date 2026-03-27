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

/** GET /api/wheel/campaigns/[id] — détail d'une campagne avec stats et spins */
export async function GET(request: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const ctx = await requireAdmin();
  if (!ctx) return NextResponse.json({ error: "Non autorisé" }, { status: 403 });

  const { id } = await params;
  const admin = getSupabaseAdminClient();

  const [campaignRes, spinsRes] = await Promise.all([
    admin.from("wheel_campaigns").select("id, title, prizes, status, sent_count, created_at, sent_at").eq("id", id).eq("shop_id", ctx.shopId).single(),
    admin.from("wheel_spins").select("id, prize_label, prize_description, spun_at, redeemed_at, customer:customers(id, first_name, email)").eq("campaign_id", id).eq("shop_id", ctx.shopId).not("spun_at", "is", null).order("spun_at", { ascending: false }).limit(500),
  ]);

  if (campaignRes.error || !campaignRes.data) return NextResponse.json({ error: "Campagne introuvable" }, { status: 404 });

  const spins = (spinsRes.data ?? []) as any[];
  const played = spins.length;
  const redeemed = spins.filter((s) => s.redeemed_at).length;

  // Répartition par lot
  const prizeMap: Record<string, { count: number; redeemed: number }> = {};
  for (const s of spins) {
    const label = s.prize_label ?? "Lot inconnu";
    if (!prizeMap[label]) prizeMap[label] = { count: 0, redeemed: 0 };
    prizeMap[label].count++;
    if (s.redeemed_at) prizeMap[label].redeemed++;
  }
  const prizeBreakdown = Object.entries(prizeMap)
    .map(([label, v]) => ({ label, ...v }))
    .sort((a, b) => b.count - a.count);

  return NextResponse.json({
    campaign: campaignRes.data,
    spins,
    stats: { played, redeemed, prizeBreakdown },
  });
}

/** PATCH /api/wheel/campaigns/[id] — met à jour titre et prizes d'un brouillon */
export async function PATCH(request: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const ctx = await requireAdmin();
  if (!ctx) return NextResponse.json({ error: "Non autorisé" }, { status: 403 });

  const { id } = await params;
  const body = await request.json();
  const { title, prizes } = body as { title?: string; prizes?: import("@/types/database").Json[] };

  const admin = getSupabaseAdminClient();
  const { data, error } = await admin
    .from("wheel_campaigns")
    .update({ ...(title && { title }), ...(prizes && { prizes }) })
    .eq("id", id)
    .eq("shop_id", ctx.shopId)
    .eq("status", "draft")
    .select()
    .single();

  if (error || !data) return NextResponse.json({ error: "Campagne introuvable ou déjà envoyée" }, { status: 404 });
  return NextResponse.json(data);
}

/** DELETE /api/wheel/campaigns/[id] — supprime un brouillon */
export async function DELETE(request: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const ctx = await requireAdmin();
  if (!ctx) return NextResponse.json({ error: "Non autorisé" }, { status: 403 });

  const { id } = await params;
  const admin = getSupabaseAdminClient();

  await admin
    .from("wheel_campaigns")
    .delete()
    .eq("id", id)
    .eq("shop_id", ctx.shopId)
    .eq("status", "draft");

  return NextResponse.json({ success: true });
}
