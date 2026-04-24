import { NextRequest, NextResponse } from "next/server";
import { timingSafeEqual } from "crypto";
import { getDb, allShopIds } from "@/lib/db/client";
import { shopKey, decrypt } from "@/lib/db/crypto";
import { sendPetBirthdayEmail } from "@/lib/email/resend";
import { signOptinToken , getAppUrl} from "@/lib/utils";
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

  const shopIds = allShopIds();
  let totalSent = 0;
  const errors: string[] = [];

  const { year: thisYear, month: todayMonth, day: todayDay } = parisYMD();
  const maxAge     = 11;
  const minBirthYear = thisYear - maxAge;

  for (const shopId of shopIds) {
    const db  = getDb(shopId);
    const key = shopKey(shopId);

    const shop = db.prepare(
      "SELECT id, name, shop_type, active, rebooking_phone, email_header_bg_color, email_header_logo_url, email_header_banner_url FROM shops WHERE id = ? LIMIT 1"
    ).get(shopId) as any;

    if (!shop || shop.shop_type !== "grooming" || !shop.active) continue;

    const config = db.prepare(
      "SELECT pet_birthday_enabled, pet_birthday_subject, pet_birthday_message FROM automation_configs WHERE shop_id = ? LIMIT 1"
    ).get(shopId) as any;

    if (!config || !config.pet_birthday_enabled) continue;

    // Animaux avec date de naissance après l'année minimale
    const pets = db.prepare(`
      SELECT p.id, p.name, p.birth_date, p.customer_id, p.pet_birthday_email_sent_year
      FROM pets p
      WHERE p.shop_id = ?
        AND p.birth_date IS NOT NULL
        AND p.birth_date > ?
    `).all(shopId, `${minBirthYear}-01-01`) as any[];

    for (const pet of pets) {
      if (!pet.birth_date) continue;

      const bdate = new Date(pet.birth_date);
      if (bdate.getMonth() + 1 !== todayMonth || bdate.getDate() !== todayDay) continue;
      if (pet.pet_birthday_email_sent_year === thisYear) continue;

      if (!pet.customer_id) continue;
      const rawCustomer = db.prepare(
        "SELECT id, email, first_name, opted_in, unsubscribed_at FROM customers WHERE id = ? AND shop_id = ? LIMIT 1"
      ).get(pet.customer_id, shopId) as any;

      if (!rawCustomer) continue;

      const customerEmail     = decrypt(rawCustomer.email, key);
      const customerFirstName = decrypt(rawCustomer.first_name, key);

      if (!customerEmail || !rawCustomer.opted_in || rawCustomer.unsubscribed_at) continue;

      const petName = decrypt(pet.name, key) ?? "";
      const petAge  = thisYear - bdate.getFullYear();

      try {
        const appUrl = getAppUrl();
        const optinToken = await signOptinToken(shopId, customerEmail, process.env.OPTIN_SECRET ?? "");
        const unsubscribeUrl = `${appUrl}/unsubscribe?token=${optinToken}`;

        const blocksHtml = await renderTemplateBlockEmail(shopId, "birthday", {
          firstName: customerFirstName ?? "",
          shopName: shop.name,
          unsubscribeUrl,
        });

        if (blocksHtml) {
          const from = process.env.RESEND_FROM_EMAIL ?? "noreply@hooklab.eu";
          const rawSubject = config.pet_birthday_subject ?? `🎂 Joyeux anniversaire ${petName} !`;
          const subject = rawSubject
            .replace(/\{firstName\}/g, customerFirstName ?? "")
            .replace(/\{petName\}/g,   petName)
            .replace(/\{shopName\}/g,  shop.name);
          await new Resend(process.env.RESEND_API_KEY ?? "").emails.send({
            from: `"${shop.name.replace(/"/g, "'")}" <${from}>`,
            to: customerEmail,
            subject,
            html: blocksHtml,
          });
        } else {
          await sendPetBirthdayEmail({
            to:             customerEmail,
            firstName:      customerFirstName ?? "",
            shopName:       shop.name,
            petName,
            petAge,
            customSubject:  config.pet_birthday_subject ?? null,
            customMessage:  config.pet_birthday_message ?? null,
            rebookingPhone: shop.rebooking_phone   ?? null,
            unsubscribeUrl,
            headerBgColor:  shop.email_header_bg_color   ?? null,
            headerLogoUrl:  shop.email_header_logo_url   ?? null,
            headerBannerUrl: shop.email_header_banner_url ?? null,
          });
        }

        db.prepare(
          "UPDATE pets SET pet_birthday_email_sent_year = ? WHERE id = ?"
        ).run(thisYear, pet.id);

        totalSent++;
      } catch (e) {
        errors.push(`pet ${pet.id}: ${e}`);
      }
    }
  }

  return NextResponse.json({ sent: totalSent, errors: errors.length ? errors : undefined });
}
