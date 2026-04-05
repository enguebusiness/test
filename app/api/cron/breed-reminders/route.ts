import { NextRequest, NextResponse } from "next/server";
import { timingSafeEqual } from "crypto";
import { getSupabaseAdminClient } from "@/lib/supabase/admin";
import { sendBreedReminderEmail } from "@/lib/email/resend";

/**
 * GET /api/cron/breed-reminders
 * À appeler chaque matin (ex: 08h00) via Vercel Cron.
 * Pour chaque boutique grooming, liste les animaux dont la prochaine séance
 * est due cette semaine (basé sur la race) et envoie un récap au propriétaire.
 */

function getIdealFrequencyDays(breed: string | null): number {
  if (!breed) return 56;
  const b = breed.toLowerCase();
  if (/(bichon|caniche|poodle|yorkie|yorkshire|shih.?tzu|maltais|coton|lhasa|havanese|bolonais)/.test(b)) return 42;
  if (/(schnauzer|westie|cairn|fox.?terrier|jack.?russell)/.test(b)) return 49;
  if (/(golden|labrador|berger|collie|husky|malamute|bouvier|setter|épagneul)/.test(b)) return 70;
  return 56; // 8 semaines par défaut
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

  const admin = getSupabaseAdminClient();

  // Boutiques grooming actives
  const { data: shops } = await admin
    .from("shops")
    .select("id, name, slug")
    .eq("shop_type", "grooming")
    .eq("active", true);

  if (!shops?.length) return NextResponse.json({ sent: 0 });

  let totalSent = 0;
  const errors: string[] = [];

  for (const shop of shops) {
    // Trouver l'email de l'admin
    const { data: { users } } = await admin.auth.admin.listUsers({ perPage: 1000 });
    const ownerEmail = users.find(
      (u) => u.app_metadata?.shop_id === shop.id && u.app_metadata?.role === "admin"
    )?.email ?? null;

    if (!ownerEmail) continue;

    // Récupérer tous les animaux de la boutique avec leur propriétaire
    const { data: pets } = await admin
      .from("pets")
      .select("id, name, breed, customer_id, customers(first_name, last_name)")
      .eq("shop_id", shop.id);

    if (!pets?.length) continue;

    // Dernière visite par animal
    const { data: recentVisits } = await admin
      .from("visits")
      .select("pet_id, created_at")
      .eq("shop_id", shop.id)
      .not("pet_id", "is", null)
      .order("created_at", { ascending: false });

    const lastVisitByPet = new Map<string, Date>();
    for (const v of recentVisits ?? []) {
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
      if (!lastVisit) continue; // Jamais venu, géré par re-engagement

      const daysSinceLast = Math.floor((now - lastVisit.getTime()) / 86_400_000);
      const freq = getIdealFrequencyDays(pet.breed);

      // Fenêtre : due dans les 7 prochains jours (freq - 7 ≤ days ≤ freq + 3)
      if (daysSinceLast >= freq - 7 && daysSinceLast <= freq + 3) {
        const c = (pet as any).customers;
        const ownerName = [c?.first_name, c?.last_name].filter(Boolean).join(" ") || "Client";
        duePets.push({ petName: pet.name, breed: pet.breed, ownerName, daysSinceLast, idealFrequency: freq });
      }
    }

    if (duePets.length === 0) continue;

    try {
      await sendBreedReminderEmail({ to: ownerEmail, shopName: shop.name, pets: duePets });
      totalSent++;
    } catch (e) {
      errors.push(`${shop.id}: ${e}`);
    }
  }

  return NextResponse.json({ sent: totalSent, errors: errors.length ? errors : undefined });
}
