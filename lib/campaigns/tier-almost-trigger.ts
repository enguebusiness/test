import type Database from "better-sqlite3";
import { shopKey, decrypt } from "@/lib/db/crypto";
import { signOptinToken, getAppUrl } from "@/lib/utils";
import { renderTemplateBlockEmail } from "@/lib/campaigns/templateBlocks";
import { getResend } from "@/lib/email/resend-internal";

/**
 * Vérifie en temps réel si un client vient d'entrer dans la fenêtre
 * "palier presque atteint" après une mise à jour de son solde de points.
 * Envoie l'email immédiatement si les conditions sont remplies.
 *
 * À appeler (fire & forget) après chaque crédit de points :
 *   checkTierAlmost(db, shopId, customerId, newBalance).catch(console.error);
 */
export async function checkTierAlmost(
  db: Database.Database,
  shopId: string,
  customerId: string,
  newBalance: number,
): Promise<void> {
  // 1. Automation activée ?
  const config = db.prepare(`
    SELECT tier_almost_enabled, tier_almost_threshold, tier_almost_subject, tier_almost_message
    FROM automation_configs WHERE shop_id = ? LIMIT 1
  `).get(shopId) as {
    tier_almost_enabled: number;
    tier_almost_threshold: number;
    tier_almost_subject: string;
    tier_almost_message: string;
  } | undefined;

  const LOG = `[tier-almost] shop=${shopId} customer=${customerId} balance=${newBalance}`;

  if (!config?.tier_almost_enabled) { console.log(`${LOG} → skip: tier_almost_enabled=0`); return; }

  // 2. Boutique en mode points ?
  const shop = db.prepare("SELECT name, loyalty_mode FROM shops WHERE id = ? LIMIT 1")
    .get(shopId) as { name: string; loyalty_mode: string | null } | undefined;
  if (shop?.loyalty_mode !== "points") { console.log(`${LOG} → skip: loyalty_mode=${shop?.loyalty_mode}`); return; }

  // 3. Prochain palier non encore atteint
  const tiers = db.prepare(`
    SELECT id, name, points_cost FROM loyalty_rewards
    WHERE shop_id = ? AND active = 1 ORDER BY points_cost ASC
  `).all(shopId) as { id: string; name: string; points_cost: number }[];

  const nextTier = tiers.find(t => t.points_cost > newBalance);
  if (!nextTier) { console.log(`${LOG} → skip: tous les paliers atteints (tiers=${JSON.stringify(tiers.map(t => t.points_cost))})`); return; }

  const threshold = config.tier_almost_threshold ?? 20;
  const remaining = nextTier.points_cost - newBalance;

  if (remaining > threshold) { console.log(`${LOG} → skip: remaining=${remaining} > threshold=${threshold}`); return; }

  // 4. Pas déjà notifié pour CE palier
  const customer = db.prepare(`
    SELECT id, email, first_name, tier_almost_notified_level
    FROM customers WHERE id = ? AND shop_id = ? LIMIT 1
  `).get(customerId, shopId) as {
    id: string; email: string | null; first_name: string | null; tier_almost_notified_level: number;
  } | undefined;

  if (!customer) { console.log(`${LOG} → skip: customer not found`); return; }

  // 5. Client opté et non désabonné
  const optin = db.prepare("SELECT opted_in, unsubscribed_at FROM customers WHERE id = ? LIMIT 1")
    .get(customerId) as { opted_in: number; unsubscribed_at: string | null } | undefined;
  if (!optin?.opted_in || optin.unsubscribed_at) { console.log(`${LOG} → skip: opted_in=${optin?.opted_in} unsubscribed_at=${optin?.unsubscribed_at}`); return; }

  // 6. Claim atomique : UPDATE WHERE notified_level != nextTier.points_cost
  //    Si changes = 0 → un autre process a déjà pris le slot → on sort sans envoyer.
  //    Garantit qu'un seul email est envoyé même si cron et trigger sont simultanés.
  const prevLevel = customer.tier_almost_notified_level;
  const claim = db.prepare(
    "UPDATE customers SET tier_almost_notified_level = ? WHERE id = ? AND (tier_almost_notified_level IS NULL OR tier_almost_notified_level != ?)"
  ).run(nextTier.points_cost, customerId, nextTier.points_cost);
  if (claim.changes === 0) { console.log(`${LOG} → skip: déjà notifié (notified_level=${prevLevel}, nextTier=${nextTier.points_cost})`); return; }

  console.log(`${LOG} → envoi email nextTier=${nextTier.name}(${nextTier.points_cost}) remaining=${remaining}`);

  const key       = shopKey(shopId);
  const email     = customer.email     ? decrypt(customer.email, key)      : null;
  const firstName = customer.first_name ? decrypt(customer.first_name, key) ?? "" : "";
  if (!email) { console.log(`${LOG} → skip: email vide après déchiffrement`); return; }

  const appUrl     = getAppUrl();
  const from       = process.env.RESEND_FROM_EMAIL ?? "noreply@hooklab.fr";
  const shopName   = shop.name ?? "";

  const optinToken     = await signOptinToken(shopId, email, process.env.OPTIN_SECRET ?? "");
  const unsubscribeUrl = `${appUrl}/unsubscribe?token=${optinToken}`;

  const injectVars = (s: string) => s
    .replace(/\{firstName\}/g, firstName)
    .replace(/\{shopName\}/g,  shopName)
    .replace(/\{points\}/g,    String(newBalance))
    .replace(/\{remaining\}/g, String(remaining))
    .replace(/\{nextTier\}/g,  nextTier.name)
    .replace(/\{threshold\}/g, String(nextTier.points_cost));

  const subject = injectVars(
    config.tier_almost_subject ?? "{firstName}, il vous manque seulement {remaining} points pour votre prochaine récompense 🏆"
  );

  try {
    const blocksHtml = await renderTemplateBlockEmail(shopId, "tier-almost", {
      firstName, shopName, points: String(newBalance), unsubscribeUrl,
    });

    const fallback = buildFallbackHtml({
      shopName, firstName, subject,
      message: injectVars(config.tier_almost_message ?? ""),
      points: newBalance, remaining,
      nextTierName: nextTier.name, nextTierCost: nextTier.points_cost,
      unsubUrl: unsubscribeUrl,
    });

    await getResend().emails.send({
      from: `"${shopName.replace(/"/g, "'")}" <${from}>`,
      to: email,
      subject,
      html: blocksHtml ?? fallback,
    });
  } catch (err) {
    // Rollback : remettre le niveau précédent pour que le prochain cron puisse réessayer
    db.prepare("UPDATE customers SET tier_almost_notified_level = ? WHERE id = ?")
      .run(prevLevel, customerId);
    throw err;
  }
}

function buildFallbackHtml(p: {
  shopName: string; firstName: string; subject: string; message: string;
  points: number; remaining: number; nextTierName: string; nextTierCost: number; unsubUrl: string;
}) {
  const esc = (s: string) => s.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;");
  const filled = Math.min(10, Math.round((p.points / p.nextTierCost) * 10));
  const bar    = "▓".repeat(filled) + "░".repeat(10 - filled);
  return `<!DOCTYPE html><html lang="fr"><head><meta charset="UTF-8"><meta name="color-scheme" content="light"><style>:root{color-scheme:light}body{font-family:Arial,sans-serif;background:#f5f5f5;margin:0;padding:40px 20px}.wrap{max-width:560px;margin:0 auto}.card{background:#fff;border-radius:16px;overflow:hidden;box-shadow:0 2px 8px rgba(0,0,0,.08)}.header{background:#C9A84C;padding:28px 32px;text-align:center}.header h1{margin:0;font-size:22px;font-weight:900;color:#fff}.body{padding:28px 32px}.msg{font-size:14px;line-height:1.7;color:#1c1c1e;margin:0 0 20px;white-space:pre-line}.progress{background:#FBF7EC;border:1px solid #FDE68A;border-radius:10px;padding:14px 16px}.prog-bar{font-family:monospace;font-size:18px;color:#C9A84C;letter-spacing:.1em}.prog-label{font-size:12px;color:#8B6914;margin:6px 0 0}.footer{padding:16px 32px 24px;font-size:11px;color:#AEAEB2;text-align:center}a{color:#C9A84C}</style></head>
<body><div class="wrap"><div class="card">
<div class="header"><h1>🏆 ${esc(p.subject)}</h1></div>
<div class="body"><p class="msg">${esc(p.message).replace(/\n/g, "<br>")}</p>
<div class="progress"><p class="prog-bar">${bar}</p><p class="prog-label">${p.points}/${p.nextTierCost} pts · encore <strong>${p.remaining} points</strong> pour « ${esc(p.nextTierName)} »</p></div></div>
<div class="footer">Vous recevez cet email car vous êtes inscrit(e) au programme de <strong>${esc(p.shopName)}</strong>.<br><a href="${p.unsubUrl}">Se désinscrire</a></div>
</div></div></body></html>`;
}
