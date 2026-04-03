import { NextRequest, NextResponse } from "next/server";
import { getSupabaseServerClient, getShopId } from "@/lib/supabase/server";
import { getSupabaseAdminClient } from "@/lib/supabase/admin";
import { logAdminAction } from "@/lib/audit";
import { sendReferralRewardEmail, sendReferralWelcomeEmail, sendSubscriptionRebookEmail, sendAppointmentRescheduledEmail } from "@/lib/email/resend";
import { signOptinToken } from "@/lib/utils";

const TZ = "Europe/Paris";
function fmtDate(iso: string) {
  return new Date(iso).toLocaleDateString("fr-FR", { weekday: "long", day: "numeric", month: "long", timeZone: TZ });
}
function fmtTime(iso: string) {
  return new Date(iso).toLocaleTimeString("fr-FR", { hour: "2-digit", minute: "2-digit", timeZone: TZ });
}
function fmtDuration(s: string, e: string) {
  const min = Math.round((new Date(e).getTime() - new Date(s).getTime()) / 60000);
  const h = Math.floor(min / 60); const m = min % 60;
  return h > 0 ? (m > 0 ? `${h}h${String(m).padStart(2, "0")}` : `${h}h`) : `${m} min`;
}

export async function PATCH(request: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const supabase = await getSupabaseServerClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) return NextResponse.json({ error: "Non authentifié" }, { status: 401 });

  const shopId = await getShopId();
  if (!shopId) return NextResponse.json({ error: "Boutique non configurée" }, { status: 403 });

  const body = await request.json();
  const { customerId, petId, service, startsAt, endsAt, notes, status, sessionPhotoUrl, sessionPhotoBeforeUrl, recommendedProductIds, soldProductIds, priceCents, sessionNotes } = body;

  const patch: Record<string, unknown> = { updated_at: new Date().toISOString() };
  if (customerId               !== undefined) patch.customer_id                = customerId || null;
  if (petId                    !== undefined) patch.pet_id                     = petId || null;
  if (service                  !== undefined) patch.service                    = service || null;
  if (startsAt                 !== undefined) patch.starts_at                  = startsAt;
  if (endsAt                   !== undefined) patch.ends_at                    = endsAt;
  if (notes                    !== undefined) patch.notes                      = notes?.trim() || null;
  if (status                   !== undefined) patch.status                     = status;
  if (status === "completed" || status === "done") patch.completed_at = new Date().toISOString();
  if (sessionPhotoUrl          !== undefined) patch.session_photo_url          = sessionPhotoUrl || null;
  if (sessionPhotoBeforeUrl    !== undefined) patch.session_photo_before_url   = sessionPhotoBeforeUrl || null;
  if (recommendedProductIds    !== undefined) patch.recommended_product_ids    = recommendedProductIds ?? [];
  if (soldProductIds           !== undefined) (patch as any).sold_product_ids  = soldProductIds ?? [];
  if (priceCents               !== undefined) patch.price_cents                = priceCents ?? null;
  if (sessionNotes             !== undefined) patch.session_notes              = sessionNotes?.trim() || null;

  if (patch.starts_at && patch.ends_at && new Date(patch.ends_at as string) <= new Date(patch.starts_at as string)) {
    return NextResponse.json({ error: "endsAt doit être après startsAt" }, { status: 400 });
  }

  const admin = getSupabaseAdminClient();
  const { data, error } = await admin
    .from("appointments")
    .update(patch)
    .eq("id", id)
    .eq("shop_id", shopId)
    .select(`
      *,
      customer:customers(id, first_name, last_name, email, visit_count),
      pet:pets(id, name, breed, coat_type, notes)
    `)
    .single();

  if (error) return NextResponse.json({ error: error.message }, { status: 500 });

  // ─── Email de confirmation si la date/heure du RDV a changé ──────────────
  if (startsAt !== undefined && data) {
    const customerEmail = (data as any).customer?.email;
    if (customerEmail) {
      (async () => {
        try {
          const { data: shop } = await admin
            .from("shops")
            .select("name, address, slug, shop_type, email_header_bg_color, email_header_logo_url, email_header_banner_url")
            .eq("id", shopId)
            .single();
          const isGrooming = (shop as any)?.shop_type === "grooming";
          let unsubscribeUrl: string | null = null;
          if (isGrooming) {
            const appUrl = process.env.NEXT_PUBLIC_APP_URL ?? "";
            const token = await signOptinToken(shopId, customerEmail, process.env.OPTIN_SECRET ?? "fallback-secret");
            unsubscribeUrl = `${appUrl}/unsubscribe?token=${token}`;
          }
          const effectiveEndsAt = (data as any).ends_at ?? endsAt;
          const r = await sendAppointmentRescheduledEmail({
            to:            customerEmail,
            firstName:     (data as any).customer?.first_name ?? "",
            shopName:      (shop as any)?.name ?? "",
            petName:       (data as any).pet?.name ?? null,
            service:       (data as any).service ?? null,
            dateLabel:     `${fmtDate(startsAt)} à ${fmtTime(startsAt)}`,
            durationLabel: fmtDuration(startsAt, effectiveEndsAt),
            shopAddress:   (shop as any)?.address ?? null,
            unsubscribeUrl,
            headerBgColor:   (shop as any)?.email_header_bg_color   ?? null,
            headerLogoUrl:   (shop as any)?.email_header_logo_url   ?? null,
            headerBannerUrl: (shop as any)?.email_header_banner_url ?? null,
          });
          if ((r as any)?.error) console.error("[appointments PATCH] confirm email error:", JSON.stringify((r as any).error));
        } catch (e) {
          console.error("[appointments PATCH] confirm email exception:", e);
        }
      })();
    }
  }

  // RDV marqué comme terminé → créer une visite automatiquement
  if ((status === "completed" || status === "done") && data && !data.visit_id) {
    try {
      const addedBy = user.email ?? undefined;
      // Fetch next visit_count for this customer
      const { count } = await admin
        .from("visits")
        .select("id", { count: "exact", head: true })
        .eq("customer_id", data.customer_id!)
        .eq("shop_id", shopId);
      const nextCount = (count ?? 0) + 1;

      const { data: visit } = await admin
        .from("visits")
        .insert({
          shop_id:     shopId,
          customer_id: data.customer_id as string,
          pet_id:      data.pet_id ?? null,
          visit_count: nextCount,
          added_by:    addedBy,
        })
        .select("id")
        .single();

      if (visit) {
        // Link visit back to appointment
        await admin.from("appointments").update({ visit_id: visit.id }).eq("id", id);
        // Increment customer visit_count
        try {
          await (admin as any).rpc("increment_visit_count", { cid: data.customer_id, sid: shopId });
        } catch {
          await admin.from("customers")
            .update({ visit_count: nextCount })
            .eq("id", data.customer_id as string).eq("shop_id", shopId);
        }
      }
    } catch (e) {
      console.error("[appointments PATCH] auto-visit error:", e);
    }
  }

  // ─── Pack séances : si RDV terminé et client a un pack actif → débit ────
  if ((status === "completed" || status === "done") && data?.customer_id && !(data as any).pack_id) {
    try {
      const packDb = admin as any;
      const { data: allPacks } = await packDb
        .from("customer_packs")
        .select("id, sessions_total, sessions_used")
        .eq("shop_id", shopId)
        .eq("customer_id", data.customer_id as string)
        .order("created_at", { ascending: true })
        .limit(20);

      const packToDebit = ((allPacks ?? []) as any[]).find(
        (p: any) => p.sessions_used < p.sessions_total
      );

      if (packToDebit) {
        await packDb
          .from("customer_packs")
          .update({ sessions_used: packToDebit.sessions_used + 1 })
          .eq("id", packToDebit.id)
          .eq("shop_id", shopId);

        await admin
          .from("appointments")
          .update({ pack_id: packToDebit.id } as any)
          .eq("id", id);
      }
    } catch (e) {
      console.error("[appointments PATCH] pack debit error:", e);
    }
  }

  // ─── Points fidélité : 1 € = 1 point, crédité à la fin de séance ─────────
  if ((status === "completed" || status === "done") && data?.customer_id && (data as any).price_cents) {
    try {
      const priceCentsVal = (data as any).price_cents as number;
      const pointsEarned = Math.floor(priceCentsVal / 100);
      if (pointsEarned > 0) {
        const ptDb = admin as any;

        // Éviter le double-crédit si déjà traité
        const { data: existing } = await ptDb
          .from("points_transactions")
          .select("id")
          .eq("appointment_id", id)
          .eq("type", "earn")
          .maybeSingle();

        if (!existing) {
          await ptDb.from("points_transactions").insert({
            shop_id:        shopId,
            customer_id:    data.customer_id,
            appointment_id: id,
            type:           "earn",
            points:         pointsEarned,
            label:          `Séance ${Math.floor(priceCentsVal / 100)} €`,
          });

          // Incrémenter le solde
          const { data: cust } = await ptDb
            .from("customers")
            .select("points_balance")
            .eq("id", data.customer_id)
            .single();
          const newBalance = ((cust as any)?.points_balance ?? 0) + pointsEarned;
          await ptDb
            .from("customers")
            .update({ points_balance: newBalance })
            .eq("id", data.customer_id)
            .eq("shop_id", shopId);
        }
      }
    } catch (e) {
      console.error("[appointments PATCH] points earn error:", e);
    }
  }

  // ─── Abonnement : si RDV terminé → décrémenter sessions + email rebook ──
  if ((status === "completed" || status === "done") && data?.customer_id) {
    (async () => {
      try {
        const subDb = getSupabaseAdminClient() as any;
        const { data: sub } = await subDb
          .from("customer_subscriptions")
          .select("id, sessions_remaining, plan_id, stripe_subscription_id")
          .eq("shop_id", shopId)
          .eq("customer_id", data.customer_id as string)
          .eq("status", "active")
          .order("created_at", { ascending: false })
          .limit(1)
          .maybeSingle();

        if (!sub) return;

        // Décrémenter les sessions restantes
        const newRemaining = Math.max(0, sub.sessions_remaining - 1);
        await subDb
          .from("customer_subscriptions")
          .update({ sessions_remaining: newRemaining, last_rebook_email_at: new Date().toISOString() })
          .eq("id", sub.id);

        // Récupérer infos plan + boutique
        const [planRes, shopRes] = await Promise.all([
          sub.plan_id
            ? subDb.from("subscription_plans").select("interval_weeks").eq("id", sub.plan_id).single()
            : Promise.resolve({ data: null }),
          subDb.from("shops").select("name, slug").eq("id", shopId).single(),
        ]);

        const intervalWeeks: number = planRes?.data?.interval_weeks ?? 6;
        const shopName: string = shopRes?.data?.name ?? "";
        const shopSlug: string = shopRes?.data?.slug ?? "";
        const appUrl = process.env.NEXT_PUBLIC_APP_URL ?? "https://app.hooklab.fr";
        const bookingUrl = `${appUrl}/book/${shopSlug}`;

        const customerEmail = (data as any).customer?.email;
        const firstName     = (data as any).customer?.first_name ?? "";
        const petName       = (data as any).pet?.name ?? null;

        if (customerEmail) {
          signOptinToken(shopId, customerEmail, process.env.OPTIN_SECRET ?? "fallback-secret")
            .then((tok) => sendSubscriptionRebookEmail({
              to: customerEmail,
              firstName,
              shopName,
              petName,
              intervalWeeks,
              bookingUrl,
              unsubscribeUrl: `${appUrl}/unsubscribe?token=${tok}`,
            }))
            .catch(console.error);
        }
      } catch (e) {
        console.error("[appointments PATCH] subscription rebook error:", e);
      }
    })();
  }

  // ─── Parrainage : si RDV terminé et referral_code présent → récompense ───
  if ((status === "completed" || status === "done") && data) {
    const apptReferralCode = (data as any).referral_code as string | null;
    if (apptReferralCode) {
      // Lancer en non-bloquant
      (async () => {
        try {
          const admin2 = getSupabaseAdminClient() as any;
          // Trouver le referral_code row
          const { data: refRow } = await admin2
            .from("referral_codes")
            .select("id, customer_id, customer:customers(first_name, last_name, email)")
            .eq("code", apptReferralCode)
            .eq("shop_id", shopId)
            .maybeSingle();

          if (!refRow) return;
          const referrer = refRow.customer;
          if (!referrer?.email) return;

          // Vérifier si déjà converti pour cet appointment
          const { data: existing } = await admin2
            .from("referral_conversions")
            .select("id")
            .eq("appointment_id", id)
            .maybeSingle();
          if (existing) return; // déjà traité

          // Enregistrer la conversion
          await admin2.from("referral_conversions").insert({
            shop_id:          shopId,
            referral_code_id: refRow.id,
            appointment_id:   id,
            new_customer_id:  (data as any).customer_id ?? null,
            reward_sent_at:   new Date().toISOString(),
          });

          // Récupérer le nom de la boutique + récompenses configurées
          const { data: shopRow } = await admin2
            .from("shops")
            .select("name, referral_referrer_reward, referral_referee_reward")
            .eq("id", shopId).single();
          const shopName             = (shopRow as any)?.name ?? "";
          const referrerReward       = (shopRow as any)?.referral_referrer_reward ?? "la récompense convenue avec votre toiletteuse";
          const refereeReward        = (shopRow as any)?.referral_referee_reward  ?? null;

          // Nom du nouveau client (celui qui vient d'être servi)
          const newClientFirst = (data as any).customer?.first_name ?? "une amie";

          // Email de récompense pour la marraine
          sendReferralRewardEmail({
            to:                referrer.email,
            firstName:         referrer.first_name ?? "",
            shopName,
            rewardDescription: referrerReward,
            referredFirstName: newClientFirst,
          }).catch(console.error);

          // Email de bienvenue pour la filleule (si récompense configurée)
          const filleuleEmail = (data as any).customer?.email;
          if (filleuleEmail && refereeReward) {
            sendReferralWelcomeEmail({
              to:                filleuleEmail,
              firstName:         newClientFirst,
              shopName,
              referrerFirstName: referrer.first_name ?? "une cliente",
              rewardDescription: refereeReward,
            }).catch(console.error);
          }
        } catch (e) {
          console.error("[appointments PATCH] referral reward error:", e);
        }
      })();
    }
  }

  return NextResponse.json(data);
}

export async function DELETE(_req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const supabase = await getSupabaseServerClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) return NextResponse.json({ error: "Non authentifié" }, { status: 401 });

  const shopId = await getShopId();
  if (!shopId) return NextResponse.json({ error: "Boutique non configurée" }, { status: 403 });

  const admin = getSupabaseAdminClient();
  const { error } = await admin
    .from("appointments")
    .delete()
    .eq("id", id)
    .eq("shop_id", shopId);

  if (error) return NextResponse.json({ error: error.message }, { status: 500 });
  return NextResponse.json({ success: true });
}
