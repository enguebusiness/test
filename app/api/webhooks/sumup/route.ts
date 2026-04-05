import { NextRequest, NextResponse } from "next/server";
import { getSupabaseAdminClient } from "@/lib/supabase/admin";

/**
 * POST /api/webhooks/sumup
 * Reçoit les événements SumUp en temps réel (transaction.successful).
 * Upsert dans pos_transactions avec status = 'pending'.
 */
export async function POST(request: NextRequest) {
  const body = await request.json();

  // Vérification optionnelle de la signature webhook
  const secret = process.env.SUMUP_WEBHOOK_SECRET;
  if (secret) {
    const signature = request.headers.get("x-payload-signature");
    if (!signature || signature !== secret) {
      return NextResponse.json({ error: "Invalid signature" }, { status: 401 });
    }
  }

  const { event_type, merchant_code, data } = body;

  // Ignorer les événements autres que transaction.successful
  if (event_type !== "transaction.successful") {
    return NextResponse.json({ received: true });
  }

  if (!merchant_code || !data) {
    return NextResponse.json({ received: true });
  }

  const admin = getSupabaseAdminClient();

  // Trouver le shop via la connexion POS active
  const { data: posConn } = await (admin as any)
    .from("pos_connections")
    .select("shop_id")
    .eq("merchant_id", merchant_code)
    .eq("active", true)
    .maybeSingle();

  if (!posConn?.shop_id) {
    // Pas de boutique associée — rien à faire
    return NextResponse.json({ received: true });
  }

  const shopId: string = posConn.shop_id;

  // Construire les items
  const items = (data.products ?? []).map((p: { name: string; quantity: number; total_price: number }) => ({
    name: p.name,
    quantity: p.quantity,
    price_cents: Math.round((p.total_price ?? 0) * 100),
  }));

  // Upsert dans pos_transactions
  await (admin as any)
    .from("pos_transactions")
    .upsert(
      {
        shop_id: shopId,
        external_id: data.transaction_code ?? data.id,
        amount_cents: Math.round((data.amount ?? 0) * 100),
        currency: data.currency ?? "EUR",
        status: "pending",
        items,
        transacted_at: data.timestamp ?? new Date().toISOString(),
        raw: data,
      },
      { onConflict: "shop_id,external_id" }
    );

  return NextResponse.json({ received: true });
}
