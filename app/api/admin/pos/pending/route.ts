import { NextResponse } from "next/server";
import { getSupabaseAdminClient } from "@/lib/supabase/admin";
import { requireAdmin } from "@/lib/auth-guards";

/**
 * GET /api/admin/pos/pending
 * Retourne les transactions POS en attente (status = 'pending') pour le shop connecté.
 * Triées par transacted_at DESC, limite 20.
 */
export async function GET() {
  const { error: authError, ctx } = await requireAdmin();
  if (authError) return authError;
  const { shopId } = ctx!;

  const admin = getSupabaseAdminClient();

  const { data, error } = await (admin as any)
    .from("pos_transactions")
    .select("id, external_id, amount_cents, currency, transacted_at, items")
    .eq("shop_id", shopId)
    .eq("status", "pending")
    .order("transacted_at", { ascending: false })
    .limit(20);

  if (error) {
    return NextResponse.json({ error: error.message }, { status: 500 });
  }

  return NextResponse.json({ transactions: data ?? [] });
}
