/**
 * Edge Function : Marketing Automatisé — Réactivation + Anniversaires
 *
 * Canal décidé par la gérante dans la config :
 *   - channel = "email"  → email à toutes les clientes du segment
 *   - channel = "push"   → push web uniquement aux clientes avec push_subscriptions
 *                          (wallet Apple/Google → seront ajoutés quand APNs sera en prod)
 *
 * Tâche quotidienne à 10h UTC via pg_cron :
 *   SELECT cron.schedule('reengagement-daily', '0 10 * * *', $$
 *     SELECT net.http_post(
 *       url := 'https://<project-ref>.supabase.co/functions/v1/reengagement',
 *       headers := '{"Authorization":"Bearer <service_role_key>","Content-Type":"application/json"}'::jsonb,
 *       body := '{}'::jsonb
 *     );
 *   $$);
 *
 * Secrets : SUPABASE_URL, SUPABASE_SERVICE_ROLE_KEY, RESEND_API_KEY,
 *           RESEND_FROM_EMAIL, NEXT_PUBLIC_APP_URL, INTERNAL_SECRET
 */

import { createClient } from "https://esm.sh/@supabase/supabase-js@2";

const supabase = createClient(
  Deno.env.get("SUPABASE_URL")!,
  Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!,
);

const RESEND_API_KEY  = Deno.env.get("RESEND_API_KEY")  ?? "";
const RESEND_FROM     = Deno.env.get("RESEND_FROM_EMAIL") ?? "noreply@hooklab.fr";
const APP_URL         = Deno.env.get("NEXT_PUBLIC_APP_URL") ?? "";
const INTERNAL_SECRET = Deno.env.get("INTERNAL_SECRET") ?? "";

// ─── Envoi email ─────────────────────────────────────────────────────────────

async function sendEmail(to: string, subject: string, html: string): Promise<boolean> {
  const res = await fetch("https://api.resend.com/emails", {
    method: "POST",
    headers: { "Authorization": `Bearer ${RESEND_API_KEY}`, "Content-Type": "application/json" },
    body: JSON.stringify({ from: RESEND_FROM, to, subject, html }),
  });
  return res.ok;
}

// ─── Envoi push web via app Next.js (web-push Node.js) ──────────────────────

async function sendWebPush(customerId: string, shopId: string, title: string, body: string): Promise<boolean> {
  try {
    const res = await fetch(`${APP_URL}/api/internal/notify`, {
      method: "POST",
      headers: { "Content-Type": "application/json", "x-internal-secret": INTERNAL_SECRET },
      body: JSON.stringify({ customerId, shopId, title, body, url: "/welcome" }),
    });
    if (!res.ok) return false;
    const data = await res.json();
    return (data.sent ?? 0) > 0;
  } catch {
    return false;
  }
}

// ─── Templates email ─────────────────────────────────────────────────────────

function simpleEmailHtml(emoji: string, firstName: string, shopName: string, message: string): string {
  return `<!DOCTYPE html>
<html><body style="font-family:sans-serif;background:#F8F9FA;margin:0;padding:24px">
<div style="max-width:480px;margin:0 auto;background:#fff;border-radius:20px;padding:32px;border:1px solid #E5E5EA">
  <p style="font-size:24px;margin:0 0 16px">${emoji}</p>
  <h1 style="font-size:20px;color:#1C1C1E;margin:0 0 8px">${firstName ? `Bonjour ${firstName} !` : "Bonjour !"}</h1>
  <p style="color:#48484A;line-height:1.6;margin:0 0 24px">${message}</p>
  <p style="color:#8E8E93;font-size:13px;margin:0">${shopName}</p>
</div></body></html>`;
}

// ─── Handler ────────────────────────────────────────────────────────────────

Deno.serve(async (req) => {
  if (req.method !== "POST") return new Response("Method Not Allowed", { status: 405 });

  const now = new Date();
  const todayMM = String(now.getUTCMonth() + 1).padStart(2, "0");
  const todayDD  = String(now.getUTCDate()).padStart(2, "0");
  let reengagementSent = 0;
  let birthdaySent = 0;

  const { data: configs } = await supabase.from("automation_configs").select("*");

  for (const config of configs ?? []) {
    const shopId = config.shop_id;
    const { data: shop } = await supabase.from("shops").select("name").eq("id", shopId).single();
    const shopName = shop?.name ?? "";

    // ── Réactivation ──────────────────────────────────────────────
    if (config.reengagement_enabled) {
      const days = config.reengagement_days ?? 30;
      const cutoff = new Date(Date.now() - days * 86_400_000).toISOString();
      const cooloffCutoff = new Date(Date.now() - days * 86_400_000).toISOString();
      const channel: string = config.reengagement_channel ?? "email";
      const subject = config.reengagement_subject ?? "Vous nous manquez !";
      const message = config.reengagement_message ?? "Cela fait un moment que vous n'êtes pas passée nous voir.";

      let query = supabase
        .from("customers")
        .select("id, email, first_name")
        .eq("shop_id", shopId)
        .eq("opted_in", true)
        .is("unsubscribed_at", null)
        .gt("visit_count", 0)
        .lt("last_visit_at", cutoff)
        .or(`reengagement_sent_at.is.null,reengagement_sent_at.lt.${cooloffCutoff}`);

      // Si canal push : filtrer aux clientes avec wallet/push actif
      if (channel === "push") {
        query = query.or("apple_push_token.not.is.null,google_wallet_object_id.not.is.null") as typeof query;
      }

      const { data: customers } = await query;

      for (const c of customers ?? []) {
        let sent = false;
        if (channel === "push") {
          sent = await sendWebPush(c.id, shopId, shopName, message);
          // TODO : APNs pour apple_push_token quand disponible
        } else {
          const html = simpleEmailHtml("💛", c.first_name ?? "", shopName, message);
          sent = await sendEmail(c.email, subject, html);
        }
        if (sent) {
          reengagementSent++;
          await supabase.from("customers")
            .update({ reengagement_sent_at: now.toISOString() })
            .eq("id", c.id);
        }
      }
    }

    // ── Anniversaire ──────────────────────────────────────────────
    if (config.birthday_enabled) {
      const thisYear = now.getUTCFullYear();
      const channel: string = config.birthday_channel ?? "email";
      const subject = config.birthday_subject ?? "Joyeux anniversaire !";
      const message = config.birthday_message ?? "Toute l'équipe vous souhaite un très joyeux anniversaire.";

      let query = supabase
        .from("customers")
        .select("id, email, first_name, birth_month_day, birthday_sent_year")
        .eq("shop_id", shopId)
        .eq("opted_in", true)
        .is("unsubscribed_at", null)
        .not("birth_month_day", "is", null);

      if (channel === "push") {
        query = query.or("apple_push_token.not.is.null,google_wallet_object_id.not.is.null") as typeof query;
      }

      const { data: customers } = await query;

      for (const c of customers ?? []) {
        if (!c.birth_month_day || c.birthday_sent_year === thisYear) continue;
        const [mm, dd] = (c.birth_month_day as string).split("-");
        if (mm !== todayMM || dd !== todayDD) continue;

        let sent = false;
        if (channel === "push") {
          sent = await sendWebPush(c.id, shopId, `Joyeux anniversaire ${c.first_name ?? ""} 🎂`, message);
        } else {
          const html = simpleEmailHtml("🎂", c.first_name ?? "", shopName, message);
          sent = await sendEmail(c.email, subject, html);
        }
        if (sent) {
          birthdaySent++;
          await supabase.from("customers")
            .update({ birthday_sent_year: thisYear })
            .eq("id", c.id);
        }
      }
    }
  }

  console.log(`Reengagement: ${reengagementSent} | Birthday: ${birthdaySent}`);
  return new Response(
    JSON.stringify({ success: true, reengagementSent, birthdaySent }),
    { headers: { "Content-Type": "application/json" } },
  );
});
