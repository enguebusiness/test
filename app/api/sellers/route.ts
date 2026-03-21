import { NextRequest, NextResponse } from "next/server";
import { getSupabaseServerClient, getShopId } from "@/lib/supabase/server";
import { getSupabaseAdminClient } from "@/lib/supabase/admin";

export async function POST(request: NextRequest) {
  const supabase = await getSupabaseServerClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user || user.app_metadata?.role !== "admin") {
    return NextResponse.json({ error: "Accès réservé à l'admin" }, { status: 403 });
  }

  const shopId = await getShopId();
  if (!shopId) return NextResponse.json({ error: "Boutique non configurée" }, { status: 403 });

  const { name, location } = await request.json();
  if (!name?.trim()) return NextResponse.json({ error: "Prénom requis" }, { status: 400 });

  const admin = getSupabaseAdminClient();
  const { data, error } = await admin
    .from("sellers")
    .insert({ shop_id: shopId, name: name.trim(), location: location?.trim() || null })
    .select("*")
    .single();

  if (error?.code === "23505") {
    return NextResponse.json({ error: "Cette vendeuse existe déjà" }, { status: 409 });
  }
  if (error) return NextResponse.json({ error: "Erreur serveur" }, { status: 500 });

  return NextResponse.json({ seller: data });
}
