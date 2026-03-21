import { NextRequest, NextResponse } from "next/server";
import { getSupabaseServerClient, getShopId } from "@/lib/supabase/server";
import { getSupabaseAdminClient } from "@/lib/supabase/admin";

interface Params { params: Promise<{ sellerId: string }> }

async function requireAdmin() {
  const supabase = await getSupabaseServerClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user || user.app_metadata?.role !== "admin") return null;
  const shopId = await getShopId();
  return shopId ? { shopId } : null;
}

export async function PATCH(request: NextRequest, { params }: Params) {
  const ctx = await requireAdmin();
  if (!ctx) return NextResponse.json({ error: "Accès refusé" }, { status: 403 });

  const { sellerId } = await params;
  const { active } = await request.json();
  const admin = getSupabaseAdminClient();

  await admin
    .from("sellers")
    .update({ active })
    .eq("id", sellerId)
    .eq("shop_id", ctx.shopId);

  return NextResponse.json({ success: true });
}

export async function DELETE(_req: NextRequest, { params }: Params) {
  const ctx = await requireAdmin();
  if (!ctx) return NextResponse.json({ error: "Accès refusé" }, { status: 403 });

  const { sellerId } = await params;
  const admin = getSupabaseAdminClient();

  await admin.from("sellers").delete().eq("id", sellerId).eq("shop_id", ctx.shopId);

  return NextResponse.json({ success: true });
}
