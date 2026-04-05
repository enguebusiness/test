import { NextRequest, NextResponse } from "next/server";
import { getDb } from "@/lib/db/client";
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

  const db = getDb(shopId);

  const subscriptions = db.prepare(
    "SELECT endpoint, p256dh, auth FROM push_subscriptions WHERE customer_id = ? AND shop_id = ?"
  ).all(customerId, shopId) as { endpoint: string; p256dh: string; auth: string }[];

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
    const placeholders = staleEndpoints.map(() => "?").join(",");
    db.prepare(`DELETE FROM push_subscriptions WHERE endpoint IN (${placeholders})`)
      .run(...staleEndpoints);
  }

  return NextResponse.json({ sent });
}
