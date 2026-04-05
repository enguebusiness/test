import { NextRequest, NextResponse } from "next/server";
import { timingSafeEqual } from "crypto";
import { getSupabaseAdminClient } from "@/lib/supabase/admin";
import { sendPetBirthdayEmail } from "@/lib/email/resend";
import { signOptinToken } from "@/lib/utils";
import { parisYMD } from "@/lib/paris-date";
import { renderTemplateBlockEmail } from "@/lib/campaigns/templateBlocks";
import { Resend } from "resend";

/**
 * GET /api/cron/pet-birthday
 * À appeler une fois par jour (ex : 09:00).
 * Pour chaque boutique grooming avec pet_birthday_enabled :
 *   - Trouve les animaux dont l'anniversaire est aujourd'hui
 *   - Exclut les animaux de plus de 11 ans (risque de décès)
 *   - N'envoie qu'une fois par an (pet_birthday_email_sent_year)
 *   - Envoie l'email à la cliente, marque l'année d'envoi
 */
function timingSafeCompare(a: string, b: string): boolean {
  try {
    const ba = Buffer.from(a); const bb = Buffer.from(b);
    if (ba.length !== bb.length) return false;
    return timingSafeEqual(ba, bb);
  } catch { return false; }
}

export async function GET(request: NextRequest) {
  const cronSecret = process.env.CRON_SECRET;
  const incoming = request.headers.get("x-cron-secret") ?? "";
  if (!cronSecret || !timingSafeCompare(cronSecret, incoming)) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const admin = getSupabaseAdminClient();
  let totalSent = 0;
  const errors: string[] = [];

  // Utilise l'heure de Paris (DST-aware) pour le jour/mois/année courants
  const { year: thisYear, month: todayMonth, day: todayDay } = parisYMD();
  const maxAge = 11; // au-delà, on n'envoie pas (risque que l'animal soit décédé)

  // Récupérer toutes les boutiques grooming actives avec birthday activé
  const { data: configs } = await admin
    .from("automation_configs")
    .select(`
      shop_id,
      pet_birthday_subject,
      pet_birthday_message,
      shops!inner(id, name, shop_type, active, rebooking_phone, email_header_bg_color, email_header_logo_url, email_header_banner_url)
    `)
    .eq("pet_birthday_enabled", true)
    .eq("shops.shop_type", "grooming")
    .eq("shops.active", true);

  if (!configs?.length) return NextResponse.json({ sent: 0 });

  for (const config of configs) {
    const c = config as any;
    const shop = c.shops as { id: string; name: string; rebooking_phone: string | null; email_header_bg_color: string | null; email_header_logo_url: string | null; email_header_banner_url: string | null };

    // Trouver les animaux nés aujourd'hui (même jour/mois) et âge < 11 ans
    // On filtre en JS car EXTRACT n'est pas facilement disponible via client
    const minBirthYear = thisYear - maxAge; // né après cette année → âge < maxAge

    const { data: pets } = await admin
      .from("pets")
      .select(`
        id,
        name,
        birth_date,
        pet_birthday_email_sent_year,
        customer:customers(id, first_name, email, opted_in, unsubscribed_at)
      `)
      .eq("shop_id", c.shop_id)
      .not("birth_date", "is", null)
      .gt("birth_date", `${minBirthYear}-01-01`); // né après minBirthYear → moins de maxAge ans

    if (!pets?.length) continue;

    for (const pet of pets) {
      const p = pet as any;
      if (!p.birth_date) continue;

      // Vérifier jour/mois
      const bdate = new Date(p.birth_date);
      if (bdate.getMonth() + 1 !== todayMonth || bdate.getDate() !== todayDay) continue;

      // Déjà envoyé cette année ?
      if (p.pet_birthday_email_sent_year === thisYear) continue;

      const customer = p.customer as {
        id: string; first_name: string | null; email: string;
        opted_in: boolean; unsubscribed_at: string | null;
      } | null;

      if (!customer?.email || !customer.opted_in || customer.unsubscribed_at) continue;

      // Calculer l'âge
      const petAge = thisYear - bdate.getFullYear();

      try {
        const appUrl = process.env.NEXT_PUBLIC_APP_URL ?? "";
        const optinToken = await signOptinToken(c.shop_id, customer.email, process.env.OPTIN_SECRET ?? "");
        const unsubscribeUrl = `${appUrl}/unsubscribe?token=${optinToken}`;
        const blocksHtml = await renderTemplateBlockEmail(c.shop_id, "birthday", {
          firstName: customer.first_name ?? "",
          shopName: shop.name,
          unsubscribeUrl,
        });
        if (blocksHtml) {
          const from = process.env.RESEND_FROM_EMAIL ?? "noreply@hooklab.eu";
          await new Resend(process.env.RESEND_API_KEY ?? "").emails.send({
            from: `"${shop.name.replace(/"/g, "'")}" <${from}>`,
            to: customer.email,
            subject: c.pet_birthday_subject ?? `🎂 Joyeux anniversaire ${p.name} !`,
            html: blocksHtml,
          });
        } else {
          await sendPetBirthdayEmail({
            to:             customer.email,
            firstName:      customer.first_name ?? "",
            shopName:       shop.name,
            petName:        p.name,
            petAge,
            customSubject:  c.pet_birthday_subject ?? null,
            customMessage:  c.pet_birthday_message ?? null,
            rebookingPhone: shop.rebooking_phone   ?? null,
            unsubscribeUrl,
            headerBgColor:  shop.email_header_bg_color   ?? null,
            headerLogoUrl:  shop.email_header_logo_url   ?? null,
            headerBannerUrl:shop.email_header_banner_url ?? null,
          });
        }

        // Marquer l'année d'envoi
        await admin
          .from("pets")
          .update({ pet_birthday_email_sent_year: thisYear } as any)
          .eq("id", p.id);

        totalSent++;
      } catch (e) {
        errors.push(`pet ${p.id}: ${e}`);
      }
    }
  }

  return NextResponse.json({ sent: totalSent, errors: errors.length ? errors : undefined });
}
