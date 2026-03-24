import { NextRequest, NextResponse } from "next/server";
import { getSupabaseAdminClient } from "@/lib/supabase/admin";
import { sendPushNotification, type WebPushSubscription } from "@/lib/push";

/**
 * POST /api/internal/notify
 * Route interne appelée par les Edge Functions (Deno) pour envoyer une
 * notification push web à un client via ses push_subscriptions.
 *
 * Body : { customerId, shopId, title, body, url? }
 * Auth : x-internal-secret header
 *
 * Retourne : { sent: number } — 0 si aucune subscription active
 */
export async function POST(request: NextRequest) {
  const secret = request.headers.get("x-internal-secret");
  if (!secret || secret !== process.env.INTERNAL_SECRET) {
    return NextResponse.json({ error: "Non autorisé" }, { status: 401 });
  }

  const { customerId, shopId, title, body, url } = await request.json() as {
    customerId: string;
    shopId: string;
    title: string;
    body: string;
    url?: string;
  };

  if (!customerId || !shopId || !title || !body) {
    return NextResponse.json({ error: "Paramètres manquants" }, { status: 400 });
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
        title,
        body,
        icon: "/icons/icon-192x192.png",
        url: url ?? "/welcome",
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
