import { NextRequest, NextResponse } from "next/server";
import { getDb } from "@/lib/db/client";
import { shopKey, decrypt } from "@/lib/db/crypto";
import { getStripeForShop } from "@/lib/stripe";
import { sendAppointmentConfirmEmail } from "@/lib/email/resend";

// Désactive le body parsing automatique de Next.js (Stripe a besoin du raw body)
export const config = { api: { bodyParser: false } };

function fmtDate(iso: string) {
  return new Date(iso).toLocaleDateString("fr-FR", { weekday: "long", day: "numeric", month: "long", timeZone: "Europe/Paris" });
}
function fmtTime(iso: string) {
  return new Date(iso).toLocaleTimeString("fr-FR", { hour: "2-digit", minute: "2-digit", timeZone: "Europe/Paris" });
}
function fmtDuration(s: string, e: string) {
  const min = Math.round((new Date(e).getTime() - new Date(s).getTime()) / 60000);
  const h = Math.floor(min / 60); const m = min % 60;
  return h > 0 ? (m > 0 ? `${h}h${String(m).padStart(2,"0")}` : `${h}h`) : `${m} min`;
}

export async function POST(request: NextRequest) {
  const rawBody   = await request.text();
  const sigHeader = request.headers.get("stripe-signature") ?? "";

  const webhookSecret = process.env.STRIPE_WEBHOOK_SECRET;
  if (!webhookSecret) {
    return NextResponse.json({ error: "Webhook non configuré" }, { status: 500 });
  }

  const { default: Stripe } = await import("stripe");
  const stripeGlobal = new Stripe(process.env.STRIPE_SECRET_KEY ?? "", { apiVersion: "2026-03-25.dahlia" });

  let event: import("stripe").Stripe.Event;
  try {
    event = stripeGlobal.webhooks.constructEvent(rawBody, sigHeader, webhookSecret);
  } catch (err) {
    console.error("[stripe/webhook] Signature invalide:", err);
    return NextResponse.json({ error: "Invalid signature" }, { status: 400 });
  }

  // ─── checkout.session.completed → confirmer le RDV ────────────────────────
  if (event.type === "checkout.session.completed") {
    const session = event.data.object as import("stripe").Stripe.Checkout.Session;
    const meta    = session.metadata ?? {};
    const apptId  = meta.appointmentId;
    const shopId  = meta.shopId;

    if (!apptId || !shopId) return NextResponse.json({ ok: true });

    const db  = getDb(shopId);
    const key = shopKey(shopId);

    // Confirmer le rendez-vous
    db.prepare("UPDATE appointments SET status = 'scheduled', payment_status = 'paid' WHERE id = ?")
      .run(apptId);

    const appt = db.prepare(`
      SELECT a.*, c.id as cid, c.first_name as c_first_name, c.last_name as c_last_name, c.email as c_email,
             p.id as pid, p.name as p_name
      FROM appointments a
      LEFT JOIN customers c ON c.id = a.customer_id
      LEFT JOIN pets p ON p.id = a.pet_id
      WHERE a.id = ?
    `).get(apptId) as any;

    if (!appt) return NextResponse.json({ ok: true });

    const customerFirstName = appt.c_first_name ? decrypt(appt.c_first_name, key) : null;
    const customerEmail     = appt.c_email      ? decrypt(appt.c_email, key)      : session.customer_email;

    // Créer le pet si petName fourni et pas encore lié
    let petId: string | null = appt.pet_id ?? null;
    if (!petId && meta.petName?.trim() && appt.customer_id) {
      const petName = meta.petName.trim();
      const existing = db.prepare(
        "SELECT id FROM pets WHERE shop_id = ? AND customer_id = ? AND name LIKE ? COLLATE NOCASE LIMIT 1"
      ).get(shopId, appt.customer_id, petName) as { id: string } | undefined;

      if (existing) {
        petId = existing.id;
      } else {
        const newId = require("crypto").randomUUID().replace(/-/g, "");
        db.prepare("INSERT INTO pets (id, shop_id, customer_id, name) VALUES (?, ?, ?, ?)")
          .run(newId, shopId, appt.customer_id, petName);
        petId = newId;
      }
      if (petId) {
        db.prepare("UPDATE appointments SET pet_id = ? WHERE id = ?").run(petId, apptId);
      }
    }

    // Envoyer l'email de confirmation
    if (customerEmail) {
      const shopRow = db.prepare(
        "SELECT name, address, email_header_bg_color, email_header_logo_url, email_header_banner_url FROM shops WHERE id = ?"
      ).get(shopId) as any;

      sendAppointmentConfirmEmail({
        to:            customerEmail,
        firstName:     customerFirstName ?? meta.firstName ?? "",
        shopName:      shopRow?.name ?? "",
        petName:       appt.p_name ?? meta.petName ?? null,
        service:       meta.service ?? null,
        dateLabel:     `${fmtDate(meta.startsAt)} à ${fmtTime(meta.startsAt)}`,
        durationLabel: fmtDuration(meta.startsAt, meta.endsAt),
        shopAddress:   shopRow?.address ?? null,
        modificationToken: meta.modificationToken || undefined,
        shopSlug:      meta.shopSlug || undefined,
        headerBgColor:   shopRow?.email_header_bg_color   ?? null,
        headerLogoUrl:   shopRow?.email_header_logo_url   ?? null,
        headerBannerUrl: shopRow?.email_header_banner_url ?? null,
      }).catch(console.error);
    }
  }

  // ─── checkout.session.expired → annuler le RDV pending ───────────────────
  if (event.type === "checkout.session.expired") {
    const session = event.data.object as import("stripe").Stripe.Checkout.Session;
    const apptId  = session.metadata?.appointmentId;
    const shopId  = session.metadata?.shopId;
    if (apptId && shopId) {
      const db = getDb(shopId);
      db.prepare(
        "UPDATE appointments SET status = 'cancelled', payment_status = 'free' WHERE id = ? AND status = 'pending_payment'"
      ).run(apptId);
    }
  }

  // ─── customer.subscription.* → gestion abonnements ───────────────────────
  if (event.type === "customer.subscription.created" || event.type === "customer.subscription.updated") {
    const sub    = event.data.object as import("stripe").Stripe.Subscription;
    const shopId = sub.metadata?.shopId;
    const customerId = sub.metadata?.customerId;
    if (!shopId) return NextResponse.json({ ok: true });

    const db = getDb(shopId);
    const periodEnd = new Date((sub as any).current_period_end * 1000).toISOString();
    const stripeCustomerId = typeof sub.customer === "string" ? sub.customer : (sub.customer as any)?.id;

    db.prepare(`
      INSERT INTO customer_subscriptions
        (stripe_subscription_id, shop_id, customer_id, stripe_customer_id, status, current_period_end, plan_id)
      VALUES (?, ?, ?, ?, ?, ?, ?)
      ON CONFLICT(stripe_subscription_id) DO UPDATE SET
        status = excluded.status,
        current_period_end = excluded.current_period_end,
        stripe_customer_id = excluded.stripe_customer_id
    `).run(
      sub.id,
      shopId,
      customerId || null,
      stripeCustomerId,
      sub.status,
      periodEnd,
      sub.metadata?.planId || null,
    );
  }

  if (event.type === "invoice.payment_succeeded") {
    const invoice = event.data.object as import("stripe").Stripe.Invoice;
    const subId   = (invoice as any).subscription as string | null;
    if (subId) {
      // Trouver le shopId via la subscription
      // On itère les shops connus — le subId est stocké dans la DB du bon shop
      const { allShopIds } = await import("@/lib/db/client");
      for (const sid of allShopIds()) {
        const db = getDb(sid);
        const existing = db.prepare(
          "SELECT id, sessions_remaining FROM customer_subscriptions WHERE stripe_subscription_id = ?"
        ).get(subId) as { id: string; sessions_remaining: number } | undefined;
        if (existing) {
          db.prepare(
            "UPDATE customer_subscriptions SET sessions_remaining = ? WHERE id = ?"
          ).run((existing.sessions_remaining ?? 0) + 1, existing.id);
          break;
        }
      }
    }
  }

  if (event.type === "customer.subscription.deleted") {
    const sub    = event.data.object as import("stripe").Stripe.Subscription;
    const shopId = sub.metadata?.shopId;
    if (shopId) {
      const db = getDb(shopId);
      db.prepare(
        "UPDATE customer_subscriptions SET status = 'cancelled' WHERE stripe_subscription_id = ?"
      ).run(sub.id);
    }
  }

  return NextResponse.json({ ok: true });
}
