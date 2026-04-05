import { getSupabaseServerClient, getShopId } from "@/lib/supabase/server";
import { NextResponse } from "next/server";

export async function requireAdmin() {
  const supabase = await getSupabaseServerClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user || user.app_metadata?.role !== "admin") {
    return { error: NextResponse.json({ error: "Non autorisé" }, { status: 403 }), ctx: null };
  }
  const shopId = await getShopId();
  if (!shopId) {
    return { error: NextResponse.json({ error: "Boutique non configurée" }, { status: 403 }), ctx: null };
  }
  return { error: null, ctx: { user, shopId } };
}

export async function requireAuth() {
  const supabase = await getSupabaseServerClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) {
    return { error: NextResponse.json({ error: "Non authentifié" }, { status: 401 }), ctx: null };
  }
  const shopId = await getShopId();
  if (!shopId) {
    return { error: NextResponse.json({ error: "Boutique non configurée" }, { status: 403 }), ctx: null };
  }
  return { error: null, ctx: { user, shopId } };
}
