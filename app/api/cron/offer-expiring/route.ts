import { getAppUrl } from "@/lib/utils";
import { NextResponse } from "next/server";
import { timingSafeEqual } from "crypto";
import { getDb, allShopIds } from "@/lib/db/client";
import { shopKey, decrypt } from "@/lib/db/crypto";
import { getResend } from "@/lib/email/resend-internal";
import { renderTemplateBlockEmail } from "@/lib/campaigns/templateBlocks";

function timingSafeCompare(a: string, b: string): boolean {
  try {
    const ba = Buffer.from(a); const bb = Buffer.from(b);
    if (ba.length !== bb.length) return false;
    return timingSafeEqual(ba, bb);
  } catch { return false; }
}

/**
 * GET /api/cron/offer-expiring
 * Double rappel : J-7 (reminder 1) et J-2 (reminder 2) avant expiration d'un voucher.
 * Déclencheur psychologique : urgence temporelle — transforme l'intention en visite.
 */
export async function GET(request: import("next/server").NextRequest) {
  const cronSecret = process.env.CRON_SECRET;
  const incoming = request.headers.get("x-cron-secret") ?? "";
  if (!cronSecret || !timingSafeCompare(cronSecret, incoming)) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const resend = getResend();
  const from   = process.env.RESEND_FROM_EMAIL ?? "noreply@hooklab.fr";
  const appUrl = getAppUrl();
  let sent = 0;

  const shopIds = allShopIds();

  for (const shopId of shopIds) {
    try {
      const db  = getDb(shopId);
      const key = shopKey(shopId);

      const config = db.prepare(`
        SELECT offer_expiring_enabled, offer_expiring_reminder_days,
               offer_expiring_second_reminder, offer_expiring_subject, offer_expiring_message
        FROM automation_configs WHERE shop_id = ? LIMIT 1
      `).get(shopId) as {
        offer_expiring_enabled: number;
        offer_expiring_reminder_days: number;
        offer_expiring_second_reminder: number;
        offer_expiring_subject: string;
        offer_expiring_message: string;
      } | undefined;

      if (!config?.offer_expiring_enabled) continue;

      const shop     = db.prepare("SELECT name FROM shops WHERE id = ? LIMIT 1").get(shopId) as { name: string } | undefined;
      const shopName = shop?.name ?? "";

      const reminder1Days  = config.offer_expiring_reminder_days ?? 7;
      const reminder2Days  = config.offer_expiring_second_reminder ?? 2;

      // Fenêtre ±20h autour de J-N pour absorber les décalages horaires
      const windowMs = 20 * 3600 * 1000;

      for (const reminderNum of [1, 2] as const) {
        const days       = reminderNum === 1 ? reminder1Days : reminder2Days;
        const sentCol    = reminderNum === 1 ? "expiry_reminder1_sent_at" : "expiry_reminder2_sent_at";
        const windowStart = new Date(Date.now() + days * 864e5 - windowMs).toISOString();
        const windowEnd   = new Date(Date.now() + days * 864e5 + windowMs).toISOString();

        const vouchers = db.prepare(`
          SELECT v.id, v.customer_id, v.discount_pct, v.reward_label, v.expires_at,
                 c.email, c.first_name
          FROM vouchers v
          JOIN customers c ON c.id = v.customer_id
          WHERE v.shop_id = ?
            AND v.redeemed_at IS NULL
            AND v.expires_at BETWEEN ? AND ?
            AND v.${sentCol} IS NULL
            AND c.opted_in = 1 AND c.unsubscribed_at IS NULL
        `).all(shopId, windowStart, windowEnd) as {
          id: string; customer_id: string; discount_pct: number | null;
          reward_label: string | null; expires_at: string;
          email: string | null; first_name: string | null;
        }[];

        for (const voucher of vouchers) {
          const email     = voucher.email ? decrypt(voucher.email, key) : null;
          if (!email) continue;
          const firstName  = voucher.first_name ? decrypt(voucher.first_name, key) ?? "" : "";
          const rewardLabel = voucher.reward_label ?? (voucher.discount_pct ? `-${voucher.discount_pct}%` : "votre offre");
          const expiryDate  = new Date(voucher.expires_at).toLocaleDateString("fr-FR", { day: "numeric", month: "long" });

          const injectVars = (s: string) => s
            .replace(/{firstName}/g, firstName)
            .replace(/{shopName}/g,  shopName)
            .replace(/{days}/g,      String(days))
            .replace(/{reward}/g,    rewardLabel)
            .replace(/{expiryDate}/g, expiryDate);

          const subject = injectVars(config.offer_expiring_subject);
          const unsubUrl = `${appUrl}/unsubscribe?token=unsub_${Buffer.from(`${shopId}:${email}`).toString("base64url")}`;

          try {
            const blocksHtml = await renderTemplateBlockEmail(shopId, "offer-expiring", {
              firstName, shopName, reward: rewardLabel, unsubscribeUrl: unsubUrl,
            });
            await resend.emails.send({
              from, to: email, subject,
              html: blocksHtml ?? buildFallbackHtml({ shopName, firstName, subject, message: injectVars(config.offer_expiring_message), rewardLabel, expiryDate, appUrl, email, shopId }),
            });
            db.prepare(`UPDATE vouchers SET ${sentCol} = ? WHERE id = ?`)
              .run(new Date().toISOString(), voucher.id);
            sent++;
          } catch (err) {
            console.error(`[cron/offer-expiring] reminder${reminderNum} shopId=${shopId}:`, err);
          }
        }
      }
    } catch (err) {
      console.error(`[cron/offer-expiring] shopId=${shopId}:`, err);
    }
  }

  return NextResponse.json({ sent });
}

function buildFallbackHtml(p: { shopName: string; firstName: string; subject: string; message: string; rewardLabel: string; expiryDate: string; appUrl: string; email: string; shopId: string }) {
  const esc = (s: string) => s.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;");
  const unsubUrl = `${p.appUrl}/unsubscribe?token=unsub_${Buffer.from(`${p.shopId}:${p.email}`).toString("base64url")}`;
  return `<!DOCTYPE html><html lang="fr"><head><meta charset="UTF-8"><meta name="color-scheme" content="light"><meta name="supported-color-schemes" content="light"><style>:root{color-scheme:light}body{font-family:Arial,sans-serif;background:#f5f5f5;margin:0;padding:40px 20px;color-scheme:light}.wrap{max-width:560px;margin:0 auto}.card{background:#fff;border-radius:16px;overflow:hidden;box-shadow:0 2px 8px rgba(0,0,0,.08)}.header{background:#C2652A;padding:28px 32px;text-align:center}.header p{margin:0;font-size:11px;font-weight:700;color:rgba(255,255,255,.7);letter-spacing:.1em;text-transform:uppercase}.header h1{margin:8px 0 0;font-size:24px;font-weight:900;color:#fff;line-height:1.2}.body{padding:28px 32px}.msg{font-size:14px;line-height:1.7;color:#1c1c1e;margin:0 0 16px;white-space:pre-line}.urgency{background:#FEF3C7;border:1px solid #FDE68A;border-radius:10px;padding:12px 16px;margin:0 0 16px}.urgency p{margin:0;font-size:13px;font-weight:700;color:#92400E}.footer{padding:16px 32px 24px;font-size:11px;color:#AEAEB2;text-align:center}a{color:#C2652A}</style></head>
<body><div class="wrap"><div class="card">
<div class="header"><p>Offre exclusive · ${esc(p.shopName)}</p><h1>⏰ ${esc(p.subject)}</h1></div>
<div class="body"><p class="msg">${esc(p.message).replace(/\n/g, "<br>")}</p><div class="urgency"><p>🗓️ ${esc(p.rewardLabel)} — expire le ${esc(p.expiryDate)}</p></div><p style="font-size:13px;color:#8E8E93;margin:0">Présentez cet email ou votre pass Wallet en caisse chez ${esc(p.shopName)}.</p></div>
<div class="footer">Vous recevez cet email car vous êtes inscrit(e) au programme de fidélité <strong>${esc(p.shopName)}</strong>.<br><a href="${unsubUrl}">Se désinscrire</a></div>
</div></div></body></html>`;
}
