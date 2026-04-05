import { NextRequest, NextResponse } from "next/server";
import { timingSafeEqual } from "crypto";
import { getSupabaseAdminClient } from "@/lib/supabase/admin";
import { sendMonthlyReport } from "@/lib/email/resend";
import { parisYMD, parisMidnight, PARIS_TZ } from "@/lib/paris-date";

/**
 * GET /api/cron/monthly-report
 * À appeler le 1er de chaque mois (ex: 08h00) via Vercel Cron.
 * Envoie à chaque gérant(e) un résumé du mois écoulé.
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

  // Mois dernier (heure de Paris, DST-aware)
  const { year, month } = parisYMD();
  // Dernier mois : on prend le 1er du mois précédent à minuit Paris
  // Date.UTC avec month-2 (month est 1-indexé) gère le débordement vers décembre de l'année précédente
  const lmNoon   = new Date(Date.UTC(year, month - 2, 1, 12));
  const { year: lmY, month: lmM } = parisYMD(lmNoon);
  const startIso = parisMidnight(lmY, lmM, 1).toISOString();
  const endIso   = parisMidnight(year, month, 1).toISOString();
  const monthLabel = new Date(startIso).toLocaleDateString("fr-FR", {
    month: "long", year: "numeric", timeZone: PARIS_TZ,
  });

  // Toutes les boutiques actives
  const { data: shops } = await admin
    .from("shops")
    .select("id, name")
    .eq("active", true);

  if (!shops?.length) return NextResponse.json({ sent: 0 });

  let totalSent = 0;
  const errors: string[] = [];

  // Récupérer tous les admins en une seule fois
  const { data: { users } } = await admin.auth.admin.listUsers({ perPage: 1000 });

  for (const shop of shops) {
    const ownerEmail = users.find(
      (u) => u.app_metadata?.shop_id === shop.id && u.app_metadata?.role === "admin"
    )?.email ?? null;

    if (!ownerEmail) continue;

    const [newCustomersRes, totalVisitsRes, vouchersIssuedRes, vouchersRedeemedRes] = await Promise.all([
      admin.from("customers").select("id", { count: "exact", head: true })
        .eq("shop_id", shop.id).gte("created_at", startIso).lt("created_at", endIso),
      admin.from("visits").select("id", { count: "exact", head: true })
        .eq("shop_id", shop.id).gte("created_at", startIso).lt("created_at", endIso),
      admin.from("vouchers").select("id", { count: "exact", head: true })
        .eq("shop_id", shop.id).gte("created_at", startIso).lt("created_at", endIso),
      admin.from("vouchers").select("id", { count: "exact", head: true })
        .eq("shop_id", shop.id).not("redeemed_at", "is", null)
        .gte("redeemed_at", startIso).lt("redeemed_at", endIso),
    ]);

    try {
      await sendMonthlyReport({
        to:               ownerEmail,
        shopName:         shop.name,
        month:            monthLabel,
        newCustomers:     newCustomersRes.count ?? 0,
        totalVisits:      totalVisitsRes.count ?? 0,
        vouchersIssued:   vouchersIssuedRes.count ?? 0,
        vouchersRedeemed: vouchersRedeemedRes.count ?? 0,
      });
      totalSent++;
    } catch (e) {
      errors.push(`${shop.id}: ${e}`);
    }
  }

  return NextResponse.json({ sent: totalSent, errors: errors.length ? errors : undefined });
}
