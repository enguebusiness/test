import { NextRequest, NextResponse } from "next/server";
import { timingSafeEqual } from "crypto";
import { getDb, allShopIds } from "@/lib/db/client";
import { shopKey, decrypt } from "@/lib/db/crypto";
import { sendBreedReminderEmail } from "@/lib/email/resend";

/**
 * GET /api/cron/breed-reminders
 * À appeler chaque matin (ex: 08h00) via Vercel Cron.
 * Pour chaque boutique grooming, liste les animaux dont la prochaine séance
 * est due cette semaine (basé sur la race) et envoie un récap à l'admin.
 */

function getIdealFrequencyDays(breed: string | null): number {
  if (!breed) return 56;
  const b = breed.toLowerCase();
  if (/(bichon|caniche|poodle|yorkie|yorkshire|shih.?tzu|maltais|coton|lhasa|havanese|bolonais)/.test(b)) return 42;
  if (/(schnauzer|westie|cairn|fox.?terrier|jack.?russell)/.test(b)) return 49;
  if (/(golden|labrador|berger|collie|husky|malamute|bouvier|setter|épagneul)/.test(b)) return 70;
  return 56;
}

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

  for (const shopId of shopIds) {
    const db  = getDb(shopId);
    const key = shopKey(shopId);

    const shop = db.prepare(
      "SELECT id, name, slug, shop_type, active FROM shops WHERE id = ? LIMIT 1"
    ).get(shopId) as any;

    if (!shop || shop.shop_type !== "grooming" || !shop.active) continue;

    // Récupérer l'email admin depuis admin_users
    const rawAdmin = db.prepare(
      "SELECT email FROM admin_users WHERE shop_id = ? LIMIT 1"
    ).get(shopId) as any;
    if (!rawAdmin) continue;

    const ownerEmail = decrypt(rawAdmin.email, key);
    if (!ownerEmail) continue;

    // Tous les animaux de la boutique
    const pets = db.prepare(
      "SELECT p.id, p.name, p.breed, p.customer_id FROM pets p WHERE p.shop_id = ?"
    ).all(shopId) as any[];

    if (!pets.length) continue;

    // Dernière visite par animal
    const recentVisits = db.prepare(
      "SELECT pet_id, created_at FROM visits WHERE shop_id = ? AND pet_id IS NOT NULL ORDER BY created_at DESC"
    ).all(shopId) as any[];

    const lastVisitByPet = new Map<string, Date>();
    for (const v of recentVisits) {
      if (v.pet_id && !lastVisitByPet.has(v.pet_id)) {
        lastVisitByPet.set(v.pet_id, new Date(v.created_at));
      }
    }

    const now = Date.now();
    const duePets: Array<{
      petName: string; breed: string | null; ownerName: string;
      daysSinceLast: number; idealFrequency: number;
    }> = [];

    for (const pet of pets) {
      const lastVisit = lastVisitByPet.get(pet.id);
      if (!lastVisit) continue;

      const daysSinceLast = Math.floor((now - lastVisit.getTime()) / 86_400_000);
      const freq = getIdealFrequencyDays(pet.breed);

      if (daysSinceLast >= freq - 7 && daysSinceLast <= freq + 3) {
        // Récupérer le propriétaire
        const rawCustomer = db.prepare(
          "SELECT first_name, last_name FROM customers WHERE id = ? AND shop_id = ? LIMIT 1"
        ).get(pet.customer_id, shopId) as any;

        const firstName = rawCustomer ? decrypt(rawCustomer.first_name, key) : null;
        const lastName  = rawCustomer ? decrypt(rawCustomer.last_name, key) : null;
        const ownerName = [firstName, lastName].filter(Boolean).join(" ") || "Client";
        const petName   = decrypt(pet.name, key) ?? pet.id;

        duePets.push({ petName, breed: pet.breed, ownerName, daysSinceLast, idealFrequency: freq });
      }
    }

    if (duePets.length === 0) continue;

    try {
      await sendBreedReminderEmail({ to: ownerEmail, shopName: shop.name, pets: duePets });
      totalSent++;
    } catch (e) {
      errors.push(`${shopId}: ${e}`);
    }
  }

  return NextResponse.json({ sent: totalSent, errors: errors.length ? errors : undefined });
}
