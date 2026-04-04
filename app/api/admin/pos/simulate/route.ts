import { NextRequest, NextResponse } from "next/server";
import { getSupabaseServerClient, getShopId } from "@/lib/supabase/server";
import { getSupabaseAdminClient } from "@/lib/supabase/admin";

/**
 * POST /api/admin/pos/simulate
 * Body: { items: [{ name, price_cents, quantity }], total_cents }
 * Simule une transaction POS pour tester le pipeline complet :
 * produit → mapping catégorie → transaction pending → confirmation vendeuse.
 */
export async function POST(request: NextRequest) {
  const supabase = await getSupabaseServerClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user || user.app_metadata?.role !== "admin") {
    return NextResponse.json({ error: "Non autorisé" }, { status: 403 });
  }

  const shopId = await getShopId();
  if (!shopId) return NextResponse.json({ error: "Boutique non configurée" }, { status: 403 });

  const { items, total_cents } = await request.json() as {
    items: Array<{ name: string; price_cents: number; quantity: number }>;
    total_cents?: number;
  };

  if (!items?.length) return NextResponse.json({ error: "Au moins 1 article requis" }, { status: 400 });

  const admin = getSupabaseAdminClient();

  // Upsert une connexion "test" si elle n'existe pas
  const { data: conn } = await (admin as any)
    .from("pos_connections")
    .upsert({
      shop_id: shopId,
      provider: "test",
      active: true,
      updated_at: new Date().toISOString(),
    }, { onConflict: "shop_id,provider" })
    .select("id")
    .single();

  if (!conn) return NextResponse.json({ error: "Erreur connexion test" }, { status: 500 });

  const amountCents = total_cents ?? items.reduce((sum, i) => sum + (i.price_cents * (i.quantity ?? 1)), 0);
  const externalId = `test_${Date.now()}_${Math.random().toString(36).slice(2, 8)}`;

  // Insérer la transaction simulée
  const { data: tx, error } = await (admin as any)
    .from("pos_transactions")
    .insert({
      shop_id: shopId,
      pos_connection_id: conn.id,
      external_id: externalId,
      type: "sale",
      status: "pending",
      amount_cents: amountCents,
      items,
      payment_method: "test",
      transacted_at: new Date().toISOString(),
      raw_payload: { simulated: true, items, total_cents: amountCents },
    })
    .select("id, amount_cents, items, transacted_at")
    .single();

  if (error) return NextResponse.json({ error: error.message }, { status: 500 });

  return NextResponse.json({
    success: true,
    transaction: tx,
    message: "Transaction simulée créée. Allez dans l'écran vendeuse pour l'attribuer à un client.",
  });
}
