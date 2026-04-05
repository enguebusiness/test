import { NextRequest, NextResponse } from "next/server";
import { getSupabaseServerClient, getShopId } from "@/lib/supabase/server";
import { getSupabaseAdminClient } from "@/lib/supabase/admin";
import type { CustomSegmentDef, CustomCondition } from "@/app/(admin)/segments/segment-definitions";

interface Params { params: Promise<{ segId: string }> }

function daysAgo(n: number) {
  return new Date(Date.now() - n * 86_400_000).toISOString();
}

/** Résout une liste d'IDs pour un segment built-in */
async function resolveBuiltin(admin: ReturnType<typeof getSupabaseAdminClient>, shopId: string, segId: string): Promise<string[] | null> {
  const now = Date.now();
  const d = {
    d7:   new Date(now - 7   * 86_400_000).toISOString(),
    d30:  new Date(now - 30  * 86_400_000).toISOString(),
    d45:  new Date(now - 45  * 86_400_000).toISOString(),
    d60:  new Date(now - 60  * 86_400_000).toISOString(),
    d90:  new Date(now - 90  * 86_400_000).toISOString(),
    d120: new Date(now - 120 * 86_400_000).toISOString(),
    d180: new Date(now - 180 * 86_400_000).toISOString(),
  };
  const base = () => (admin as any).from("customers").select("id, first_name, last_name, email, visit_count, last_visit_at")
    .eq("shop_id", shopId).eq("opted_in", true).is("unsubscribed_at", null);

  let q;
  switch (segId) {
    case "champions":  q = base().gte("last_visit_at", d.d30).gte("visit_count", 5); break;
    case "actifs":     q = base().gte("last_visit_at", d.d60).gte("visit_count", 3); break;
    case "nouveaux":   q = base().gte("created_at", d.d30); break;
    case "a_risque":   q = base().gte("visit_count", 3).lt("last_visit_at", d.d60).gte("last_visit_at", d.d90); break;
    case "fantomes":   q = base().eq("visit_count", 1).lt("last_visit_at", d.d180); break;
    case "a_relancer": q = base().lt("last_visit_at", d.d45).gte("last_visit_at", d.d120); break;
    case "perdus":     q = base().lt("last_visit_at", d.d120); break;
    case "sans_wallet":
      q = (admin as any).from("customers").select("id, first_name, last_name, email, visit_count, last_visit_at")
        .eq("shop_id", shopId).eq("opted_in", true).is("unsubscribed_at", null)
        .is("apple_push_token", null).is("google_wallet_object_id", null);
      break;
    case "anniversaire_imminent": {
      const upcoming: string[] = [];
      for (let i = 0; i < 7; i++) {
        const day = new Date(now + i * 86_400_000);
        upcoming.push(`${String(day.getMonth() + 1).padStart(2, "0")}-${String(day.getDate()).padStart(2, "0")}`);
      }
      q = base().in("birth_month_day", upcoming);
      break;
    }
    case "proches_graal": {
      const { data: rewards } = await (admin as any).from("loyalty_rewards").select("points_cost")
        .eq("shop_id", shopId).eq("active", true).order("points_cost", { ascending: true }).limit(1);
      const minCost = (rewards?.[0] as any)?.points_cost ?? 0;
      if (!minCost) return [];
      q = base().gte("points_balance", Math.floor(minCost * 0.8)).lt("points_balance", minCost);
      break;
    }
    default: return null;
  }

  const { data } = await q.limit(200).order("last_visit_at", { ascending: false, nullsFirst: false });
  return data ?? [];
}

/** Applique une condition à une query Supabase */
function applyCondition(q: any, cond: CustomCondition): any {
  switch (cond.op) {
    case "visit_count_gte":     return q.gte("visit_count", cond.value);
    case "last_visit_lte_days": return q.gte("last_visit_at", daysAgo(cond.value));
    case "last_visit_gte_days": return q.lt("last_visit_at", daysAgo(cond.value));
    case "created_lte_days":    return q.gte("created_at", daysAgo(cond.value));
    case "points_gte":          return q.gte("points_balance", cond.value);
    case "points_lte":          return q.lte("points_balance", cond.value);
    default: return q;
  }
}

/** Résout un segment custom en liste de clients */
async function resolveCustom(admin: ReturnType<typeof getSupabaseAdminClient>, shopId: string, seg: CustomSegmentDef) {
  if (seg.conditions.length === 0) return [];

  if (seg.operator === "and") {
    // Toutes les conditions sur la même query
    let q = (admin as any).from("customers")
      .select("id, first_name, last_name, email, visit_count, last_visit_at")
      .eq("shop_id", shopId).eq("opted_in", true).is("unsubscribed_at", null);
    for (const cond of seg.conditions) q = applyCondition(q, cond);
    const { data } = await q.limit(200).order("last_visit_at", { ascending: false, nullsFirst: false });
    return data ?? [];
  }

  // OR : union des résultats de chaque condition
  const results = await Promise.all(
    seg.conditions.map(cond => {
      let q = (admin as any).from("customers")
        .select("id, first_name, last_name, email, visit_count, last_visit_at")
        .eq("shop_id", shopId).eq("opted_in", true).is("unsubscribed_at", null);
      q = applyCondition(q, cond);
      return q.limit(200).order("last_visit_at", { ascending: false, nullsFirst: false })
        .then((r: { data: any[] }) => r.data ?? []);
    })
  );
  const seen = new Set<string>();
  const merged: any[] = [];
  for (const arr of results) {
    for (const c of arr) {
      if (!seen.has(c.id)) { seen.add(c.id); merged.push(c); }
    }
  }
  return merged;
}

export async function GET(request: NextRequest, { params }: Params) {
  const { segId } = await params;
  const supabase = await getSupabaseServerClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user || user.app_metadata?.role !== "admin") {
    return NextResponse.json({ error: "Non autorisé" }, { status: 403 });
  }
  const shopId = await getShopId();
  if (!shopId) return NextResponse.json({ error: "Boutique non configurée" }, { status: 403 });
  const admin = getSupabaseAdminClient();

  // Tenter builtin d'abord
  const builtin = await resolveBuiltin(admin, shopId, segId);
  if (builtin !== null) {
    return NextResponse.json({ customers: builtin, total: builtin.length });
  }

  // Sinon, chercher dans les custom segments
  const { data: shopData } = await (admin as any).from("shops").select("custom_segments").eq("id", shopId).single();
  const customSegs: CustomSegmentDef[] = shopData?.custom_segments ?? [];
  const seg = customSegs.find(s => s.id === segId);
  if (!seg) return NextResponse.json({ error: "Segment introuvable" }, { status: 404 });

  const customers = await resolveCustom(admin, shopId, seg);
  return NextResponse.json({ customers, total: customers.length });
}
