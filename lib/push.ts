import type webpushType from "web-push";

export interface PushPayload {
  title: string;
  body: string;
  icon?: string;
  url?: string;
}

export interface WebPushSubscription {
  endpoint: string;
  keys: { p256dh: string; auth: string };
}

function getWebPush(): typeof webpushType {
  // Lazy-init : évite l'erreur au build (clés VAPID non définies hors runtime)
  const webpush = require("web-push") as typeof webpushType;
  webpush.setVapidDetails(
    `mailto:${process.env.RESEND_FROM_EMAIL ?? "noreply@hooklab.fr"}`,
    process.env.NEXT_PUBLIC_VAPID_PUBLIC_KEY!,
    process.env.VAPID_PRIVATE_KEY!
  );
  return webpush;
}

/**
 * Envoie une notification push à une subscription.
 * Retourne false si la subscription est expirée (à supprimer).
 */
export async function sendPushNotification(
  subscription: WebPushSubscription,
  payload: PushPayload
): Promise<boolean> {
  const webpush = getWebPush();
  try {
    await webpush.sendNotification(subscription, JSON.stringify(payload));
    return true;
  } catch (err: any) {
    if (err?.statusCode === 410 || err?.statusCode === 404) return false;
    throw err;
  }
}
