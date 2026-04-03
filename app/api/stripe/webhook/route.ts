import { NextRequest, NextResponse } from "next/server";
import { getSupabaseAdminClient } from "@/lib/supabase/admin";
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
  const rawBody  = await request.text();
  const sigHeader = request.headers.get("stripe-signature") ?? "";

  const admin = getSupabaseAdminClient() as any;

  // On récupère la clé secrète Stripe de la boutique concernée via le metadata
  // Pour le webhook, on a besoin du webhook secret global configuré en env
  const webhookSecret = process.env.STRIPE_WEBHOOK_SECRET;
  if (!webhookSecret) {
    return NextResponse.json({ error: "Webhook non configuré" }, { status: 500 });
  }

  // On importe Stripe dynamiquement pour avoir accès à constructEvent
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
    const meta = session.metadata ?? {};
    const apptId = meta.appointmentId;

    if (!apptId) return NextResponse.json({ ok: true });

    // Confirmer le rendez-vous
    const { data: appt } = await admin
      .from("appointments")
      .update({ status: "scheduled", payment_status: "paid" })
      .eq("id", apptId)
      .select(`*, customer:customers(id, first_name, last_name, email), pet:pets(id, name)`)
      .single();

    if (!appt) return NextResponse.json({ ok: true });

    // Créer le pet si petName fourni et pas encore lié
    let petId: string | null = appt.pet_id;
    if (!petId && meta.petName?.trim() && appt.customer_id) {
      const shopId = meta.shopId;
      const petName = meta.petName.trim();
      const { data: existingPet } = await (getSupabaseAdminClient())
        .from("pets")
        .select("id")
        .eq("shop_id", shopId)
        .eq("customer_id", appt.customer_id)
        .ilike("name", petName)
        .maybeSingle();

      if (existingPet) {
        petId = existingPet.id;
      } else {
        const { data: newPet } = await (getSupabaseAdminClient())
          .from("pets")
          .insert({ shop_id: shopId, customer_id: appt.customer_id, name: petName })
          .select("id")
          .single();
        petId = newPet?.id ?? null;
      }
      if (petId) {
        await (getSupabaseAdminClient()).from("appointments").update({ pet_id: petId } as any).eq("id", apptId);
      }
    }

    // Envoyer l'email de confirmation
    const customerEmail = appt.customer?.email ?? session.customer_email;
    if (customerEmail) {
      const { data: shopRow } = await (getSupabaseAdminClient())
        .from("shops")
        .select("name, address, email_header_bg_color, email_header_logo_url, email_header_banner_url")
        .eq("id", meta.shopId)
        .single();

      sendAppointmentConfirmEmail({
        to:            customerEmail,
        firstName:     appt.customer?.first_name ?? meta.firstName ?? "",
        shopName:      (shopRow as any)?.name ?? "",
        petName:       appt.pet?.name ?? meta.petName ?? null,
        service:       meta.service ?? null,
        dateLabel:     `${fmtDate(meta.startsAt)} à ${fmtTime(meta.startsAt)}`,
        durationLabel: fmtDuration(meta.startsAt, meta.endsAt),
        shopAddress:   (shopRow as any)?.address ?? null,
        modificationToken: meta.modificationToken || undefined,
        shopSlug:      meta.shopSlug || undefined,
        headerBgColor:   (shopRow as any)?.email_header_bg_color   ?? null,
        headerLogoUrl:   (shopRow as any)?.email_header_logo_url   ?? null,
        headerBannerUrl: (shopRow as any)?.email_header_banner_url ?? null,
      }).catch(console.error);
    }
  }

  // ─── checkout.session.expired → annuler le RDV pending ───────────────────
  if (event.type === "checkout.session.expired") {
    const session = event.data.object as import("stripe").Stripe.Checkout.Session;
    const apptId = session.metadata?.appointmentId;
    if (apptId) {
      await admin
        .from("appointments")
        .update({ status: "cancelled", payment_status: "free" })
        .eq("id", apptId)
        .eq("status", "pending_payment");
    }
  }

  // ─── customer.subscription.* → gestion abonnements ───────────────────────
  if (event.type === "customer.subscription.created" || event.type === "customer.subscription.updated") {
    const sub = event.data.object as import("stripe").Stripe.Subscription;
    const shopId = sub.metadata?.shopId;
    const customerId = sub.metadata?.customerId;
    if (!shopId) return NextResponse.json({ ok: true });

    const periodEnd = new Date((sub as any).current_period_end * 1000).toISOString();
    await admin.from("customer_subscriptions").upsert(
      {
        stripe_subscription_id: sub.id,
        shop_id:                shopId,
        customer_id:            customerId || null,
        stripe_customer_id:     typeof sub.customer === "string" ? sub.customer : sub.customer?.id,
        status:                 sub.status,
        current_period_end:     periodEnd,
        plan_id:                sub.metadata?.planId || null,
      },
      { onConflict: "stripe_subscription_id" }
    );
  }

  if (event.type === "invoice.payment_succeeded") {
    const invoice = event.data.object as import("stripe").Stripe.Invoice;
    const subId = (invoice as any).subscription as string | null;
    if (subId) {
      // Ajouter 1 crédit de séance
      const { data: existing } = await admin
        .from("customer_subscriptions")
        .select("id, sessions_remaining")
        .eq("stripe_subscription_id", subId)
        .maybeSingle();
      if (existing) {
        await admin
          .from("customer_subscriptions")
          .update({ sessions_remaining: (existing.sessions_remaining ?? 0) + 1 })
          .eq("id", existing.id);
      }
    }
  }

  if (event.type === "customer.subscription.deleted") {
    const sub = event.data.object as import("stripe").Stripe.Subscription;
    await admin
      .from("customer_subscriptions")
      .update({ status: "cancelled" })
      .eq("stripe_subscription_id", sub.id);
  }

  return NextResponse.json({ ok: true });
}
