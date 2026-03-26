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
  const greeting = firstName ? `Bonjour ${firstName},` : "Bonjour,";

  return `<!DOCTYPE html>
<html lang="fr">
<head><meta charset="UTF-8"><style>
body{font-family:-apple-system,sans-serif;background:#fafaf8;margin:0;padding:40px 20px}
.c{max-width:560px;margin:0 auto;background:#fff;border-radius:4px;border:1px solid #e5e5e5;overflow:hidden}
.h{background:#1a1a2e;padding:28px 40px}
.b{color:#e8c547;font-size:18px;font-weight:700;letter-spacing:.05em;text-transform:uppercase;margin:0}
.cnt{padding:32px 40px}
.g{font-size:18px;font-weight:600;color:#1a1a2e;margin:0 0 16px}
.t{font-size:14px;color:#1a1a2e;font-weight:600;margin:0 0 12px}
.m{font-size:15px;line-height:24px;color:#444;margin:0 0 32px;white-space:pre-wrap}
.f{padding:24px 40px;border-top:1px solid #e5e5e5;font-size:12px;color:#999}
a{color:#666}
</style></head>
<body><div class="c">
<div class="h"><p class="b">${shopName}</p></div>
<div class="cnt">
  <p class="g">${greeting}</p>
  <p class="t">${title}</p>
  <p class="m">${message}</p>
</div>
<div class="f">
  Vous recevez cet email car vous êtes inscrit(e) au programme de fidélité ${shopName}.<br>
  <a href="${appUrl}/unsubscribe?token=unsub_${Buffer.from(`${shopId}:${email}`).toString("base64url")}">Se désinscrire</a>
</div>
</div></body></html>`;
}
