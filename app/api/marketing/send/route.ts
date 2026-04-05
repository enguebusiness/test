import { NextRequest, NextResponse } from "next/server";
import { getSupabaseServerClient, getShopId } from "@/lib/supabase/server";
import { getSupabaseAdminClient } from "@/lib/supabase/admin";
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
      const supabase = await getSupabaseServerClient();
      const { data: { user } } = await supabase.auth.getUser();
      if (!user) return NextResponse.json({ error: "Non authentifié" }, { status: 401 });
      if (user.app_metadata?.role !== "admin") {
        return NextResponse.json({ error: "Accès réservé à l'admin" }, { status: 403 });
      }
      shopId = await getShopId();
    }

    const body = await request.json();
    const { campaignId } = body as { campaignId: string; shopId?: string };

    const admin = getSupabaseAdminClient();

    // For cron, get shopId from the campaign itself
    if (isCron && !shopId) {
      const { data: row } = await admin.from("campaigns").select("shop_id").eq("id", campaignId).single();
      shopId = (row as any)?.shop_id ?? null;
    }

    if (!shopId) return NextResponse.json({ error: "Boutique non configurée" }, { status: 403 });

    // Récupération de la campagne (draft ou scheduled)
    const { data: campaign } = await admin
      .from("campaigns")
      .select("*")
      .eq("id", campaignId)
      .eq("shop_id", shopId)
      .in("status", ["draft", "scheduled"])
      .single();

    if (!campaign) {
      return NextResponse.json({ error: "Campagne introuvable ou déjà envoyée" }, { status: 404 });
    }

    const c = campaign as typeof campaign & {
      target_customer_ids: string[] | null;
      target_city: string | null;
      image_url: string | null;
    };

    const { data: shop } = await admin.from("shops").select("name, admin_email").eq("id", shopId).single();

    // ─── Déterminer les clients ciblés ────────────────────────────────────────
    let customerIds: string[];

    if (c.target_customer_ids && c.target_customer_ids.length > 0) {
      const { data: customers } = await admin
        .from("customers")
        .select("id")
        .eq("shop_id", shopId)
        .eq("opted_in", true)
        .is("unsubscribed_at", null)
        .in("id", c.target_customer_ids);
      customerIds = customers?.map((c) => c.id) ?? [];
    } else if (campaign.target_tags && campaign.target_tags.length > 0) {
      const { data: visits } = await admin
        .from("visits")
        .select("customer_id")
        .eq("shop_id", shopId)
        .overlaps("tags", campaign.target_tags)
        .limit(30000);
      customerIds = [...new Set(visits?.map((v) => v.customer_id) ?? [])];
    } else {
      const { data: customers } = await admin
        .from("customers")
        .select("id")
        .eq("shop_id", shopId)
        .eq("opted_in", true)
        .is("unsubscribed_at", null)
        .limit(10000);
      customerIds = customers?.map((c) => c.id) ?? [];
    }

    // ─── Filtre ville ─────────────────────────────────────────────────────────
    if (c.target_city && customerIds.length > 0) {
      const { data: cityVisits } = await admin
        .from("visits")
        .select("customer_id")
        .eq("shop_id", shopId)
        .eq("store_location", c.target_city)
        .limit(20000);
      const citySet = new Set((cityVisits ?? []).map((v) => v.customer_id));
      customerIds = customerIds.filter((id) => citySet.has(id));
    }

    if (customerIds.length === 0) {
      return NextResponse.json({ error: "Aucun client dans ce segment" }, { status: 400 });
    }

    let sentCount = 0;

    // ─── Canal EMAIL ─────────────────────────────────────────────────────────
    if (campaign.channel === "email" || campaign.channel === "both") {
      const { data: customers } = await admin
        .from("customers")
        .select("email, first_name")
        .in("id", customerIds);

      const resend = getResend();
      const from = process.env.RESEND_FROM_EMAIL ?? "noreply@hooklab.fr";
      const appUrl = process.env.NEXT_PUBLIC_APP_URL ?? "";

      // Open tracking token = base64url(campaignId)
      const openToken = Buffer.from(campaignId).toString("base64url");

      const emailResults = await Promise.allSettled(
        (customers ?? []).map((customer) =>
          resend.emails.send({
            from,
            to: customer.email,
            subject: campaign.title,
            html: buildCampaignHtml({
              shopName: shop?.name ?? "",
              firstName: customer.first_name ?? "",
              title: campaign.title,
              message: campaign.message,
              imageUrl: c.image_url ?? null,
              appUrl,
              email: customer.email,
              shopId,
              openToken,
            }),
          })
        )
      );

      sentCount = emailResults.filter((r) => r.status === "fulfilled").length;
    }

    // ─── Canal SMS ───────────────────────────────────────────────────────────
    if (campaign.channel === "sms") {
      const { data: customers } = await (admin as any)
        .from("customers")
        .select("id, phone_normalized, first_name")
        .in("id", customerIds)
        .not("phone_normalized", "is", null);

      const smsResults = await Promise.allSettled(
        (customers ?? [])
          .filter((cu: any) => cu.phone_normalized)
          .map((cu: any) =>
            sendSms({
              shopId: shopId!,
              customerId: cu.id,
              to: (cu as any).phone_normalized as string,
              message: campaign.message,
              messageType: "marketing",
              senderName: (shop?.name ?? "Recurrence").slice(0, 11),
            })
          )
      );

      sentCount = smsResults.filter((r) => r.status === "fulfilled").length;
    }

    // ─── Canal PUSH ──────────────────────────────────────────────────────────
    if (campaign.channel === "push" || campaign.channel === "both") {
      const { data: subscriptions } = await admin
        .from("push_subscriptions")
        .select("*")
        .in("customer_id", customerIds)
        .eq("shop_id", shopId);

      const staleEndpoints: string[] = [];

      const pushResults = await Promise.allSettled(
        (subscriptions ?? []).map(async (sub) => {
          const pushSub: WebPushSubscription = {
            endpoint: sub.endpoint,
            keys: { p256dh: sub.p256dh, auth: sub.auth },
          };
          const ok = await sendPushNotification(pushSub, {
            title: campaign.title,
            body: campaign.message,
            icon: "/icons/icon-192x192.png",
            url: "/welcome",
          });
          if (!ok) staleEndpoints.push(sub.endpoint);
        })
      );

      if (staleEndpoints.length > 0) {
        await admin.from("push_subscriptions").delete().in("endpoint", staleEndpoints);
      }

      if (campaign.channel === "push") {
        sentCount = pushResults.filter((r) => r.status === "fulfilled").length;
      }
    }

    // ─── Marquer la campagne comme envoyée ────────────────────────────────────
    await (admin as any)
      .from("campaigns")
      .update({
        status: "sent",
        sent_at: new Date().toISOString(),
        sent_count: sentCount,
        recipient_ids: customerIds,
      })
      .eq("id", campaignId);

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
  email: string;
  shopId: string;
  openToken: string;
}) {
  const { shopName, firstName, title, message, imageUrl, appUrl, email, shopId, openToken } = params;
  const greeting = firstName ? `Bonjour ${esc(firstName)},` : "Bonjour,";
  const sName = esc(shopName);
  const t = esc(title);
  const m = esc(message).replace(/\n/g, "<br>");
  const unsubUrl = `${appUrl}/unsubscribe?token=unsub_${Buffer.from(`${shopId}:${email}`).toString("base64url")}`;
  const pixelUrl = `${appUrl}/api/track/open/${openToken}`;

  // Convert relative image URL to absolute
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
