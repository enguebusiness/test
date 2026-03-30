import { NextRequest, NextResponse } from "next/server";
import { getSupabaseServerClient, getShopId } from "@/lib/supabase/server";
import { getSupabaseAdminClient } from "@/lib/supabase/admin";
import { sendPushNotification, type WebPushSubscription } from "@/lib/push";
import { getResend } from "@/lib/email/resend-internal";

/**
 * POST /api/marketing/send
 * Envoie une campagne (email et/ou push) à un segment de clients.
 * Réservé au rôle "admin".
 */
export async function POST(request: NextRequest) {
  try {
    const supabase = await getSupabaseServerClient();
    const { data: { user } } = await supabase.auth.getUser();

    if (!user) return NextResponse.json({ error: "Non authentifié" }, { status: 401 });

    const role = user.app_metadata?.role;
    if (role !== "admin") {
      return NextResponse.json({ error: "Accès réservé à l'admin" }, { status: 403 });
    }

    const shopId = await getShopId();
    if (!shopId) return NextResponse.json({ error: "Boutique non configurée" }, { status: 403 });

    const body = await request.json();
    const { campaignId } = body as { campaignId: string };

    const admin = getSupabaseAdminClient();

    // Récupération de la campagne
    const { data: campaign } = await admin
      .from("campaigns")
      .select("*")
      .eq("id", campaignId)
      .eq("shop_id", shopId)
      .eq("status", "draft")
      .single();

    if (!campaign) {
      return NextResponse.json({ error: "Campagne introuvable ou déjà envoyée" }, { status: 404 });
    }

    const c = campaign as typeof campaign & { target_customer_ids: string[] | null };

    const { data: shop } = await admin.from("shops").select("name, admin_email").eq("id", shopId).single();

    // ─── Déterminer les clients ciblés ────────────────────────────────────────
    let customerIds: string[];

    if (c.target_customer_ids && c.target_customer_ids.length > 0) {
      // Sélection individuelle — filtrer quand même les désinscrits
      const { data: customers } = await admin
        .from("customers")
        .select("id")
        .eq("shop_id", shopId)
        .eq("opted_in", true)
        .is("unsubscribed_at", null)
        .in("id", c.target_customer_ids);

      customerIds = customers?.map((c) => c.id) ?? [];
    } else if (campaign.target_tags && campaign.target_tags.length > 0) {
      // Clients ayant au moins une visite avec l'un des tags ciblés
      const { data: visits } = await admin
        .from("visits")
        .select("customer_id")
        .eq("shop_id", shopId)
        .overlaps("tags", campaign.target_tags)
        .limit(30000);

      customerIds = [...new Set(visits?.map((v) => v.customer_id) ?? [])];
    } else {
      // Tous les clients optés et non désinscrits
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
    const targetCity = (campaign as typeof campaign & { target_city: string | null }).target_city;
    if (targetCity && customerIds.length > 0) {
      const { data: cityVisits } = await admin
        .from("visits")
        .select("customer_id")
        .eq("shop_id", shopId)
        .eq("store_location", targetCity)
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

      const emailResults = await Promise.allSettled(
        (customers ?? []).map((c) =>
          resend.emails.send({
            from,
            to: c.email,
            subject: campaign.title,
            html: buildCampaignHtml({
              shopName: shop?.name ?? "",
              firstName: c.first_name ?? "",
              title: campaign.title,
              message: campaign.message,
              appUrl: process.env.NEXT_PUBLIC_APP_URL ?? "",
              email: c.email,
              shopId,
            }),
          })
        )
      );

      sentCount = emailResults.filter((r) => r.status === "fulfilled").length;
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

      // Nettoyer les subscriptions expirées
      if (staleEndpoints.length > 0) {
        await admin
          .from("push_subscriptions")
          .delete()
          .in("endpoint", staleEndpoints);
      }

      if (campaign.channel === "push") {
        sentCount = pushResults.filter((r) => r.status === "fulfilled").length;
      }
    }

    // ─── Marquer la campagne comme envoyée ────────────────────────────────────
    await admin
      .from("campaigns")
      .update({ status: "sent", sent_at: new Date().toISOString(), sent_count: sentCount })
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
  appUrl: string;
  email: string;
  shopId: string;
}) {
  const { shopName, firstName, title, message, appUrl, email, shopId } = params;
  const greeting = firstName ? `Bonjour ${esc(firstName)},` : "Bonjour,";
  const sName = esc(shopName);
  const t = esc(title);
  const m = esc(message).replace(/\n/g, "<br>");
  const unsubUrl = `${appUrl}/unsubscribe?token=unsub_${Buffer.from(`${shopId}:${email}`).toString("base64url")}`;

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
    <p class="shop-label">Programme fidélité</p>
    <div class="logo-row"><div class="dot"></div><p class="shop-name">${sName}</p></div>
  </div>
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
</body></html>`;
}
