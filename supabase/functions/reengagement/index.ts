/**
 * Edge Function : Marketing Automatisé — Réactivation + Anniversaires
 *
 * Tâche quotidienne à 10h UTC :
 *   1. Pour chaque boutique avec reengagement_enabled=true :
 *      → Clientes inactives depuis X jours, non déjà relancées récemment → email
 *   2. Pour chaque boutique avec birthday_enabled=true :
 *      → Clientes dont c'est l'anniversaire aujourd'hui, pas déjà envoyé cette année → email
 *
 * Setup pg_cron (Supabase SQL Editor) :
 *   SELECT cron.schedule(
 *     'reengagement-daily',
 *     '0 10 * * *',
 *     $$
 *     SELECT net.http_post(
 *       url := 'https://<project-ref>.supabase.co/functions/v1/reengagement',
 *       headers := '{"Authorization": "Bearer <service_role_key>", "Content-Type": "application/json"}'::jsonb,
 *       body := '{}'::jsonb
 *     );
 *     $$
 *   );
 *
 * Secrets requis :
 *   SUPABASE_URL, SUPABASE_SERVICE_ROLE_KEY, RESEND_API_KEY, RESEND_FROM_EMAIL, NEXT_PUBLIC_APP_URL
 */

import { createClient } from "https://esm.sh/@supabase/supabase-js@2";

const supabase = createClient(
  Deno.env.get("SUPABASE_URL")!,
  Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!,
);

const RESEND_API_KEY  = Deno.env.get("RESEND_API_KEY")  ?? "";
const RESEND_FROM     = Deno.env.get("RESEND_FROM_EMAIL") ?? "noreply@hooklab.fr";
const APP_URL         = Deno.env.get("NEXT_PUBLIC_APP_URL") ?? "";

async function sendEmail(to: string, subject: string, html: string) {
  const res = await fetch("https://api.resend.com/emails", {
    method: "POST",
    headers: {
      "Authorization": `Bearer ${RESEND_API_KEY}`,
      "Content-Type": "application/json",
    },
    body: JSON.stringify({ from: RESEND_FROM, to, subject, html }),
  });
  return res.ok;
}

function reengagementHtml(firstName: string, shopName: string, message: string): string {
  return `<!DOCTYPE html>
<html><body style="font-family:sans-serif;background:#F8F9FA;margin:0;padding:24px">
<div style="max-width:480px;margin:0 auto;background:#fff;border-radius:20px;padding:32px;border:1px solid #E5E5EA">
  <p style="font-size:24px;margin:0 0 16px">💛</p>
  <h1 style="font-size:20px;color:#1C1C1E;margin:0 0 8px">${firstName ? `Bonjour ${firstName} !` : "Bonjour !"}</h1>
  <p style="color:#48484A;line-height:1.6;margin:0 0 24px">${message}</p>
  <p style="color:#8E8E93;font-size:13px;margin:0">${shopName}</p>
</div>
</body></html>`;
}

function birthdayHtml(firstName: string, shopName: string, message: string): string {
  return `<!DOCTYPE html>
<html><body style="font-family:sans-serif;background:#F8F9FA;margin:0;padding:24px">
<div style="max-width:480px;margin:0 auto;background:#fff;border-radius:20px;padding:32px;border:1px solid #E5E5EA">
  <p style="font-size:24px;margin:0 0 16px">🎂</p>
  <h1 style="font-size:20px;color:#1C1C1E;margin:0 0 8px">${firstName ? `Joyeux anniversaire ${firstName} !` : "Joyeux anniversaire !"}</h1>
  <p style="color:#48484A;line-height:1.6;margin:0 0 24px">${message}</p>
  <p style="color:#8E8E93;font-size:13px;margin:0">${shopName}</p>
</div>
</body></html>`;
}

Deno.serve(async (req) => {
  if (req.method !== "POST") {
    return new Response("Method Not Allowed", { status: 405 });
  }

  const now = new Date();
  const todayMM = String(now.getUTCMonth() + 1).padStart(2, "0");
  const todayDD  = String(now.getUTCDate()).padStart(2, "0");

  let reengagementSent = 0;
  let birthdaySent = 0;

  // Load all automation configs
  const { data: configs } = await supabase
    .from("automation_configs")
    .select("*");

  for (const config of configs ?? []) {
    const shopId = config.shop_id;

    // Load shop name once
    const { data: shop } = await supabase
      .from("shops")
      .select("name")
      .eq("id", shopId)
      .single();
    const shopName = shop?.name ?? "";

    // ── Re-engagement ──────────────────────────────────────────────
    if (config.reengagement_enabled) {
      const days = config.reengagement_days ?? 30;
      const cutoff = new Date(Date.now() - days * 86_400_000).toISOString();
      // Cooldown: don't re-send within (days) days
      const cooloffCutoff = new Date(Date.now() - days * 86_400_000).toISOString();

      const { data: customers } = await supabase
        .from("customers")
        .select("id, email, first_name")
        .eq("shop_id", shopId)
        .eq("opted_in", true)
        .is("unsubscribed_at", null)
        .gt("visit_count", 0)
        .lt("last_visit_at", cutoff)
        .or(`reengagement_sent_at.is.null,reengagement_sent_at.lt.${cooloffCutoff}`);

      for (const c of customers ?? []) {
        if (!c.email) continue;
        const subject = config.reengagement_subject ?? "Vous nous manquez !";
        const message = config.reengagement_message ?? "Cela fait un moment que vous n'êtes pas passée nous voir.";
        const html = reengagementHtml(c.first_name ?? "", shopName, message);
        const ok = await sendEmail(c.email, subject, html);
        if (ok) {
          reengagementSent++;
          await supabase
            .from("customers")
            .update({ reengagement_sent_at: now.toISOString() })
            .eq("id", c.id);
        }
      }
    }

    // ── Birthday ───────────────────────────────────────────────────
    if (config.birthday_enabled) {
      const thisYear = now.getUTCFullYear();

      const { data: customers } = await supabase
        .from("customers")
        .select("id, email, first_name, birth_date, birthday_sent_year")
        .eq("shop_id", shopId)
        .eq("opted_in", true)
        .is("unsubscribed_at", null)
        .not("birth_date", "is", null);

      for (const c of customers ?? []) {
        if (!c.email || !c.birth_date) continue;
        if (c.birthday_sent_year === thisYear) continue;

        // Check MM-DD match
        const [, mm, dd] = (c.birth_date as string).split("-");
        if (mm !== todayMM || dd !== todayDD) continue;

        const subject = config.birthday_subject ?? "Joyeux anniversaire !";
        const message = config.birthday_message ?? "Toute l'équipe vous souhaite un très joyeux anniversaire.";
        const html = birthdayHtml(c.first_name ?? "", shopName, message);
        const ok = await sendEmail(c.email, subject, html);
        if (ok) {
          birthdaySent++;
          await supabase
            .from("customers")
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
