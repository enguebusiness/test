import { NextRequest, NextResponse } from "next/server";
import { getSupabaseServerClient, getShopId } from "@/lib/supabase/server";
import { getSupabaseAdminClient } from "@/lib/supabase/admin";

export async function PATCH(request: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  try {
    const { id } = await params;
    const body = await request.json();
    const { tags = [] } = body;

    const supabase = await getSupabaseServerClient();
    const { data: { user } } = await supabase.auth.getUser();
    if (!user) return NextResponse.json({ error: "Non authentifié" }, { status: 401 });

    const shopId = await getShopId();
    if (!shopId) return NextResponse.json({ error: "Boutique non configurée" }, { status: 403 });

    const admin = getSupabaseAdminClient();
    const { error } = await admin
      .from("visits")
      .update({ tags })
      .eq("id", id)
      .eq("shop_id", shopId);

    if (error) throw error;

    return NextResponse.json({ success: true });
  } catch (error) {
    console.error("[PATCH /api/visits/[id]/tags]", error);
    return NextResponse.json({ error: "Erreur serveur" }, { status: 500 });
  }
}
