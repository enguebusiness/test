import { NextRequest, NextResponse } from "next/server";
import { getSupabaseAdminClient } from "@/lib/supabase/admin";
import { sendPushNotification, type WebPushSubscription } from "@/lib/push";

/**
 * POST /api/internal/wake-up-push
 * Route interne appelée par la Edge Function wake-up-push (Deno).
 * Envoie une notification push de re-engagement Jour 30 à un client.
 *
 * Body : { customerId, shopId, shopName }
 * Auth : x-internal-secret header
 */
export async function POST(request: NextRequest) {
  const secret = request.headers.get("x-internal-secret");
  if (!secret || secret !== process.env.INTERNAL_SECRET) {
    return NextResponse.json({ error: "Non autorisé" }, { status: 401 });
  }

  const { customerId, shopId, shopName } = await request.json() as {
    customerId: string;
    shopId: string;
    shopName: string;
  };

  if (!customerId || !shopId) {
    return NextResponse.json({ error: "customerId et shopId requis" }, { status: 400 });
  }

  const admin = getSupabaseAdminClient();

  const { data: subscriptions } = await admin
    .from("push_subscriptions")
    .select("endpoint, p256dh, auth")
    .eq("customer_id", customerId)
    .eq("shop_id", shopId);

  if (!subscriptions || subscriptions.length === 0) {
    return NextResponse.json({ sent: 0 });
  }

  const staleEndpoints: string[] = [];
  let sent = 0;

  await Promise.allSettled(
    subscriptions.map(async (sub) => {
      const pushSub: WebPushSubscription = {
        endpoint: sub.endpoint,
        keys: { p256dh: sub.p256dh, auth: sub.auth },
      };
      const ok = await sendPushNotification(pushSub, {
        title: `${shopName} vous manque ✨`,
        body: "Ça fait un mois que vous n'êtes pas venue. Vos points de fidélité vous attendent !",
        icon: "/icons/icon-192x192.png",
        url: "/welcome",
      });
      if (ok) {
        sent++;
      } else {
        staleEndpoints.push(sub.endpoint);
      }
    })
  );

  if (staleEndpoints.length > 0) {
    await admin
      .from("push_subscriptions")
      .delete()
      .in("endpoint", staleEndpoints);
  }

  return NextResponse.json({ sent });
}
