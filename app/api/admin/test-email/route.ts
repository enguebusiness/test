import { NextRequest, NextResponse } from "next/server";
import { Resend } from "resend";
import { render } from "@react-email/render";
import { getSupabaseServerClient, getShopId } from "@/lib/supabase/server";
import { getSupabaseAdminClient } from "@/lib/supabase/admin";

import { AppointmentConfirmEmail } from "@/emails/AppointmentConfirmEmail";
import { AppointmentRescheduledEmail } from "@/emails/AppointmentRescheduledEmail";
import { AppointmentReminderEmail } from "@/emails/AppointmentReminderEmail";
import { PostSessionEmail } from "@/emails/PostSessionEmail";
import { ConsumableReminderEmail } from "@/emails/ConsumableReminderEmail";
import { GroomingReengagementEmail } from "@/emails/GroomingReengagementEmail";
import { PetBirthdayEmail } from "@/emails/PetBirthdayEmail";
import { NewBookingEmail } from "@/emails/NewBookingEmail";

function getResend() {
  return new Resend(process.env.RESEND_API_KEY ?? "");
}
function buildFrom(displayName: string) {
  const email = process.env.RESEND_FROM_EMAIL ?? "noreply@hooklab.eu";
  const name = (displayName ?? "").trim();
  if (!name) return email;
  return `"${name.replace(/"/g, "'")}" <${email}>`;
}

const TEMPLATES = [
  "appointment-confirm",
  "appointment-rescheduled",
  "appointment-reminder",
  "post-session",
  "consumable-reminder",
  "grooming-reengagement",
  "pet-birthday",
  "new-booking",
] as const;

type TemplateName = (typeof TEMPLATES)[number];

const TZ = "Europe/Paris";

/**
 * POST /api/admin/test-email
 * Body: { template: string, customerId?: string }
 * Envoie un email de test à l'admin connecté.
 * Si customerId est fourni, utilise les vraies données du client.
 */
export async function POST(request: NextRequest) {
  const supabase = await getSupabaseServerClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user || user.app_metadata?.role !== "admin") {
    return NextResponse.json({ error: "Non autorisé" }, { status: 403 });
  }

  const shopId = await getShopId();
  if (!shopId) return NextResponse.json({ error: "Boutique non configurée" }, { status: 403 });

  const { template, customerId, sendTo } = (await request.json()) as { template: string; customerId?: string; sendTo?: string };
  if (!TEMPLATES.includes(template as TemplateName)) {
    return NextResponse.json({ error: `Template inconnu : ${template}` }, { status: 400 });
  }

  const admin = getSupabaseAdminClient();

  // ── Shop branding ──────────────────────────────────────────────────────
  const { data: shop, error: shopError } = await admin
    .from("shops")
    .select("name, slug, email_header_bg_color, email_header_logo_url, email_header_banner_url, rebooking_phone, referral_enabled, referral_referrer_reward")
    .eq("id", shopId)
    .single();

  const s = shop as any;
  const shopName = s?.name ?? "Ma Boutique";
  const branding = {
    headerBgColor: s?.email_header_bg_color ?? null,
    headerLogoUrl: s?.email_header_logo_url ?? null,
    headerBannerUrl: s?.email_header_banner_url ?? null,
  };
  const phone = s?.rebooking_phone ?? null;
  const appUrl = process.env.NEXT_PUBLIC_APP_URL ?? "https://hooklab.eu";

  // ── Client réel ou fictif ──────────────────────────────────────────────
  let firstName = "Marie";
  let lastName: string | null = "Dupont";
  let petName = "Luna";
  let petBreed: string | null = null;
  let petAge: number | null = 3;
  let pointsBalance: number | null = null;
  let lastApptDate: Date | null = null;
  let lastApptService: string | null = "toilettage_complet";
  let lastApptPhoto: string | null = null;
  let lastApptPhotoBefore: string | null = null;
  let soldProducts: Array<{ name: string; photoUrl?: string | null }> = [];
  let recommendedProducts: Array<{ name: string; photoUrl?: string | null; description?: string | null }> = [];

  if (customerId) {
    // Charger le client
    const { data: customer } = await admin
      .from("customers")
      .select("first_name, last_name, points_balance")
      .eq("id", customerId)
      .eq("shop_id", shopId)
      .single();

    if (customer) {
      firstName = (customer as any).first_name ?? "Client";
      lastName = (customer as any).last_name ?? null;
      pointsBalance = (customer as any).points_balance ?? null;
    }

    // Charger le premier animal du client
    const { data: pets } = await admin
      .from("pets")
      .select("name, breed, birth_date")
      .eq("customer_id", customerId)
      .limit(1);

    if (pets?.length) {
      const pet = pets[0] as any;
      petName = pet.name ?? "Animal";
      petBreed = pet.breed ?? null;
      if (pet.birth_date) {
        petAge = Math.floor((Date.now() - new Date(pet.birth_date).getTime()) / (365.25 * 86_400_000));
      }
    }

    // Charger le dernier RDV terminé
    const { data: appts } = await (admin as any)
      .from("appointments")
      .select("starts_at, service, session_photo_url, session_photo_before_url, recommended_product_ids, sold_product_ids, price_cents")
      .eq("shop_id", shopId)
      .eq("customer_id", customerId)
      .eq("status", "completed")
      .order("completed_at", { ascending: false })
      .limit(1);

    if (appts?.length) {
      const appt = appts[0] as any;
      lastApptDate = new Date(appt.starts_at);
      lastApptService = appt.service;
      lastApptPhoto = appt.session_photo_url ?? null;
      lastApptPhotoBefore = appt.session_photo_before_url ?? null;

      const soldIds: string[] = appt.sold_product_ids ?? [];
      const recIds: string[] = appt.recommended_product_ids ?? [];
      const soldSet = new Set(soldIds);
      const proposedOnlyIds = recIds.filter((id: string) => !soldSet.has(id));
      const allIds = [...new Set([...recIds, ...soldIds])];

      if (allIds.length > 0) {
        const { data: prods } = await admin
          .from("shop_products")
          .select("id, name, photo_url, description")
          .eq("shop_id", shopId)
          .in("id", allIds);

        const prodMap = new Map((prods ?? []).map((p: any) => [p.id, p]));

        soldProducts = soldIds
          .map((id: string) => prodMap.get(id))
          .filter(Boolean)
          .map((p: any) => ({ name: p.name, photoUrl: p.photo_url ?? null }));

        recommendedProducts = proposedOnlyIds
          .map((id: string) => prodMap.get(id))
          .filter(Boolean)
          .map((p: any) => ({ name: p.name, photoUrl: p.photo_url ?? null, description: p.description ?? null }));
      }
    }
  }

  // ── Fallback sample products si aucun RDV trouvé ───────────────────────
  if (!customerId || (soldProducts.length === 0 && recommendedProducts.length === 0)) {
    soldProducts = [{ name: "Shampooing démêlant" }];
    recommendedProducts = [
      { name: "Spray démêlant", description: "Facilite le brossage entre les séances." },
      { name: "Huile pour coussinets", description: "Nourrit et protège les coussinets secs." },
    ];
  }

  const dateLabel = lastApptDate
    ? lastApptDate.toLocaleDateString("fr-FR", { weekday: "long", day: "numeric", month: "long", hour: "2-digit", minute: "2-digit", timeZone: TZ })
    : "Jeudi 10 avril à 14h00";
  const timeLabel = lastApptDate
    ? lastApptDate.toLocaleTimeString("fr-FR", { hour: "2-digit", minute: "2-digit", timeZone: TZ })
    : "14h00";

  const shopAddress = ""; // shops.address n'existe pas
  const unsubscribeUrl = "#unsubscribe-preview";
  const service = lastApptService ?? "toilettage_complet";

  // ── Loyalty rewards ────────────────────────────────────────────────────
  let loyaltyRewards: Array<{ name: string; pointsCost: number }> = [];
  const { data: rewardsData } = await (admin as any)
    .from("loyalty_rewards")
    .select("name, points_cost")
    .eq("shop_id", shopId)
    .eq("active", true)
    .order("points_cost", { ascending: true });

  loyaltyRewards = (rewardsData ?? []).map((r: any) => ({ name: r.name, pointsCost: r.points_cost }));

  // Points earned = prix dernière séance / 100 (ou 45 par défaut)
  const pointsEarned = customerId && (pointsBalance != null) ? 45 : 45;

  // ── Render le template ─────────────────────────────────────────────────
  let subject: string;
  let html: string;

  switch (template as TemplateName) {
    case "appointment-confirm":
      subject = `✅ Confirmation RDV — ${petName} chez ${shopName}`;
      html = await render(AppointmentConfirmEmail({
        firstName, shopName, petName, service, dateLabel, durationLabel: "1h30",
        shopAddress, unsubscribeUrl, ...branding,
      }));
      break;

    case "appointment-rescheduled":
      subject = `📅 RDV déplacé — ${petName} chez ${shopName}`;
      html = await render(AppointmentRescheduledEmail({
        firstName, shopName, petName, service, dateLabel, durationLabel: "1h30",
        shopAddress, unsubscribeUrl, ...branding,
      }));
      break;

    case "appointment-reminder":
      subject = `⏰ Rappel RDV demain — ${petName} chez ${shopName}`;
      html = await render(AppointmentReminderEmail({
        firstName, shopName, petName, service, dateLabel, timeLabel,
        shopAddress, rebookingPhone: phone, unsubscribeUrl, ...branding,
      }));
      break;

    case "post-session":
      subject = `🐾 Compte-rendu séance de ${petName} — ${shopName}`;
      html = await render(PostSessionEmail({
        firstName, shopName, petName,
        sessionPhotoUrl: lastApptPhoto,
        sessionPhotoBeforeUrl: lastApptPhotoBefore,
        soldProducts,
        recommendedProducts,
        pointsEarned,
        pointsBalance: pointsBalance ?? 120,
        loyaltyRewards: loyaltyRewards.length > 0 ? loyaltyRewards : [
          { name: "🧴 Shampooing offert", pointsCost: 100 },
          { name: "✂️ Toilettage -20%", pointsCost: 200 },
        ],
        referralUrl: s?.referral_enabled ? "#referral-preview" : null,
        referralRewardDescription: s?.referral_referrer_reward ?? null,
        rebookingUrl: `${appUrl}/book/${s?.slug ?? "demo"}`,
        rebookingPhone: phone,
        unsubscribeUrl, ...branding,
      }));
      break;

    case "consumable-reminder":
      subject = `🛍 Pensez à renouveler les produits de ${petName}`;
      html = await render(ConsumableReminderEmail({
        firstName, shopName, petName,
        recommendedProducts: soldProducts.length > 0 ? soldProducts : [{ name: "Shampooing démêlant" }, { name: "Spray démêlant" }],
        unsubscribeUrl, rebookingPhone: phone, ...branding,
      }));
      break;

    case "grooming-reengagement":
      subject = `${petName} n'est pas venu depuis un moment — ${shopName}`;
      html = await render(GroomingReengagementEmail({
        firstName, shopName, petName, daysSinceLast: 65,
        bookingUrl: `${appUrl}/book/${s?.slug ?? "demo"}`,
        rebookingPhone: phone, unsubscribeUrl, ...branding,
      }));
      break;

    case "pet-birthday":
      subject = `🎂 Joyeux anniversaire ${petName} !`;
      html = await render(PetBirthdayEmail({
        firstName, shopName, petName, petAge, rebookingPhone: phone, unsubscribeUrl, ...branding,
      }));
      break;

    case "new-booking":
      subject = `📋 Nouvelle réservation — ${petName}`;
      html = await render(NewBookingEmail({
        shopName, firstName, lastName, petName, service, dateLabel,
        durationLabel: "1h30",
        notes: petBreed ? `Race : ${petBreed}` : null,
      }));
      break;
  }

  try {
    const recipient = sendTo?.trim() || user.email!;

    await getResend().emails.send({
      from: buildFrom(shopName),
      to: recipient,
      subject: `[TEST] ${subject}`,
      html,
    });

    return NextResponse.json({ sent: true, to: recipient, template, debug: { shopId, shopName, branding, shopError: shopError?.message ?? null } });
  } catch (e) {
    console.error("[test-email]", e);
    return NextResponse.json({ error: String(e) }, { status: 500 });
  }
}
