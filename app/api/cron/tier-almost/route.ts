import { getAppUrl, signOptinToken } from "@/lib/utils";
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
 * GET /api/cron/tier-almost
 * Déclenché quand un client est à moins de `threshold` points du palier suivant.
 * Déclencheur : effet de proximité au but (Goal Gradient Effect).
 * Ne renvoie pas si le client est déjà notifié pour ce palier.
 */
export async function GET(request: import("next/server").NextRequest) {
  const cronSecret = process.env.CRON_SECRET;
  const incoming   = request.headers.get("x-cron-secret") ?? "";
  if (!cronSecret || !timingSafeCompare(cronSecret, incoming)) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const resend  = getResend();
  const from    = process.env.RESEND_FROM_EMAIL ?? "noreply@hooklab.fr";
  const appUrl  = getAppUrl();
  let sent = 0;
  const errors: string[] = [];
  const skipped: string[] = [];

  const shopIds = allShopIds();

  for (const shopId of shopIds) {
    try {
      const db  = getDb(shopId);
      const key = shopKey(shopId);

      // Vérifier que l'automation est activée et que la boutique est en mode points
      const config = db.prepare(`
        SELECT tier_almost_enabled, tier_almost_threshold,
               tier_almost_subject, tier_almost_message
        FROM automation_configs WHERE shop_id = ? LIMIT 1
      `).get(shopId) as {
        tier_almost_enabled: number;
        tier_almost_threshold: number;
        tier_almost_subject: string;
        tier_almost_message: string;
      } | undefined;

      if (!config?.tier_almost_enabled) { skipped.push(`${shopId}: tier_almost_enabled=0`); continue; }

      const shop = db.prepare("SELECT name, loyalty_mode FROM shops WHERE id = ? LIMIT 1").get(shopId) as { name: string; loyalty_mode: string | null } | undefined;
      if (shop?.loyalty_mode !== "points") { skipped.push(`${shopId}: loyalty_mode=${shop?.loyalty_mode}`); continue; }

      const shopName = shop.name ?? "";
      const threshold = config.tier_almost_threshold ?? 20;

      // Récupérer tous les paliers actifs triés par coût croissant
      const tiers = db.prepare(`
        SELECT id, name, points_cost
        FROM loyalty_rewards
        WHERE shop_id = ? AND active = 1
        ORDER BY points_cost ASC
      `).all(shopId) as { id: string; name: string; points_cost: number }[];

      if (!tiers.length) continue;

      // Clients éligibles : optés, avec des points, pas désabonnés
      const customers = db.prepare(`
        SELECT id, email, first_name, points_balance, tier_almost_notified_level
        FROM customers
        WHERE shop_id = ? AND opted_in = 1 AND unsubscribed_at IS NULL
          AND points_balance > 0
      `).all(shopId) as {
        id: string; email: string | null; first_name: string | null;
        points_balance: number; tier_almost_notified_level: number;
      }[];

      for (const customer of customers) {
        // Trouver le prochain palier non encore atteint
        const nextTier = tiers.find(t => t.points_cost > customer.points_balance);
        if (!nextTier) continue; // Tous les paliers atteints

        const remaining = nextTier.points_cost - customer.points_balance;

        // Déclencher seulement si on est dans la fenêtre `threshold` points
        if (remaining > threshold) continue;

        // Claim atomique : un seul process peut prendre le slot (cron OU trigger temps réel)
        const prevLevel = customer.tier_almost_notified_level;
        const claim = db.prepare(
          "UPDATE customers SET tier_almost_notified_level = ? WHERE id = ? AND (tier_almost_notified_level IS NULL OR tier_almost_notified_level != ?)"
        ).run(nextTier.points_cost, customer.id, nextTier.points_cost);
        if (claim.changes === 0) continue; // Déjà notifié (ou pris par le trigger temps réel)

        const email = customer.email ? decrypt(customer.email, key) : null;
        if (!email) continue;

        const firstName = customer.first_name ? decrypt(customer.first_name, key) ?? "" : "";

        const injectVars = (s: string) => s
          .replace(/{firstName}/g,  firstName)
          .replace(/{shopName}/g,   shopName)
          .replace(/{points}/g,     String(customer.points_balance))
          .replace(/{remaining}/g,  String(remaining))
          .replace(/{nextTier}/g,   nextTier.name)
          .replace(/{threshold}/g,  String(nextTier.points_cost));

        const subject  = injectVars(config.tier_almost_subject);
        const unsubToken = await signOptinToken(shopId, email, process.env.OPTIN_SECRET ?? "");
        const unsubUrl = `${appUrl}/unsubscribe?token=${unsubToken}`;

        try {
          const blocksHtml = await renderTemplateBlockEmail(shopId, "tier-almost", {
            firstName, shopName, points: String(customer.points_balance), unsubscribeUrl: unsubUrl,
          });
          await resend.emails.send({
            from, to: email, subject,
            html: blocksHtml ?? buildFallbackHtml({ shopName, firstName, subject, message: injectVars(config.tier_almost_message), points: customer.points_balance, remaining, nextTierName: nextTier.name, nextTierCost: nextTier.points_cost, unsubUrl }),
          });
          sent++;
        } catch (err) {
          // Rollback : remettre le niveau précédent pour que le prochain cron puisse réessayer
          db.prepare("UPDATE customers SET tier_almost_notified_level = ? WHERE id = ?")
            .run(prevLevel, customer.id);
          const msg = `customer ${customer.id}: ${err}`;
          console.error(`[cron/tier-almost] shopId=${shopId}`, msg);
          errors.push(msg);
        }
      }
    } catch (err) {
      const msg = `shop ${shopId}: ${err}`;
      console.error(`[cron/tier-almost]`, msg);
      errors.push(msg);
    }
  }

  return NextResponse.json({ sent, errors: errors.length ? errors : undefined, skipped: skipped.length ? skipped : undefined });
}

function buildFallbackHtml(p: { shopName: string; firstName: string; subject: string; message: string; points: number; remaining: number; nextTierName: string; nextTierCost: number; unsubUrl: string }) {
  const esc = (s: string) => s.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;");
  const unsubUrl = p.unsubUrl;
  const filled = Math.min(10, Math.round((p.points / p.nextTierCost) * 10));
  const bar    = "▓".repeat(filled) + "░".repeat(10 - filled);
  return `<!DOCTYPE html><html lang="fr"><head><meta charset="UTF-8"><meta name="color-scheme" content="light"><meta name="supported-color-schemes" content="light"><style>:root{color-scheme:light}body{font-family:Arial,sans-serif;background:#f5f5f5;margin:0;padding:40px 20px;color-scheme:light}.wrap{max-width:560px;margin:0 auto}.card{background:#fff;border-radius:16px;overflow:hidden;box-shadow:0 2px 8px rgba(0,0,0,.08)}.header{background:#C9A84C;padding:28px 32px;text-align:center}.header p{margin:0;font-size:11px;font-weight:700;color:rgba(0,0,0,.5);letter-spacing:.1em;text-transform:uppercase}.header h1{margin:8px 0 0;font-size:24px;font-weight:900;color:#fff;line-height:1.2}.body{padding:28px 32px}.msg{font-size:14px;line-height:1.7;color:#1c1c1e;margin:0 0 20px;white-space:pre-line}.progress{background:#FBF7EC;border:1px solid #FDE68A;border-radius:10px;padding:14px 16px;margin:0 0 16px}.prog-bar{font-family:monospace;font-size:18px;color:#C9A84C;letter-spacing:.1em}.prog-label{font-size:12px;color:#8B6914;margin:6px 0 0}.footer{padding:16px 32px 24px;font-size:11px;color:#AEAEB2;text-align:center}a{color:#C9A84C}</style></head>
<body><div class="wrap"><div class="card">
<div class="header"><p>Programme fidélité · ${esc(p.shopName)}</p><h1>🏆 ${esc(p.subject)}</h1></div>
<div class="body"><p class="msg">${esc(p.message).replace(/\n/g, "<br>")}</p>
<div class="progress"><p class="prog-bar">${bar}</p><p class="prog-label">${p.points}/${p.nextTierCost} pts · encore <strong>${p.remaining} points</strong> pour « ${esc(p.nextTierName)} »</p></div></div>
<div class="footer">Vous recevez cet email car vous êtes inscrit(e) au programme de fidélité <strong>${esc(p.shopName)}</strong>.<br><a href="${p.unsubUrl}">Se désinscrire</a></div>
</div></div></body></html>`;
}
