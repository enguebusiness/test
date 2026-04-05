import { NextRequest, NextResponse } from "next/server";
import { getSupabaseServerClient, getShopId } from "@/lib/supabase/server";
import { getSupabaseAdminClient } from "@/lib/supabase/admin";

/**
 * GET /api/admin/visits-chart?period=7|30|90
 * Retourne visites + inscriptions par jour pour la période demandée.
 */
export async function GET(request: NextRequest) {
  const supabase = await getSupabaseServerClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user || user.app_metadata?.role !== "admin") {
    return NextResponse.json({ error: "Non autorisé" }, { status: 403 });
  }

  const shopId = await getShopId();
  if (!shopId) return NextResponse.json({ error: "Boutique non configurée" }, { status: 403 });

  const period = Math.min(90, Math.max(7, parseInt(request.nextUrl.searchParams.get("period") ?? "30", 10)));
  const admin = getSupabaseAdminClient();
  const since = new Date(Date.now() - period * 86_400_000).toISOString();

  const [visitsRes, signupsRes] = await Promise.all([
    (admin as any).from("visits").select("created_at").eq("shop_id", shopId).gte("created_at", since).limit(5000),
    (admin as any).from("customers").select("created_at").eq("shop_id", shopId).gte("created_at", since).limit(5000),
  ]);

  // Group by date (YYYY-MM-DD)
  function groupByDay(rows: { created_at: string }[]) {
    const map: Record<string, number> = {};
    for (const r of rows ?? []) {
      const d = r.created_at.slice(0, 10);
      map[d] = (map[d] ?? 0) + 1;
    }
    return map;
  }

  const visitsByDay = groupByDay(visitsRes.data ?? []);
  const signupsByDay = groupByDay(signupsRes.data ?? []);

  // Build ordered date array
  const dates: string[] = [];
  for (let i = period - 1; i >= 0; i--) {
    dates.push(new Date(Date.now() - i * 86_400_000).toISOString().slice(0, 10));
  }

  const visits = dates.map(d => ({ date: d, count: visitsByDay[d] ?? 0 }));
  const signups = dates.map(d => ({ date: d, count: signupsByDay[d] ?? 0 }));

  return NextResponse.json({
    visits,
    signups,
    totals: {
      visits: visits.reduce((s, d) => s + d.count, 0),
      signups: signups.reduce((s, d) => s + d.count, 0),
    },
  });
}
