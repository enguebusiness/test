import { NextRequest, NextResponse } from "next/server";
import { timingSafeEqual as cryptoSafeEqual } from "crypto";
import { getSupabaseAdminClient } from "@/lib/supabase/admin";

function timingSafeEqual(a: string, b: string): boolean {
  try {
    const ba = Buffer.from(a);
    const bb = Buffer.from(b);
    if (ba.length !== bb.length) return false;
    return cryptoSafeEqual(ba, bb);
  } catch { return false; }
}

/**
 * POST /api/webhooks/sumup
 * Reçoit les événements SumUp en temps réel (transaction.successful).
 * Upsert dans pos_transactions avec status = 'pending'.
 */
export async function POST(request: NextRequest) {
  const webhookSecret = process.env.SUMUP_WEBHOOK_SECRET;
  if (!webhookSecret) {
    console.error("[webhook/sumup] SUMUP_WEBHOOK_SECRET non configuré — webhook rejeté");
    return NextResponse.json({ error: "Webhook non configuré" }, { status: 503 });
  }
  const signature = request.headers.get("x-payload-signature") ?? request.headers.get("x-webhook-signature") ?? "";
  if (!timingSafeEqual(signature, webhookSecret)) {
    return NextResponse.json({ error: "Signature invalide" }, { status: 401 });
  }

  const body = await request.json();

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
    .select("id, shop_id")
    .eq("merchant_id", merchant_code)
    .eq("active", true)
    .maybeSingle();

  if (!posConn?.shop_id) {
    // Pas de boutique associée — rien à faire
    return NextResponse.json({ received: true });
  }

  const shopId: string = posConn.shop_id;
  const posConnectionId: string = posConn.id;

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
        pos_connection_id: posConnectionId,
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
