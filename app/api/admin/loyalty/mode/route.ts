import { NextRequest, NextResponse } from "next/server";
import { getSupabaseServerClient, getShopId } from "@/lib/supabase/server";
import { getSupabaseAdminClient } from "@/lib/supabase/admin";

export async function GET() {
  const supabase = await getSupabaseServerClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) return NextResponse.json({ error: "Non authentifié" }, { status: 401 });

  const shopId = await getShopId();
  if (!shopId) return NextResponse.json({ error: "Boutique non configurée" }, { status: 403 });

  const admin = getSupabaseAdminClient();
  const { data } = await admin.from("shops").select("loyalty_mode").eq("id", shopId).single();
  const loyaltyMode: "visits" | "points" = (data as any)?.loyalty_mode === "points" ? "points" : "visits";
  return NextResponse.json({ loyaltyMode });
}

export async function PATCH(request: NextRequest) {
  const supabase = await getSupabaseServerClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user || user.app_metadata?.role !== "admin") {
    return NextResponse.json({ error: "Accès refusé" }, { status: 403 });
  }

  const shopId = await getShopId();
  if (!shopId) return NextResponse.json({ error: "Boutique non configurée" }, { status: 403 });

  const { loyaltyMode } = await request.json();
  if (loyaltyMode !== "visits" && loyaltyMode !== "points") {
    return NextResponse.json({ error: "Valeur invalide (visits | points)" }, { status: 400 });
  }

  const admin = getSupabaseAdminClient();
  const { error } = await (admin as any)
    .from("shops")
    .update({ loyalty_mode: loyaltyMode })
    .eq("id", shopId);

  if (error) return NextResponse.json({ error: error.message }, { status: 500 });
  return NextResponse.json({ loyaltyMode });
}
