import { NextRequest, NextResponse } from "next/server";
import { getSupabaseServerClient, getShopId } from "@/lib/supabase/server";
import { getSupabaseAdminClient } from "@/lib/supabase/admin";

/**
 * GET /api/admin/pos/transactions?status=pending
 * Liste les transactions POS pour cette boutique.
 * Par défaut : pending (à attribuer).
 */
export async function GET(request: NextRequest) {
  const supabase = await getSupabaseServerClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) return NextResponse.json({ error: "Non authentifié" }, { status: 401 });

  const shopId = await getShopId();
  if (!shopId) return NextResponse.json({ error: "Boutique non configurée" }, { status: 403 });

  const status = request.nextUrl.searchParams.get("status") ?? "pending";

  const admin = getSupabaseAdminClient();
  const { data, error } = await (admin as any)
    .from("pos_transactions")
    .select("id, external_id, type, status, amount_cents, currency, items, payment_method, customer_id, transacted_at")
    .eq("shop_id", shopId)
    .eq("status", status)
    .eq("type", "sale")
    .order("transacted_at", { ascending: false })
    .limit(50);

  if (error) return NextResponse.json({ error: error.message }, { status: 500 });

  return NextResponse.json(data ?? []);
}
