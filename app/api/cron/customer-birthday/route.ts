import { NextRequest, NextResponse } from "next/server";
import { timingSafeEqual, randomBytes, createHash } from "crypto";
import { getDb, allShopIds } from "@/lib/db/client";
import { shopKey, decrypt } from "@/lib/db/crypto";
import { signOptinToken, getAppUrl } from "@/lib/utils";
import { parisYMD } from "@/lib/paris-date";
import { renderTemplateBlockEmail } from "@/lib/campaigns/templateBlocks";
import { getResend } from "@/lib/email/resend-internal";

/**
 * GET /api/cron/customer-birthday
 * Envoie un email d'anniversaire aux clients dont l'anniversaire tombe dans
 * `triggerDaysBefore` jours (configuré dans template_configs.birthday).
 * 0 = le jour même, 7 = une semaine avant, etc.
 * N'envoie qu'une fois par an (birthday_sent_year).
 * Utilise le format "MM-DD" stocké dans birth_month_day.
 */
function timingSafeCompare(a: string, b: string): boolean {
  try {
    const ba = Buffer.from(a); const bb = Buffer.from(b);
    if (ba.length !== bb.length) return false;
    return timingSafeEqual(ba, bb);
  } catch { return false; }
}

export async function GET(request: NextRequest) {
  const cronSecret = process.env.CRON_SECRET;
  const incoming   = request.headers.get("x-cron-secret") ?? "";
  if (!cronSecret || !timingSafeCompare(cronSecret, incoming)) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const resend  = getResend();
  const appUrl  = getAppUrl();
  const from    = process.env.RESEND_FROM_EMAIL ?? "noreply@hooklab.fr";

  const { year: thisYear, month: todayMonth, day: todayDay } = parisYMD();

  let sent = 0;
  const errors: string[] = [];

  for (const shopId of allShopIds()) {
    try {
      const db  = getDb(shopId);
      const key = shopKey(shopId);

      const shop = db.prepare(
        "SELECT name, active, theme FROM shops WHERE id = ? LIMIT 1"
      ).get(shopId) as { name: string; active: number; theme: string | null } | undefined;
      if (!shop?.active) continue;

      const config = db.prepare(
        "SELECT birthday_enabled, birthday_subject, birthday_message FROM automation_configs WHERE shop_id = ? LIMIT 1"
      ).get(shopId) as { birthday_enabled: number; birthday_subject: string; birthday_message: string } | undefined;
      if (!config?.birthday_enabled) continue;

      // Lire triggerDaysBefore et birthdayReward depuis le thème de la boutique
      let shopTheme: Record<string, unknown> = {};
      try { if (shop.theme) shopTheme = JSON.parse(shop.theme); } catch { /* ignore */ }
      const templateConfigs = (shopTheme.template_configs as Record<string, Record<string, unknown>>) ?? {};
      const triggerDaysBefore = Number(templateConfigs.birthday?.triggerDaysBefore ?? 0);
      const birthdayReward = (shopTheme.birthday_reward as string) ?? "";

      // Date cible : aujourd'hui + triggerDaysBefore jours → MM-DD correspondant
      const targetDate = new Date(Date.UTC(thisYear, todayMonth - 1, todayDay + triggerDaysBefore));
      const targetMMDD = `${String(targetDate.getUTCMonth() + 1).padStart(2, "0")}-${String(targetDate.getUTCDate()).padStart(2, "0")}`;

      // Clients dont l'anniversaire correspond à la date cible, pas encore envoyé cette année
      const customers = db.prepare(`
        SELECT id, email, first_name, birthday_sent_year
        FROM customers
        WHERE shop_id = ?
          AND birth_month_day = ?
          AND opted_in = 1
          AND unsubscribed_at IS NULL
          AND (birthday_sent_year IS NULL OR birthday_sent_year != ?)
      `).all(shopId, targetMMDD, thisYear) as {
        id: string; email: string | null; first_name: string | null; birthday_sent_year: number | null;
      }[];

      for (const customer of customers) {
        const email     = customer.email     ? decrypt(customer.email, key)     : null;
        const firstName = customer.first_name ? decrypt(customer.first_name, key) ?? "" : "";
        if (!email) continue;

        try {
          const now          = new Date().toISOString();
          const optinToken   = await signOptinToken(shopId, email, process.env.OPTIN_SECRET ?? "");
          const unsubscribeUrl = `${appUrl}/unsubscribe?token=${optinToken}`;

          const injectVars = (s: string) => s
            .replace(/\{firstName\}/g, firstName)
            .replace(/\{shopName\}/g,  shop.name);

          const subject = injectVars(config.birthday_subject ?? "Joyeux anniversaire {firstName} ! 🎂");

          const blocksHtml = await renderTemplateBlockEmail(shopId, "birthday", {
            firstName, shopName: shop.name, unsubscribeUrl, birthdayReward,
          });

          await resend.emails.send({
            from: `"${shop.name.replace(/"/g, "'")}" <${from}>`,
            to: email,
            subject,
            html: blocksHtml ?? buildFallbackHtml({ firstName, shopName: shop.name, subject, message: injectVars(config.birthday_message ?? ""), unsubUrl: unsubscribeUrl }),
            tags: [
              { name: "shop_id",     value: shopId },
              { name: "customer_id", value: customer.id },
              { name: "type",        value: "birthday" },
            ],
          });

          db.prepare("UPDATE customers SET birthday_sent_year = ? WHERE id = ?")
            .run(thisYear, customer.id);

          // Créer le bon anniversaire (valable 30 jours)
          if (birthdayReward) {
            const voucherId = createHash("md5").update(randomBytes(16)).digest("hex");
            const expiresAt = new Date(Date.now() + 30 * 86_400_000).toISOString();
            db.prepare(
              "INSERT OR IGNORE INTO birthday_vouchers (id, shop_id, customer_id, label, created_at, expires_at) VALUES (?, ?, ?, ?, ?, ?)"
            ).run(voucherId, shopId, customer.id, birthdayReward, now, expiresAt);
          }

          sent++;
        } catch (e) {
          errors.push(`customer ${customer.id}: ${e}`);
        }
      }
    } catch (e) {
      errors.push(`shop ${shopId}: ${e}`);
    }
  }

  return NextResponse.json({ sent, errors: errors.length ? errors : undefined });
}

function buildFallbackHtml(p: { firstName: string; shopName: string; subject: string; message: string; unsubUrl: string }) {
  const esc = (s: string) => s.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;");
  return `<!DOCTYPE html><html lang="fr"><head><meta charset="UTF-8"><meta name="color-scheme" content="light"><style>:root{color-scheme:light}body{font-family:Arial,sans-serif;background:#f5f5f5;margin:0;padding:40px 20px}.wrap{max-width:560px;margin:0 auto}.card{background:#fff;border-radius:16px;overflow:hidden;box-shadow:0 2px 8px rgba(0,0,0,.08)}.header{background:#FF6B8A;padding:28px 32px;text-align:center}.header h1{margin:0;font-size:24px;font-weight:900;color:#fff}.body{padding:28px 32px;font-size:14px;line-height:1.7;color:#1c1c1e;white-space:pre-line}.footer{padding:16px 32px 24px;font-size:11px;color:#AEAEB2;text-align:center}a{color:#FF6B8A}</style></head>
<body><div class="wrap"><div class="card">
<div class="header"><h1>🎂 ${esc(p.subject)}</h1></div>
<div class="body">${esc(p.message).replace(/\n/g, "<br>")}</div>
<div class="footer">Vous recevez cet email car vous êtes inscrit(e) chez <strong>${esc(p.shopName)}</strong>.<br><a href="${p.unsubUrl}">Se désinscrire</a></div>
</div></div></body></html>`;
}
