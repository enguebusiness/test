import { NextRequest, NextResponse } from "next/server";
import { getSupabaseServerClient, getShopId } from "@/lib/supabase/server";
import { getSupabaseAdminClient } from "@/lib/supabase/admin";

export async function GET(request: NextRequest) {
  const supabase = await getSupabaseServerClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user || user.app_metadata?.role !== "admin") {
    return NextResponse.json({ error: "Non autorisé" }, { status: 403 });
  }

  const shopId = await getShopId();
  if (!shopId) return NextResponse.json({ error: "Non autorisé" }, { status: 403 });

  const q = new URL(request.url).searchParams.get("q") ?? "";
  if (q.length < 2) return NextResponse.json({ customers: [] });

  const admin = getSupabaseAdminClient();

  const { data: customers } = await admin
    .from("customers")
    .select("id, first_name, last_name, email")
    .eq("shop_id", shopId)
    .or(`first_name.ilike.%${q}%,last_name.ilike.%${q}%`)
    .limit(8);

  if (!customers?.length) return NextResponse.json({ customers: [] });

  const results = await Promise.all(customers.map(async (c) => {
    const { data: pet } = await admin
      .from("pets")
      .select("name, birth_date")
      .eq("customer_id", c.id)
      .eq("shop_id", shopId)
      .order("created_at", { ascending: true })
      .limit(1)
      .maybeSingle();

    const petAge = pet?.birth_date
      ? Math.floor((Date.now() - new Date(pet.birth_date).getTime()) / (365.25 * 24 * 3600 * 1000))
      : null;

    return {
      id: c.id,
      first_name: c.first_name,
      last_name: c.last_name,
      email: c.email,
      pet_name: pet?.name ?? null,
      pet_age: petAge,
    };
  }));

  return NextResponse.json({ customers: results });
}
