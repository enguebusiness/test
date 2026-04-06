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

export async function GET(request: import("next/server").NextRequest) {
  const cronSecret = process.env.CRON_SECRET;
  const incoming = request.headers.get("x-cron-secret") ?? "";
  if (!cronSecret || !timingSafeCompare(cronSecret, incoming)) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const resend = getResend();
  const from = process.env.RESEND_FROM_EMAIL ?? "noreply@hooklab.fr";
  const appUrl = getAppUrl();
  let sent = 0;

  const shopIds = allShopIds();
  for (const shopId of shopIds) {
    try {
      const db = getDb(shopId);
      const key = shopKey(shopId);

      const config = db.prepare(`
        SELECT shop_id, loyalty_milestone_visits, loyalty_milestone_subject, loyalty_milestone_message
        FROM automation_configs
        WHERE shop_id = ? AND loyalty_milestone_enabled = 1
      `).get(shopId) as {
        shop_id: string;
        loyalty_milestone_visits: number;
        loyalty_milestone_subject: string;
        loyalty_milestone_message: string;
      } | undefined;

      if (!config) continue;

      const milestone = config.loyalty_milestone_visits ?? 10;

      const shop = db.prepare("SELECT name FROM shops WHERE id = ?").get(shopId) as { name: string } | undefined;
      const shopName = shop?.name ?? "";

      const customers = db.prepare(`
        SELECT id, email, first_name, visit_count, loyalty_milestone_notified_count
        FROM customers
        WHERE shop_id = ? AND opted_in = 1 AND unsubscribed_at IS NULL
          AND email IS NOT NULL AND visit_count >= ?
      `).all(shopId, milestone) as {
        id: string;
        email: string;
        first_name: string | null;
        visit_count: number;
        loyalty_milestone_notified_count: number;
      }[];

      for (const customer of customers) {
        const email = decrypt(customer.email, key);
        if (!email) continue;

        const vc = customer.visit_count ?? 0;
        const nc = customer.loyalty_milestone_notified_count ?? 0;
        if (Math.floor(vc / milestone) <= Math.floor(nc / milestone)) continue;

        const reachedVisits = Math.floor(vc / milestone) * milestone;
        const firstName = decrypt(customer.first_name, key) ?? "";

        const subject = config.loyalty_milestone_subject
          .replace("{visits}", String(reachedVisits))
          .replace("{firstName}", firstName)
          .replace("{shopName}", shopName);

        const message = config.loyalty_milestone_message
          .replace("{visits}", String(reachedVisits))
          .replace("{firstName}", firstName)
          .replace("{shopName}", shopName);

        try {
          const unsubscribeUrl = `${appUrl}/unsubscribe?token=unsub_${Buffer.from(`${shopId}:${email}`).toString("base64url")}`;
          const blocksHtml = await renderTemplateBlockEmail(shopId, "welcome", {
            firstName, shopName, visitCount: String(reachedVisits), unsubscribeUrl,
          });
          await resend.emails.send({
            from,
            to: email,
            subject,
            html: blocksHtml ?? buildMilestoneHtml({ shopName, firstName, subject, message, appUrl, email, shopId }),
          });

          db.prepare("UPDATE customers SET loyalty_milestone_notified_count = ? WHERE id = ?")
            .run(vc, customer.id);

          sent++;
        } catch (err) {
          console.error("[cron/loyalty-milestone] Error:", err);
        }
      }
    } catch (err) {
      console.error(`[cron/loyalty-milestone] shopId=${shopId}:`, err);
    }
  }

  return NextResponse.json({ sent });
}

function buildMilestoneHtml(p: { shopName: string; firstName: string; subject: string; message: string; appUrl: string; email: string; shopId: string }) {
  const esc = (s: string) => s.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;");
  const greeting = p.firstName ? `Bonjour ${esc(p.firstName)},` : "Bonjour,";
  const unsubUrl = `${p.appUrl}/unsubscribe?token=unsub_${Buffer.from(`${p.shopId}:${p.email}`).toString("base64url")}`;
  return `<!DOCTYPE html><html lang="fr"><head><meta charset="UTF-8"><style>
*{box-sizing:border-box}body{font-family:-apple-system,BlinkMacSystemFont,'Segoe UI',sans-serif;background:#F2F2F7;margin:0;padding:40px 20px}
.wrap{max-width:560px;margin:0 auto}.card{background:#fff;border-radius:20px;overflow:hidden;box-shadow:0 4px 24px rgba(0,0,0,.08)}
.header{background:#5865F2;padding:28px 40px 24px}.shop{color:rgba(255,255,255,.6);font-size:11px;font-weight:600;letter-spacing:.1em;text-transform:uppercase;margin:0 0 6px}
.logo-line{display:flex;align-items:center;gap:8px}.dot{width:8px;height:8px;background:#fff;border-radius:50%}
.shop-name{color:#fff;font-size:18px;font-weight:800;margin:0}.body{padding:32px 40px}
.greeting{font-size:15px;color:#8E8E93;margin:0 0 16px}.title{font-size:20px;font-weight:800;color:#1C1C1E;margin:0 0 12px;line-height:1.3}
.message{font-size:15px;line-height:26px;color:#48484A;margin:0}
.badge{display:inline-block;margin:16px 0 0;background:#E8FAF0;color:#15803D;padding:8px 16px;border-radius:50px;font-weight:700;font-size:13px}
.divider{height:1px;background:#F2F2F7;margin:24px 0 0}.footer{padding:20px 40px 28px;font-size:11px;color:#AEAEB2;line-height:1.7}
a{color:#5865F2;text-decoration:none}
</style></head><body><div class="wrap"><div class="card">
<div class="header"><p class="shop">Programme fidélité</p><div class="logo-line"><div class="dot"></div><p class="shop-name">${esc(p.shopName)}</p></div></div>
<div class="body"><p class="greeting">${greeting}</p><p class="title">${esc(p.subject)}</p><p class="message">${esc(p.message).replace(/\n/g, "<br>")}</p>
<span class="badge">⭐ Merci pour votre fidélité !</span></div>
<div class="divider"></div>
<div class="footer">Vous recevez cet email car vous êtes inscrit(e) au programme de fidélité <strong>${esc(p.shopName)}</strong>.<br><a href="${unsubUrl}">Se désinscrire</a></div>
</div></div></body></html>`;
}
