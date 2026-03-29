import { NextRequest, NextResponse } from "next/server";
import { getSupabaseAdminClient } from "@/lib/supabase/admin";
import { sendMonthlyReport } from "@/lib/email/resend";

/**
 * GET /api/cron/monthly-report
 * À appeler le 1er de chaque mois (ex: 08h00) via Vercel Cron.
 * Envoie à chaque gérant(e) un résumé du mois écoulé.
 */
export async function GET(request: NextRequest) {
  const secret = request.headers.get("x-cron-secret");
  if (secret !== process.env.CRON_SECRET) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const admin = getSupabaseAdminClient();

  // Mois dernier
  const now         = new Date();
  const lastMonth   = new Date(now.getFullYear(), now.getMonth() - 1, 1);
  const lastMonthEnd = new Date(now.getFullYear(), now.getMonth(), 1);
  const monthLabel  = lastMonth.toLocaleDateString("fr-FR", { month: "long", year: "numeric" });
  const startIso    = lastMonth.toISOString();
  const endIso      = lastMonthEnd.toISOString();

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
