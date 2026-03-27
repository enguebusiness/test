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

const PAGE_SIZE = 50;

/** GET /api/wheel/campaigns/[id] — détail d'une campagne avec stats et spins paginés
 *  ?offset=0  (défaut 0)
 */
export async function GET(request: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  try {
    const ctx = await requireAdmin();
    if (!ctx) return NextResponse.json({ error: "Non autorisé" }, { status: 403 });

    const { id } = await params;
    const offset = Math.max(0, parseInt(request.nextUrl.searchParams.get("offset") ?? "0", 10));
    const admin = getSupabaseAdminClient();

    // Campagne + compteurs en parallèle
    const [campaignRes, playedRes, redeemedRes] = await Promise.all([
      admin.from("wheel_campaigns").select("id, title, prizes, status, sent_count, created_at, sent_at").eq("id", id).eq("shop_id", ctx.shopId).single(),
      admin.from("wheel_spins").select("id", { count: "exact", head: true }).eq("campaign_id", id).eq("shop_id", ctx.shopId).not("spun_at", "is", null),
      admin.from("wheel_spins").select("id", { count: "exact", head: true }).eq("campaign_id", id).eq("shop_id", ctx.shopId).not("redeemed_at", "is", null),
    ]);

    if (campaignRes.error || !campaignRes.data) {
      return NextResponse.json({ error: "Campagne introuvable" }, { status: 404 });
    }

    const played = playedRes.count ?? 0;

    // Répartition par lot + liste paginée (séquentiel pour ne pas surcharger)
    const [breakdownRes, spinsRes] = await Promise.all([
      admin.from("wheel_spins").select("prize_label, redeemed_at").eq("campaign_id", id).eq("shop_id", ctx.shopId).not("spun_at", "is", null).limit(1000),
      admin.from("wheel_spins").select("id, prize_label, prize_description, spun_at, redeemed_at, customer_id").eq("campaign_id", id).eq("shop_id", ctx.shopId).not("spun_at", "is", null).order("spun_at", { ascending: false }).range(offset, offset + PAGE_SIZE - 1),
    ]);

    // Enrichissement manuel des clients (évite le join PostgREST qui peut échouer)
    const spinRows = spinsRes.data ?? [];
    const customerIds = [...new Set(spinRows.map((s: any) => s.customer_id).filter(Boolean))];
    let customerMap: Record<string, { id: string; first_name: string | null; email: string }> = {};
    if (customerIds.length > 0) {
      const { data: customers } = await admin.from("customers").select("id, first_name, email").in("id", customerIds);
      for (const c of customers ?? []) {
        customerMap[c.id] = c;
      }
    }
    const spins = spinRows.map((s: any) => ({
      id: s.id,
      prize_label: s.prize_label,
      prize_description: s.prize_description ?? null,
      spun_at: s.spun_at,
      redeemed_at: s.redeemed_at,
      customer: s.customer_id ? (customerMap[s.customer_id] ?? null) : null,
    }));

    // Répartition par lot
    const prizeMap: Record<string, { count: number; redeemed: number }> = {};
    for (const s of breakdownRes.data ?? []) {
      const label = (s as any).prize_label ?? "Lot inconnu";
      if (!prizeMap[label]) prizeMap[label] = { count: 0, redeemed: 0 };
      prizeMap[label].count++;
      if ((s as any).redeemed_at) prizeMap[label].redeemed++;
    }
    const prizeBreakdown = Object.entries(prizeMap)
      .map(([label, v]) => ({ label, ...v }))
      .sort((a, b) => b.count - a.count);

    return NextResponse.json({
      campaign: campaignRes.data,
      spins,
      stats: { played, redeemed: redeemedRes.count ?? 0, prizeBreakdown },
      pagination: { offset, pageSize: PAGE_SIZE, total: played, hasMore: offset + PAGE_SIZE < played },
    });
  } catch (err) {
    console.error("[GET /api/wheel/campaigns/[id]]", err);
    return NextResponse.json({ error: "Erreur serveur" }, { status: 500 });
  }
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
