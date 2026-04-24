import { NextRequest, NextResponse } from "next/server";
import { timingSafeEqual } from "crypto";
import { getDb, allShopIds } from "@/lib/db/client";
import { shopKey, decrypt } from "@/lib/db/crypto";
import { signOptinToken, getAppUrl } from "@/lib/utils";
import { renderTemplateBlockEmail } from "@/lib/campaigns/templateBlocks";
import { getResend } from "@/lib/email/resend-internal";

/**
 * GET /api/cron/reengagement
 * Relance les clients inactifs depuis reengagement_days jours.
 * Pour toutes les boutiques (retail + grooming) avec reengagement_enabled = 1.
 * N'envoie qu'une fois par période d'inactivité :
 *   - jamais envoyé (reengagement_sent_at IS NULL)
 *   - OU envoyé avant la dernière visite (client revenu puis reparti)
 * Exclut les boutiques grooming (gérées par grooming-reengagement avec fenêtres 30/45j).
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

  const resend = getResend();
  const appUrl = getAppUrl();
  const from   = process.env.RESEND_FROM_EMAIL ?? "noreply@hooklab.fr";

  let sent = 0;
  const errors: string[] = [];

  for (const shopId of allShopIds()) {
    try {
      const db  = getDb(shopId);
      const key = shopKey(shopId);

      const shop = db.prepare(
        "SELECT name, shop_type, active FROM shops WHERE id = ? LIMIT 1"
      ).get(shopId) as { name: string; shop_type: string | null; active: number } | undefined;

      // Les boutiques grooming sont gérées par grooming-reengagement
      if (!shop?.active || shop.shop_type === "grooming") continue;

      const config = db.prepare(`
        SELECT reengagement_enabled, reengagement_days, reengagement_subject, reengagement_message
        FROM automation_configs WHERE shop_id = ? LIMIT 1
      `).get(shopId) as {
        reengagement_enabled: number;
        reengagement_days: number;
        reengagement_subject: string;
        reengagement_message: string;
      } | undefined;

      if (!config?.reengagement_enabled) continue;

      const days = config.reengagement_days ?? 60;
      const cutoff = new Date(Date.now() - days * 86_400_000).toISOString();

      // Clients inactifs depuis `days` jours + jamais relancés (ou relancés avant leur dernière visite)
      const customers = db.prepare(`
        SELECT id, email, first_name, last_visit_at, reengagement_sent_at
        FROM customers
        WHERE shop_id = ?
          AND opted_in = 1
          AND unsubscribed_at IS NULL
          AND last_visit_at IS NOT NULL
          AND last_visit_at < ?
          AND (reengagement_sent_at IS NULL OR reengagement_sent_at < last_visit_at)
      `).all(shopId, cutoff) as {
        id: string; email: string | null; first_name: string | null;
        last_visit_at: string; reengagement_sent_at: string | null;
      }[];

      for (const customer of customers) {
        const email     = customer.email     ? decrypt(customer.email, key)      : null;
        const firstName = customer.first_name ? decrypt(customer.first_name, key) ?? "" : "";
        if (!email) continue;

        try {
          const optinToken     = await signOptinToken(shopId, email, process.env.OPTIN_SECRET ?? "");
          const unsubscribeUrl = `${appUrl}/unsubscribe?token=${optinToken}`;

          const injectVars = (s: string) => s
            .replace(/\{firstName\}/g, firstName)
            .replace(/\{shopName\}/g,  shop.name)
            .replace(/\{days\}/g,      String(days));

          const subject = injectVars(config.reengagement_subject ?? "Vous nous manquez, {firstName} !");

          const blocksHtml = await renderTemplateBlockEmail(shopId, "reengagement", {
            firstName, shopName: shop.name, unsubscribeUrl,
          });

          await resend.emails.send({
            from: `"${shop.name.replace(/"/g, "'")}" <${from}>`,
            to: email,
            subject,
            html: blocksHtml ?? buildFallbackHtml({ firstName, shopName: shop.name, subject, message: injectVars(config.reengagement_message ?? ""), unsubUrl: unsubscribeUrl }),
          });

          db.prepare(
            "UPDATE customers SET reengagement_sent_at = strftime('%Y-%m-%dT%H:%M:%SZ', 'now') WHERE id = ?"
          ).run(customer.id);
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
  return `<!DOCTYPE html><html lang="fr"><head><meta charset="UTF-8"><meta name="color-scheme" content="light"><style>:root{color-scheme:light}body{font-family:Arial,sans-serif;background:#f5f5f5;margin:0;padding:40px 20px}.wrap{max-width:560px;margin:0 auto}.card{background:#fff;border-radius:16px;overflow:hidden;box-shadow:0 2px 8px rgba(0,0,0,.08)}.header{background:#5865F2;padding:28px 32px;text-align:center}.header h1{margin:0;font-size:22px;font-weight:900;color:#fff}.body{padding:28px 32px;font-size:14px;line-height:1.7;color:#1c1c1e;white-space:pre-line}.footer{padding:16px 32px 24px;font-size:11px;color:#AEAEB2;text-align:center}a{color:#5865F2}</style></head>
<body><div class="wrap"><div class="card">
<div class="header"><h1>${esc(p.subject)}</h1></div>
<div class="body">${esc(p.message).replace(/\n/g, "<br>")}</div>
<div class="footer">Vous recevez cet email car vous êtes inscrit(e) chez <strong>${esc(p.shopName)}</strong>.<br><a href="${p.unsubUrl}">Se désinscrire</a></div>
</div></div></body></html>`;
}
