import { NextRequest, NextResponse } from "next/server";
import { requireAuth } from "@/lib/auth-guards";
import { getDb } from "@/lib/db/client";
import { shopKey, decryptRow } from "@/lib/db/crypto";
import { randomBytes, createHash } from "crypto";
import { sendReferralRewardEmail, sendReferralWelcomeEmail, sendSubscriptionRebookEmail, sendAppointmentRescheduledEmail } from "@/lib/email/resend";
import { signOptinToken , getAppUrl} from "@/lib/utils";

function opaqueId() {
  return createHash("md5").update(randomBytes(16)).digest("hex");
}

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

  const { error: authError, ctx } = await requireAuth();
  if (authError) return authError;
  const { shopId, userId } = ctx!;

  const db  = getDb(shopId);
  const key = shopKey(shopId);

  const body = await request.json();
  const {
    customerId, petId, service, startsAt, endsAt, notes, status,
    sessionPhotoUrl, sessionPhotoBeforeUrl, recommendedProductIds,
    soldProductIds, priceCents, sessionNotes,
  } = body;

  const now = new Date().toISOString();

  const setClauses: string[] = ["updated_at = ?"];
  const args: unknown[]      = [now];

  if (customerId            !== undefined) { setClauses.push("customer_id = ?");              args.push(customerId || null); }
  if (petId                 !== undefined) { setClauses.push("pet_id = ?");                   args.push(petId || null); }
  if (service               !== undefined) { setClauses.push("service = ?");                  args.push(service || null); }
  if (startsAt              !== undefined) { setClauses.push("starts_at = ?");                args.push(startsAt); }
  if (endsAt                !== undefined) { setClauses.push("ends_at = ?");                  args.push(endsAt); }
  if (notes                 !== undefined) { setClauses.push("notes = ?");                    args.push(notes?.trim() || null); }
  if (status                !== undefined) { setClauses.push("status = ?");                   args.push(status); }
  if (status === "completed" || status === "done") {
    setClauses.push("completed_at = ?");
    args.push(now);
  }
  if (sessionPhotoUrl       !== undefined) { setClauses.push("session_photo_url = ?");        args.push(sessionPhotoUrl || null); }
  if (sessionPhotoBeforeUrl !== undefined) { setClauses.push("session_photo_before_url = ?"); args.push(sessionPhotoBeforeUrl || null); }
  if (recommendedProductIds !== undefined) { setClauses.push("recommended_product_ids = ?");  args.push(JSON.stringify(recommendedProductIds ?? [])); }
  if (soldProductIds        !== undefined) { setClauses.push("sold_product_ids = ?");         args.push(JSON.stringify(soldProductIds ?? [])); }
  if (priceCents            !== undefined) { setClauses.push("price_cents = ?");              args.push(priceCents ?? null); }
  if (sessionNotes          !== undefined) { setClauses.push("session_notes = ?");            args.push(sessionNotes?.trim() || null); }

  const effectiveStartsAt = startsAt ?? (db.prepare("SELECT starts_at FROM appointments WHERE id = ? LIMIT 1").get(id) as any)?.starts_at;
  const effectiveEndsAt   = endsAt   ?? (db.prepare("SELECT ends_at   FROM appointments WHERE id = ? LIMIT 1").get(id) as any)?.ends_at;
  if (effectiveStartsAt && effectiveEndsAt && new Date(effectiveEndsAt) <= new Date(effectiveStartsAt)) {
    return NextResponse.json({ error: "endsAt doit être après startsAt" }, { status: 400 });
  }

  args.push(id, shopId);
  const result = db
    .prepare(`UPDATE appointments SET ${setClauses.join(", ")} WHERE id = ? AND shop_id = ?`)
    .run(...args);

  if (result.changes === 0) {
    return NextResponse.json({ error: "Rendez-vous introuvable" }, { status: 404 });
  }

  const row = db.prepare("SELECT * FROM appointments WHERE id = ?").get(id) as any;

  const customerRow = row.customer_id
    ? db.prepare("SELECT id, first_name, last_name, email, visit_count FROM customers WHERE id = ? AND shop_id = ? LIMIT 1").get(row.customer_id, shopId) as any
    : null;
  const petRow = row.pet_id
    ? db.prepare("SELECT id, name, breed, coat_type, notes FROM pets WHERE id = ? AND shop_id = ? LIMIT 1").get(row.pet_id, shopId) as any
    : null;

  const decryptedCustomer = customerRow
    ? decryptRow(customerRow, key, ["first_name", "last_name", "email"])
    : null;
  const decryptedPet = petRow
    ? decryptRow(petRow, key, ["name"])
    : null;

  const data = {
    ...row,
    recommended_product_ids: row.recommended_product_ids ? JSON.parse(row.recommended_product_ids) : null,
    customer: decryptedCustomer,
    pet: decryptedPet,
  };

  // ─── Email de confirmation si la date/heure du RDV a changé ──────────────
  if (startsAt !== undefined && data) {
    const customerEmail = decryptedCustomer?.email;
    if (customerEmail) {
      (async () => {
        try {
          const shopRow = db.prepare("SELECT name, address, slug, shop_type, email_header_bg_color, email_header_logo_url, email_header_banner_url FROM shops WHERE id = ? LIMIT 1").get(shopId) as any;
          const isGrooming = shopRow?.shop_type === "grooming";
          let unsubscribeUrl: string | null = null;
          if (isGrooming) {
            const appUrl = getAppUrl();
            const token  = await signOptinToken(shopId, customerEmail, process.env.OPTIN_SECRET ?? "");
            unsubscribeUrl = `${appUrl}/unsubscribe?token=${token}`;
          }
          const r = await sendAppointmentRescheduledEmail({
            to:            customerEmail,
            firstName:     decryptedCustomer?.first_name ?? "",
            shopName:      shopRow?.name ?? "",
            petName:       decryptedPet?.name ?? null,
            service:       data.service ?? null,
            dateLabel:     `${fmtDate(startsAt)} à ${fmtTime(startsAt)}`,
            durationLabel: fmtDuration(startsAt, data.ends_at ?? endsAt),
            shopAddress:   shopRow?.address ?? null,
            unsubscribeUrl,
            headerBgColor:   shopRow?.email_header_bg_color   ?? null,
            headerLogoUrl:   shopRow?.email_header_logo_url   ?? null,
            headerBannerUrl: shopRow?.email_header_banner_url ?? null,
          });
          if ((r as any)?.error) console.error("[appointments PATCH] confirm email error:", JSON.stringify((r as any).error));
        } catch (e) {
          console.error("[appointments PATCH] confirm email exception:", e);
        }
      })();
    }
  }

  // RDV marqué comme terminé → créer une visite automatiquement
  if ((status === "completed" || status === "done") && data && !data.visit_id && data.customer_id) {
    try {
      const addedBy = userId;
      const nextCount = (
        db.prepare("SELECT COUNT(*) as cnt FROM visits WHERE customer_id = ? AND shop_id = ?").get(data.customer_id, shopId) as any
      ).cnt + 1;

      const visitId = opaqueId();
      db.prepare(
        "INSERT INTO visits (id, shop_id, customer_id, pet_id, visit_count, added_by, created_at) VALUES (?, ?, ?, ?, ?, ?, ?)"
      ).run(visitId, shopId, data.customer_id, data.pet_id ?? null, nextCount, addedBy, now);

      // Link visit back to appointment
      db.prepare("UPDATE appointments SET visit_id = ? WHERE id = ?").run(visitId, id);

      // Increment customer visit_count
      db.prepare("UPDATE customers SET visit_count = ? WHERE id = ? AND shop_id = ?").run(nextCount, data.customer_id, shopId);
    } catch (e) {
      console.error("[appointments PATCH] auto-visit error:", e);
    }
  }

  // ─── Pack séances : si RDV terminé et client a un pack actif → débit ────
  if ((status === "completed" || status === "done") && data?.customer_id && !data.pack_id) {
    try {
      const allPacks = db
        .prepare("SELECT id, sessions_total, sessions_used FROM customer_packs WHERE shop_id = ? AND customer_id = ? ORDER BY created_at ASC LIMIT 20")
        .all(shopId, data.customer_id) as any[];

      const packToDebit = allPacks.find((p) => p.sessions_used < p.sessions_total);
      if (packToDebit) {
        db.prepare("UPDATE customer_packs SET sessions_used = ? WHERE id = ? AND shop_id = ?").run(packToDebit.sessions_used + 1, packToDebit.id, shopId);
        db.prepare("UPDATE appointments SET pack_id = ? WHERE id = ?").run(packToDebit.id, id);
      }
    } catch (e) {
      console.error("[appointments PATCH] pack debit error:", e);
    }
  }

  // ─── Points fidélité : 1 € = 1 point, crédité à la fin de séance ─────────
  if ((status === "completed" || status === "done") && data?.customer_id && data.price_cents) {
    try {
      const pointsEarned = Math.floor(data.price_cents as number / 100);
      if (pointsEarned > 0) {
        const existing = db
          .prepare("SELECT id FROM points_transactions WHERE appointment_id = ? AND type = 'earn' LIMIT 1")
          .get(id) as any;

        if (!existing) {
          const ptId = opaqueId();
          db.prepare(
            "INSERT INTO points_transactions (id, shop_id, customer_id, appointment_id, type, points, label, created_at) VALUES (?, ?, ?, ?, 'earn', ?, ?, ?)"
          ).run(ptId, shopId, data.customer_id, id, pointsEarned, `Séance ${Math.floor(data.price_cents / 100)} €`, now);

          const cust = db.prepare("SELECT points_balance FROM customers WHERE id = ? LIMIT 1").get(data.customer_id) as any;
          const newBalance = ((cust?.points_balance ?? 0) as number) + pointsEarned;
          db.prepare("UPDATE customers SET points_balance = ? WHERE id = ? AND shop_id = ?").run(newBalance, data.customer_id, shopId);
          import("@/lib/campaigns/tier-almost-trigger").then(({ checkTierAlmost }) =>
            checkTierAlmost(db, shopId, data.customer_id, newBalance).catch(console.error)
          ).catch(console.error);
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
        const sub = db
          .prepare(
            "SELECT id, sessions_remaining, plan_id, stripe_subscription_id FROM customer_subscriptions WHERE shop_id = ? AND customer_id = ? AND status = 'active' ORDER BY created_at DESC LIMIT 1"
          )
          .get(shopId, data.customer_id) as any;

        if (!sub) return;

        const newRemaining = Math.max(0, sub.sessions_remaining - 1);
        db.prepare("UPDATE customer_subscriptions SET sessions_remaining = ?, last_rebook_email_at = ? WHERE id = ?").run(newRemaining, now, sub.id);

        const planRow = sub.plan_id
          ? db.prepare("SELECT interval_weeks FROM subscription_plans WHERE id = ? LIMIT 1").get(sub.plan_id) as any
          : null;
        const shopRow = db.prepare("SELECT name, slug FROM shops WHERE id = ? LIMIT 1").get(shopId) as any;

        const intervalWeeks: number = planRow?.interval_weeks ?? 6;
        const shopName:      string = shopRow?.name ?? "";
        const shopSlug:      string = shopRow?.slug ?? "";
        const appUrl = getAppUrl();
        const bookingUrl = `${appUrl}/book/${shopSlug}`;

        const customerEmail = decryptedCustomer?.email;
        const firstName     = decryptedCustomer?.first_name ?? "";
        const petName       = decryptedPet?.name ?? null;

        if (customerEmail) {
          signOptinToken(shopId, customerEmail, process.env.OPTIN_SECRET ?? "")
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
    const apptReferralCode = data.referral_code as string | null;
    if (apptReferralCode) {
      (async () => {
        try {
          const refRow = db
            .prepare(
              "SELECT id, customer_id FROM referral_codes WHERE code = ? AND shop_id = ? LIMIT 1"
            )
            .get(apptReferralCode, shopId) as any;

          if (!refRow) return;

          // Fetch referrer customer (PII)
          const referrerRaw = db
            .prepare("SELECT first_name, last_name, email FROM customers WHERE id = ? AND shop_id = ? LIMIT 1")
            .get(refRow.customer_id, shopId) as any;
          if (!referrerRaw) return;
          const referrer = decryptRow(referrerRaw, key, ["first_name", "last_name", "email"]);
          if (!referrer?.email) return;

          // Vérifier si déjà converti pour cet appointment
          const existing = db
            .prepare("SELECT id FROM referral_conversions WHERE appointment_id = ? LIMIT 1")
            .get(id) as any;
          if (existing) return;

          // Enregistrer la conversion
          const convId = opaqueId();
          db.prepare(
            "INSERT INTO referral_conversions (id, shop_id, referral_code_id, appointment_id, new_customer_id, reward_sent_at, created_at) VALUES (?, ?, ?, ?, ?, ?, ?)"
          ).run(convId, shopId, refRow.id, id, data.customer_id ?? null, now, now);

          const shopRow = db.prepare("SELECT name, referral_referrer_reward, referral_referee_reward FROM shops WHERE id = ? LIMIT 1").get(shopId) as any;
          const shopName             = shopRow?.name ?? "";
          const referrerReward       = shopRow?.referral_referrer_reward ?? "la récompense convenue avec votre toiletteuse";
          const refereeReward        = shopRow?.referral_referee_reward  ?? null;
          const newClientFirst = decryptedCustomer?.first_name ?? "une amie";

          sendReferralRewardEmail({
            to:                referrer.email,
            firstName:         referrer.first_name ?? "",
            shopName,
            rewardDescription: referrerReward,
            referredFirstName: newClientFirst,
          }).catch(console.error);

          const filleuleEmail = decryptedCustomer?.email;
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

  const { error: authError, ctx } = await requireAuth();
  if (authError) return authError;
  const { shopId } = ctx!;

  const db = getDb(shopId);
  const result = db
    .prepare("DELETE FROM appointments WHERE id = ? AND shop_id = ?")
    .run(id, shopId);

  if (result.changes === 0) {
    return NextResponse.json({ error: "Rendez-vous introuvable" }, { status: 404 });
  }
  return NextResponse.json({ success: true });
}
