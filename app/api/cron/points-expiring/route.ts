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
 * GET /api/cron/points-expiring
 * Alerte les clients dont les points vont expirer dans `warning_days` jours.
 *
 * Logique d'expiration : les points expirent après une période d'inactivité
 * définie par le shop (`points_expiry_days`). Si ce champ n'est pas défini,
 * on utilise 365 jours par défaut.
 *
 * Déclencheur : aversion à la perte — perdre des points acquis est vécu
 * 2× plus intensément que le gain équivalent (Kahneman).
 */
export async function GET(request: import("next/server").NextRequest) {
  const cronSecret = process.env.CRON_SECRET;
  const incoming   = request.headers.get("x-cron-secret") ?? "";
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
        SELECT points_expiring_enabled, points_expiring_warning_days,
               points_expiring_subject, points_expiring_message
        FROM automation_configs WHERE shop_id = ? LIMIT 1
      `).get(shopId) as {
        points_expiring_enabled: number;
        points_expiring_warning_days: number;
        points_expiring_subject: string;
        points_expiring_message: string;
      } | undefined;

      if (!config?.points_expiring_enabled) continue;

      const shop = db.prepare("SELECT name, loyalty_mode, theme FROM shops WHERE id = ? LIMIT 1").get(shopId) as { name: string; loyalty_mode: string | null; theme: string | null } | undefined;
      if (shop?.loyalty_mode !== "points") continue;

      const shopName    = shop.name ?? "";
      const warningDays = config.points_expiring_warning_days ?? 30;

      // Lire points_expiry_days et points_expiry_mode depuis le thème de la boutique
      let pointsExpiryDays = 365;
      let pointsExpiryMode = "inactivity";
      try {
        const theme = shop.theme ? JSON.parse(shop.theme) as Record<string, unknown> : null;
        if (theme?.points_expiry_days)  pointsExpiryDays = Number(theme.points_expiry_days);
        if (theme?.points_expiry_mode)  pointsExpiryMode = String(theme.points_expiry_mode);
        // Si mode "jamais" → on ne notifie pas
        if (!theme?.points_expiry_mode || theme.points_expiry_mode === "") continue;
      } catch { /* ignore */ }

      let customers: { id: string; email: string | null; first_name: string | null; points_balance: number; last_visit_at: string | null; points_expiring_sent_at: string | null }[] = [];

      if (pointsExpiryMode === "fixed_january") {
        // Points expirent le 1er janvier — alerter quand on est à `warningDays` jours du 1er jan
        const now       = new Date();
        const nextJan1  = new Date(now.getFullYear() + 1, 0, 1);
        const daysToJan = Math.round((nextJan1.getTime() - now.getTime()) / 864e5);
        if (daysToJan > warningDays + 1 || daysToJan < warningDays - 1) continue; // pas dans la fenêtre
        // Tous les clients avec des points non encore alertés cette année
        const thisYear = new Date(now.getFullYear(), 0, 1).toISOString();
        customers = db.prepare(`
          SELECT id, email, first_name, points_balance, last_visit_at, points_expiring_sent_at
          FROM customers
          WHERE shop_id = ? AND opted_in = 1 AND unsubscribed_at IS NULL
            AND points_balance > 0
            AND (points_expiring_sent_at IS NULL OR points_expiring_sent_at < ?)
        `).all(shopId, thisYear) as typeof customers;
      } else {
        // Mode inactivité : clients dont les points vont expirer dans `warningDays` jours
        // last_visit_at + pointsExpiryDays ≈ aujourd'hui + warningDays
        const windowMs        = 20 * 3600 * 1000; // ±20h
        const targetLastVisit = Date.now() - (pointsExpiryDays - warningDays) * 864e5;
        const windowStart     = new Date(targetLastVisit - windowMs).toISOString();
        const windowEnd       = new Date(targetLastVisit + windowMs).toISOString();
        customers = db.prepare(`
          SELECT id, email, first_name, points_balance, last_visit_at, points_expiring_sent_at
          FROM customers
          WHERE shop_id = ? AND opted_in = 1 AND unsubscribed_at IS NULL
            AND points_balance > 0
            AND last_visit_at BETWEEN ? AND ?
            AND points_expiring_sent_at IS NULL
        `).all(shopId, windowStart, windowEnd) as typeof customers;
      }

      for (const customer of customers) {
        const email = customer.email ? decrypt(customer.email, key) : null;
        if (!email) continue;

        const firstName   = customer.first_name ? decrypt(customer.first_name, key) ?? "" : "";
        const expiryDate  = new Date(Date.now() + warningDays * 864e5).toLocaleDateString("fr-FR", { day: "numeric", month: "long" });

        const injectVars = (s: string) => s
          .replace(/{firstName}/g,  firstName)
          .replace(/{shopName}/g,   shopName)
          .replace(/{points}/g,     String(customer.points_balance))
          .replace(/{days}/g,       String(warningDays))
          .replace(/{expiryDate}/g, expiryDate);

        const subject  = injectVars(config.points_expiring_subject);
        const unsubUrl = `${appUrl}/unsubscribe?token=unsub_${Buffer.from(`${shopId}:${email}`).toString("base64url")}`;

        try {
          const blocksHtml = await renderTemplateBlockEmail(shopId, "points-expiring", {
            firstName, shopName, points: String(customer.points_balance), unsubscribeUrl: unsubUrl,
          });
          await resend.emails.send({
            from, to: email, subject,
            html: blocksHtml ?? buildFallbackHtml({ shopName, firstName, subject, message: injectVars(config.points_expiring_message), points: customer.points_balance, days: warningDays, expiryDate, appUrl, email, shopId }),
          });
          db.prepare("UPDATE customers SET points_expiring_sent_at = ? WHERE id = ?")
            .run(new Date().toISOString(), customer.id);
          sent++;
        } catch (err) {
          console.error(`[cron/points-expiring] shopId=${shopId} customerId=${customer.id}:`, err);
        }
      }
    } catch (err) {
      console.error(`[cron/points-expiring] shopId=${shopId}:`, err);
    }
  }

  return NextResponse.json({ sent });
}

function buildFallbackHtml(p: { shopName: string; firstName: string; subject: string; message: string; points: number; days: number; expiryDate: string; appUrl: string; email: string; shopId: string }) {
  const esc = (s: string) => s.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;");
  const unsubUrl = `${p.appUrl}/unsubscribe?token=unsub_${Buffer.from(`${p.shopId}:${p.email}`).toString("base64url")}`;
  return `<!DOCTYPE html><html lang="fr"><head><meta charset="UTF-8"><meta name="color-scheme" content="light"><meta name="supported-color-schemes" content="light"><style>:root{color-scheme:light}body{font-family:Arial,sans-serif;background:#f5f5f5;margin:0;padding:40px 20px;color-scheme:light}.wrap{max-width:560px;margin:0 auto}.card{background:#fff;border-radius:16px;overflow:hidden;box-shadow:0 2px 8px rgba(0,0,0,.08)}.header{background:#DC2626;padding:28px 32px;text-align:center}.header p{margin:0;font-size:11px;font-weight:700;color:rgba(255,255,255,.7);letter-spacing:.1em;text-transform:uppercase}.header h1{margin:8px 0 0;font-size:24px;font-weight:900;color:#fff;line-height:1.2}.body{padding:28px 32px}.msg{font-size:14px;line-height:1.7;color:#1c1c1e;margin:0 0 16px;white-space:pre-line}.alert{background:#FEF2F2;border:1px solid #FECACA;border-radius:10px;padding:14px 16px;margin:0 0 16px;text-align:center}.alert-pts{font-size:28px;font-weight:900;color:#DC2626}.alert-label{font-size:12px;color:#991B1B;margin:4px 0 0}.footer{padding:16px 32px 24px;font-size:11px;color:#AEAEB2;text-align:center}a{color:#DC2626}</style></head>
<body><div class="wrap"><div class="card">
<div class="header"><p>⚠️ Points expirent bientôt · ${esc(p.shopName)}</p><h1>${esc(p.subject)}</h1></div>
<div class="body"><p class="msg">${esc(p.message).replace(/\n/g, "<br>")}</p>
<div class="alert"><p class="alert-pts">${p.points} points</p><p class="alert-label">À utiliser avant le ${esc(p.expiryDate)} · Boutique ${esc(p.shopName)}</p></div>
<p style="font-size:13px;color:#8E8E93;margin:0">Ces points disparaîtront définitivement passé cette date. Venez nous rendre visite pour les utiliser !</p></div>
<div class="footer">Vous recevez cet email car vous êtes inscrit(e) au programme de fidélité <strong>${esc(p.shopName)}</strong>.<br><a href="${unsubUrl}">Se désinscrire</a></div>
</div></div></body></html>`;
}
