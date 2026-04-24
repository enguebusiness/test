/**
 * Edge Function : Re-engagement Jour 30
 *
 * Trouve les clientes inscrites il y a ~30 jours sans aucune visite
 * et leur envoie une notification push (si abonnée) ou un email de rappel.
 *
 * Déclenchement : pg_cron quotidien à 10h UTC
 *
 * Setup (une seule fois dans Supabase SQL Editor) :
 *   SELECT cron.schedule(
 *     'wake-up-push-daily',
 *     '0 10 * * *',
 *     $$
 *     SELECT net.http_post(
 *       url := 'https://<project-ref>.supabase.co/functions/v1/wake-up-push',
 *       headers := '{"Authorization": "Bearer <service_role_key>", "Content-Type": "application/json"}'::jsonb,
 *       body := '{}'::jsonb
 *     );
 *     $$
 *   );
 *
 * Variables d'environnement requises (Supabase Dashboard → Edge Functions → Secrets) :
 *   SUPABASE_URL, SUPABASE_SERVICE_ROLE_KEY, RESEND_API_KEY, RESEND_FROM_EMAIL,
 *   NEXT_PUBLIC_VAPID_PUBLIC_KEY, VAPID_PRIVATE_KEY, NEXT_PUBLIC_APP_URL
 */

import { createClient } from "https://esm.sh/@supabase/supabase-js@2";

const supabase = createClient(
  Deno.env.get("SUPABASE_URL")!,
  Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!
);

const RESEND_API_KEY = Deno.env.get("RESEND_API_KEY")!;
const FROM_EMAIL = Deno.env.get("RESEND_FROM_EMAIL") ?? "noreply@hooklab.fr";
const APP_URL = Deno.env.get("NEXT_PUBLIC_APP_URL") ?? "";

// ─── Email re-engagement ────────────────────────────────────────────────────

async function sendReengagementEmail(
  to: string,
  firstName: string,
  shopName: string
) {
  const subject = `${shopName} — On pense à vous ✨`;
  const html = `
<!DOCTYPE html>
<html>
<head><meta charset="utf-8"></head>
<body style="margin:0;padding:0;background:#f9f9f9;font-family:sans-serif;">
  <div style="max-width:480px;margin:40px auto;background:#fff;border-radius:8px;overflow:hidden;border:1px solid #e5e5e5;">
    <div style="background:#1a1a2e;padding:32px 40px;">
      <p style="color:rgba(255,255,255,0.5);font-size:11px;letter-spacing:0.1em;text-transform:uppercase;margin:0 0 8px;">${shopName}</p>
      <h1 style="color:#fff;font-size:22px;font-weight:700;margin:0;line-height:1.3;">On pense à vous ✨</h1>
    </div>
    <div style="padding:32px 40px;">
      <p style="color:#444;font-size:15px;line-height:1.6;margin:0 0 20px;">
        Bonjour ${firstName || ""},
      </p>
      <p style="color:#444;font-size:15px;line-height:1.6;margin:0 0 24px;">
        Ça fait un moment qu'on ne vous a pas vue en boutique. On espère que votre dernier achat vous plaît toujours.
      </p>
      <p style="color:#444;font-size:15px;line-height:1.6;margin:0 0 32px;">
        Revenez nous voir bientôt — vos points de fidélité vous attendent.
      </p>
    </div>
    <div style="padding:0 40px 32px;border-top:1px solid #f0f0f0;margin-top:4px;">
      <p style="color:#999;font-size:11px;line-height:1.6;margin:0;">
        Vous recevez cet email car vous êtes inscrite au programme de fidélité ${shopName}.
      </p>
    </div>
  </div>
</body>
</html>`;

  await fetch("https://api.resend.com/emails", {
    method: "POST",
    headers: {
      Authorization: `Bearer ${RESEND_API_KEY}`,
      "Content-Type": "application/json",
    },
    body: JSON.stringify({ from: FROM_EMAIL, to, subject, html }),
  });
}

// ─── Handler ────────────────────────────────────────────────────────────────

Deno.serve(async () => {
  try {
    const now = new Date();
    const day30Start = new Date(now.getTime() - 31 * 24 * 60 * 60 * 1000);
    const day30End = new Date(now.getTime() - 29 * 24 * 60 * 60 * 1000);

    // Clientes inscrites il y a ~30 jours, sans visite, pas encore notifiées
    const { data: customers, error } = await supabase
      .from("customers")
      .select("id, shop_id, email, first_name, opted_in, unsubscribed_at, visit_count")
      .gte("created_at", day30Start.toISOString())
      .lte("created_at", day30End.toISOString())
      .eq("opted_in", true)
      .is("unsubscribed_at", null)
      .is("wake_up_sent_at", null)
      .eq("visit_count", 0);

    if (error) throw error;

    // Nom de la boutique par shop_id (évite N+1)
    const shopIds = [...new Set((customers ?? []).map((c: any) => c.shop_id))];
    const { data: shops } = await supabase
      .from("shops")
      .select("id, name")
      .in("id", shopIds);

    const shopMap = Object.fromEntries((shops ?? []).map((s: any) => [s.id, s.name]));

    // Abonnements push actifs par customer_id
    const customerIds = (customers ?? []).map((c: any) => c.id);
    const { data: pushSubs } = await supabase
      .from("push_subscriptions")
      .select("customer_id, endpoint, p256dh, auth")
      .in("customer_id", customerIds);

    const pushByCustomer = new Map<string, any[]>();
    for (const sub of pushSubs ?? []) {
      if (!pushByCustomer.has(sub.customer_id)) pushByCustomer.set(sub.customer_id, []);
      pushByCustomer.get(sub.customer_id)!.push(sub);
    }

    let sent = 0;

    for (const customer of customers ?? []) {
      const shopName = shopMap[customer.shop_id] ?? "votre boutique";
      const hasPush = (pushByCustomer.get(customer.id) ?? []).length > 0;

      if (hasPush) {
        // Déléguer l'envoi push à l'app Next.js (web-push Node.js)
        await fetch(`${APP_URL}/api/internal/wake-up-push`, {
          method: "POST",
          headers: { "Content-Type": "application/json", "x-internal-secret": Deno.env.get("INTERNAL_SECRET") ?? "" },
          body: JSON.stringify({ customerId: customer.id, shopId: customer.shop_id, shopName }),
        }).catch(console.error);
      } else {
        // Email de re-engagement
        await sendReengagementEmail(customer.email, customer.first_name ?? "", shopName);
      }

      // Marquer comme notifiée
      await supabase
        .from("customers")
        .update({ wake_up_sent_at: now.toISOString() })
        .eq("id", customer.id);

      sent++;
    }

    return new Response(JSON.stringify({ ok: true, sent }), {
      headers: { "Content-Type": "application/json" },
    });
  } catch (err) {
    console.error("[wake-up-push]", err);
    return new Response(JSON.stringify({ error: String(err) }), {
      status: 500,
      headers: { "Content-Type": "application/json" },
    });
  }
});
