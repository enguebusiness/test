import { NextRequest, NextResponse } from "next/server";
import { timingSafeEqual } from "crypto";
import { getDb, allShopIds } from "@/lib/db/client";
import { shopKey, decrypt } from "@/lib/db/crypto";
import { signOptinToken, getAppUrl } from "@/lib/utils";
import { parisYMD } from "@/lib/paris-date";
import { renderTemplateBlockEmail } from "@/lib/campaigns/templateBlocks";
import { getResend } from "@/lib/email/resend-internal";

/**
 * GET /api/cron/customer-birthday
 * Envoie un email d'anniversaire aux clients dont le birthday_month_day = aujourd'hui.
 * Fonctionne pour toutes les boutiques (retail et grooming) ayant birthday_enabled = 1.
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
  // Format "MM-DD" comme stocké dans birth_month_day
  const todayMMDD = `${String(todayMonth).padStart(2, "0")}-${String(todayDay).padStart(2, "0")}`;

  let sent = 0;
  const errors: string[] = [];

  for (const shopId of allShopIds()) {
    try {
      const db  = getDb(shopId);
      const key = shopKey(shopId);

      const shop = db.prepare(
        "SELECT name, active FROM shops WHERE id = ? LIMIT 1"
      ).get(shopId) as { name: string; active: number } | undefined;
      if (!shop?.active) continue;

      const config = db.prepare(
        "SELECT birthday_enabled, birthday_subject, birthday_message FROM automation_configs WHERE shop_id = ? LIMIT 1"
      ).get(shopId) as { birthday_enabled: number; birthday_subject: string; birthday_message: string } | undefined;
      if (!config?.birthday_enabled) continue;

      // Clients dont l'anniversaire est aujourd'hui et pas encore envoyé cette année
      const customers = db.prepare(`
        SELECT id, email, first_name, birthday_sent_year
        FROM customers
        WHERE shop_id = ?
          AND birth_month_day = ?
          AND opted_in = 1
          AND unsubscribed_at IS NULL
          AND (birthday_sent_year IS NULL OR birthday_sent_year != ?)
      `).all(shopId, todayMMDD, thisYear) as {
        id: string; email: string | null; first_name: string | null; birthday_sent_year: number | null;
      }[];

      for (const customer of customers) {
        const email     = customer.email     ? decrypt(customer.email, key)     : null;
        const firstName = customer.first_name ? decrypt(customer.first_name, key) ?? "" : "";
        if (!email) continue;

        try {
          const optinToken   = await signOptinToken(shopId, email, process.env.OPTIN_SECRET ?? "");
          const unsubscribeUrl = `${appUrl}/unsubscribe?token=${optinToken}`;

          const injectVars = (s: string) => s
            .replace(/\{firstName\}/g, firstName)
            .replace(/\{shopName\}/g,  shop.name);

          const subject = injectVars(config.birthday_subject ?? "Joyeux anniversaire {firstName} ! 🎂");

          const blocksHtml = await renderTemplateBlockEmail(shopId, "birthday", {
            firstName, shopName: shop.name, unsubscribeUrl,
          });

          await resend.emails.send({
            from: `"${shop.name.replace(/"/g, "'")}" <${from}>`,
            to: email,
            subject,
            html: blocksHtml ?? buildFallbackHtml({ firstName, shopName: shop.name, subject, message: injectVars(config.birthday_message ?? ""), unsubUrl: unsubscribeUrl }),
          });

          db.prepare("UPDATE customers SET birthday_sent_year = ? WHERE id = ?")
            .run(thisYear, customer.id);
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
