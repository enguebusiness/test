import { getAppUrl, signOptinToken } from "@/lib/utils";
import { NextRequest, NextResponse } from "next/server";
import { requireAdmin } from "@/lib/auth-guards";
import { getDb, allShopIds } from "@/lib/db/client";
import { shopKey, decrypt } from "@/lib/db/crypto";
import { sendPushNotification, type WebPushSubscription } from "@/lib/push";
import { getResend } from "@/lib/email/resend-internal";
import { sendSms } from "@/lib/sms/send";

/**
 * POST /api/marketing/send
 * Envoie une campagne (email et/ou push) à un segment de clients.
 * Réservé au rôle "admin" ou appelé en interne par le cron scheduled-campaigns.
 */
export async function POST(request: NextRequest) {
  try {
    const cronSecret = process.env.CRON_SECRET;
    const isCron = !!cronSecret && request.headers.get("x-cron-secret") === cronSecret;

    let shopId: string | null = null;

    if (!isCron) {
      const { error: authError, ctx } = await requireAdmin();
      if (authError) return authError;
      shopId = ctx!.shopId;
    }

    const body = await request.json();
    const { campaignId } = body as { campaignId: string; shopId?: string };

    // Pour le cron, récupérer le shopId depuis la campagne dans chaque DB connue
    if (isCron && !shopId) {
      for (const sid of allShopIds()) {
        const db = getDb(sid);
        const row = db.prepare("SELECT id FROM campaigns WHERE id = ? AND shop_id = ? LIMIT 1").get(campaignId, sid) as any;
        if (row) { shopId = sid; break; }
      }
    }

    if (!shopId) return NextResponse.json({ error: "Boutique non configurée" }, { status: 403 });

    const db  = getDb(shopId);
    const key = shopKey(shopId);

    // Récupération de la campagne (draft ou scheduled)
    const campaign = db.prepare(
      "SELECT * FROM campaigns WHERE id = ? AND shop_id = ? AND status IN ('draft','scheduled') LIMIT 1"
    ).get(campaignId, shopId) as any;

    if (!campaign) {
      return NextResponse.json({ error: "Campagne introuvable ou déjà envoyée" }, { status: 404 });
    }

    // Décoder les champs stockés dans segment_rules et offer
    let segRules: Record<string, any> = {};
    let offerData: Record<string, any> = {};
    try { segRules  = JSON.parse(campaign.segment_rules || "{}"); } catch { /* empty */ }
    try { offerData = JSON.parse(campaign.offer         || "{}"); } catch { /* empty */ }

    const channels: string[] = (() => {
      try { return JSON.parse(campaign.channels || '["email"]'); } catch { return ["email"]; }
    })();

    const channel        = channels[0] ?? "email";
    const title          = campaign.name;
    const message        = segRules.message ?? offerData.message ?? "";
    const imageUrl       = segRules.imageUrl ?? offerData.imageUrl ?? null;
    const targetTags: string[]   = segRules.targetTags          ?? [];
    const targetCustomerIds: string[] = segRules.targetCustomerIds ?? [];
    const targetCity: string | null   = segRules.targetCity         ?? null;

    const shop = db.prepare("SELECT name FROM shops WHERE id = ? LIMIT 1").get(shopId) as any;

    // ─── Déterminer les clients ciblés ────────────────────────────────────────────
    let customerIds: string[];

    if (targetCustomerIds.length > 0) {
      const rows = db.prepare(
        `SELECT id FROM customers WHERE shop_id = ? AND opted_in = 1 AND unsubscribed_at IS NULL AND id IN (${targetCustomerIds.map(() => "?").join(",")})`
      ).all(shopId, ...targetCustomerIds) as any[];
      customerIds = rows.map((c) => c.id);
    } else if (targetTags.length > 0) {
      const visitRows = db.prepare(
        "SELECT customer_id, tags FROM visits WHERE shop_id = ? AND tags IS NOT NULL LIMIT 30000"
      ).all(shopId) as any[];

      const matchingIds = new Set<string>();
      for (const v of visitRows) {
        try {
          const tags: string[] = JSON.parse(v.tags || "[]");
          if (targetTags.some(t => tags.includes(t))) matchingIds.add(v.customer_id);
        } catch { /* skip */ }
      }
      customerIds = [...matchingIds];
    } else {
      const rows = db.prepare(
        "SELECT id FROM customers WHERE shop_id = ? AND opted_in = 1 AND unsubscribed_at IS NULL LIMIT 10000"
      ).all(shopId) as any[];
      customerIds = rows.map((c) => c.id);
    }

    // ─── Filtre ville ─────────────────────────────────────────────────────────────
    if (targetCity && customerIds.length > 0) {
      const cityRows = db.prepare(
        "SELECT customer_id FROM visits WHERE shop_id = ? AND store_location = ? LIMIT 20000"
      ).all(shopId, targetCity) as any[];
      const citySet = new Set(cityRows.map((v) => v.customer_id));
      customerIds = customerIds.filter((id) => citySet.has(id));
    }

    if (customerIds.length === 0) {
      return NextResponse.json({ error: "Aucun client dans ce segment" }, { status: 400 });
    }

    let sentCount = 0;

    // ─── Canal EMAIL ─────────────────────────────────────────────────────────────
    if (channel === "email" || channel === "both") {
      const customerRows = db.prepare(
        `SELECT email, first_name FROM customers WHERE shop_id = ? AND id IN (${customerIds.map(() => "?").join(",")})`
      ).all(shopId, ...customerIds) as any[];

      const resend   = getResend();
      const from     = process.env.RESEND_FROM_EMAIL ?? "noreply@hooklab.fr";
      const openToken = Buffer.from(campaignId).toString("base64url");
      const appUrl    = getAppUrl();

      const emailResults = await Promise.allSettled(
        customerRows.map(async (raw) => {
          const email     = decrypt(raw.email, key);
          const firstName = decrypt(raw.first_name, key);
          if (!email) return null;
          const unsubToken = await signOptinToken(shopId, email, process.env.OPTIN_SECRET ?? "");
          const unsubUrl = `${appUrl}/unsubscribe?token=${unsubToken}`;
          return resend.emails.send({
            from,
            to: email,
            subject: title,
            html: buildCampaignHtml({
              shopName: shop?.name ?? "",
              firstName: firstName ?? "",
              title,
              message,
              imageUrl,
              appUrl,
              unsubUrl,
              openToken,
            }),
          });
        })
      );

      sentCount = emailResults.filter((r) => r.status === "fulfilled" && r.value !== null).length;
    }

    // ─── Canal SMS ───────────────────────────────────────────────────────────────
    if (channel === "sms") {
      const customerRows = db.prepare(
        `SELECT id, phone, first_name FROM customers WHERE shop_id = ? AND id IN (${customerIds.map(() => "?").join(",")}) AND phone IS NOT NULL`
      ).all(shopId, ...customerIds) as any[];

      const smsResults = await Promise.allSettled(
        customerRows.map((raw) => {
          const phone = decrypt(raw.phone, key);
          if (!phone) return Promise.resolve(null);
          return sendSms({
            shopId: shopId!,
            customerId: raw.id,
            to: phone,
            message,
            messageType: "marketing",
            senderName: (shop?.name ?? "Recurrence").slice(0, 11),
          });
        })
      );

      sentCount = smsResults.filter((r) => r.status === "fulfilled" && r.value !== null).length;
    }

    // ─── Canal PUSH ──────────────────────────────────────────────────────────────
    if (channel === "push" || channel === "both") {
      const staleEndpoints: string[] = [];

      const subRows = db.prepare(
        `SELECT endpoint, p256dh, auth FROM push_subscriptions WHERE shop_id = ? AND customer_id IN (${customerIds.map(() => "?").join(",")})`
      ).all(shopId, ...customerIds) as any[];

      const pushResults = await Promise.allSettled(
        subRows.map(async (sub) => {
          const pushSub: WebPushSubscription = {
            endpoint: sub.endpoint,
            keys: { p256dh: sub.p256dh, auth: sub.auth },
          };
          const ok = await sendPushNotification(pushSub, {
            title,
            body: message,
            icon: "/icons/icon-192x192.png",
            url: "/welcome",
          });
          if (!ok) staleEndpoints.push(sub.endpoint);
        })
      );

      if (staleEndpoints.length > 0) {
        const placeholders = staleEndpoints.map(() => "?").join(",");
        db.prepare(`DELETE FROM push_subscriptions WHERE endpoint IN (${placeholders})`).run(...staleEndpoints);
      }

      if (channel === "push") {
        sentCount = pushResults.filter((r) => r.status === "fulfilled").length;
      }
    }

    // ─── Marquer la campagne comme envoyée ────────────────────────────────────────
    // Persister les recipient IDs dans segment_rules pour l'endpoint /recipients
    let updatedSegRules: Record<string, any> = segRules;
    try {
      updatedSegRules = { ...segRules, recipientIds: customerIds };
    } catch { /* keep original */ }

    db.prepare(
      "UPDATE campaigns SET status = 'sent', sent_at = ?, sent_count = ?, segment_rules = ? WHERE id = ? AND shop_id = ?"
    ).run(
      new Date().toISOString(),
      sentCount,
      JSON.stringify(updatedSegRules),
      campaignId,
      shopId,
    );

    return NextResponse.json({ success: true, sentCount });
  } catch (error) {
    console.error("[POST /api/marketing/send]", error);
    return NextResponse.json({ error: "Erreur serveur" }, { status: 500 });
  }
}

function esc(s: string) {
  return s.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");
}

function buildCampaignHtml(params: {
  shopName: string;
  firstName: string;
  title: string;
  message: string;
  imageUrl: string | null;
  appUrl: string;
  unsubUrl: string;
  openToken: string;
}) {
  const { shopName, firstName, title, message, imageUrl, appUrl, unsubUrl, openToken } = params;
  const greeting = firstName ? `Bonjour ${esc(firstName)},` : "Bonjour,";
  const sName = esc(shopName);
  const t = esc(title);
  const m = esc(message).replace(/\n/g, "<br>");
  const pixelUrl = `${appUrl}/api/track/open/${openToken}`;

  const absoluteImageUrl = imageUrl
    ? (imageUrl.startsWith("http") ? imageUrl : `${appUrl}${imageUrl}`)
    : null;

  return `<!DOCTYPE html>
<html lang="fr">
<head>
<meta charset="UTF-8">
<meta name="viewport" content="width=device-width,initial-scale=1">
<style>
*{box-sizing:border-box}
body{font-family:-apple-system,BlinkMacSystemFont,'Segoe UI',Helvetica,Arial,sans-serif;background:#F2F2F7;margin:0;padding:40px 20px}
.wrap{max-width:560px;margin:0 auto}
.card{background:#ffffff;border-radius:20px;overflow:hidden;box-shadow:0 4px 24px rgba(0,0,0,.08)}
.header{background:#5865F2;padding:28px 40px 24px}
.shop-label{color:rgba(255,255,255,.6);font-size:11px;font-weight:600;letter-spacing:.1em;text-transform:uppercase;margin:0 0 8px}
.logo-row{display:flex;align-items:center;gap:10px}
.dot{width:9px;height:9px;background:#fff;border-radius:50%}
.shop-name{color:#ffffff;font-size:20px;font-weight:800;margin:0;letter-spacing:-.02em}
.campaign-img{width:100%;display:block;border-bottom:1px solid #F2F2F7}
.body{padding:36px 40px 8px}
.greeting{font-size:15px;color:#8E8E93;margin:0 0 20px}
.title{font-size:22px;font-weight:800;color:#1C1C1E;margin:0 0 14px;letter-spacing:-.02em;line-height:1.3}
.message{font-size:15px;line-height:27px;color:#48484A;margin:0;white-space:pre-wrap}
.divider{height:1px;background:#F2F2F7;margin:32px 40px 0}
.footer{padding:20px 40px 28px;font-size:12px;color:#AEAEB2;line-height:1.7}
a{color:#5865F2;text-decoration:none}
@media(max-width:600px){.body,.footer,.divider{padding-left:24px;padding-right:24px}.header{padding-left:24px;padding-right:24px}}
</style>
</head>
<body>
<div class="wrap"><div class="card">
  <div class="header">
    <div class="logo-row"><div class="dot"></div><p class="shop-name">${sName}</p></div>
  </div>
  ${absoluteImageUrl ? `<img src="${absoluteImageUrl}" alt="" class="campaign-img" style="max-height:300px;object-fit:cover;">` : ""}
  <div class="body">
    <p class="greeting">${greeting}</p>
    <p class="title">${t}</p>
    <p class="message">${m}</p>
  </div>
  <div class="divider"></div>
  <div class="footer">
    Vous recevez cet email car vous êtes inscrit(e) au programme de fidélité <strong>${sName}</strong>.<br>
    <a href="${unsubUrl}">Se désinscrire</a>
  </div>
</div></div>
<img src="${pixelUrl}" width="1" height="1" style="display:none;border:0" alt="">
</body></html>`;
}
