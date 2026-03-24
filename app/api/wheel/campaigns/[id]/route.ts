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
