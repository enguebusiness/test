import { NextRequest, NextResponse } from "next/server";
import { getSupabaseServerClient, getShopId } from "@/lib/supabase/server";
import { getSupabaseAdminClient } from "@/lib/supabase/admin";

// ─── Helpers ─────────────────────────────────────────────────────────────────

function dates() {
  const now = Date.now();
  return {
    d7:   new Date(now - 7   * 86_400_000).toISOString(),
    d30:  new Date(now - 30  * 86_400_000).toISOString(),
    d45:  new Date(now - 45  * 86_400_000).toISOString(),
    d60:  new Date(now - 60  * 86_400_000).toISOString(),
    d90:  new Date(now - 90  * 86_400_000).toISOString(),
    d120: new Date(now - 120 * 86_400_000).toISOString(),
    d180: new Date(now - 180 * 86_400_000).toISOString(),
  };
}

async function resolveCustomSegmentIds(
  admin: ReturnType<typeof getSupabaseAdminClient>,
  shopId: string,
  customSegId: string,
): Promise<Set<string>> {
  const { data: shopData } = await (admin as any).from("shops").select("custom_segments").eq("id", shopId).single();
  const segs = (shopData?.custom_segments ?? []) as import("@/app/(admin)/segments/segment-definitions").CustomSegmentDef[];
  const seg = segs.find(s => s.id === customSegId);
  if (!seg || seg.conditions.length === 0) return new Set();

  function daysAgo(n: number) { return new Date(Date.now() - n * 86_400_000).toISOString(); }
  function applyCondition(q: any, cond: import("@/app/(admin)/segments/segment-definitions").CustomCondition) {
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
  const baseQ = () => (admin as any).from("customers").select("id").eq("shop_id", shopId).eq("opted_in", true).is("unsubscribed_at", null);

  if (seg.operator === "and") {
    let q = baseQ();
    for (const cond of seg.conditions) q = applyCondition(q, cond);
    const { data } = await q.limit(5000);
    return new Set((data ?? []).map((r: { id: string }) => r.id));
  }
  // OR
  const sets = await Promise.all(seg.conditions.map(cond => {
    let q = baseQ();
    q = applyCondition(q, cond);
    return q.limit(5000).then((r: { data: { id: string }[] }) => new Set((r.data ?? []).map(x => x.id)));
  }));
  const result = new Set<string>();
  for (const s of sets) s.forEach((id: string) => result.add(id));
  return result;
}

async function getIdsForSegment(
  admin: ReturnType<typeof getSupabaseAdminClient>,
  shopId: string,
  segmentId: string
): Promise<Set<string>> {
  // custom segment ?
  if (segmentId.startsWith("custom_segment:")) {
    return resolveCustomSegmentIds(admin, shopId, segmentId.slice("custom_segment:".length));
  }

  const d = dates();

  const base = () => (admin as any)
    .from("customers")
    .select("id")
    .eq("shop_id", shopId)
    .eq("opted_in", true)
    .is("unsubscribed_at", null);

  let res: { data: { id: string }[] | null };

  switch (segmentId) {
    case "champions":
      res = await base().gte("last_visit_at", d.d30).gte("visit_count", 5);
      break;
    case "actifs":
      res = await base().gte("last_visit_at", d.d60).gte("visit_count", 3);
      break;
    case "nouveaux":
      res = await base().gte("created_at", d.d30);
      break;
    case "a_risque":
      res = await base().gte("visit_count", 3).lt("last_visit_at", d.d60).gte("last_visit_at", d.d90);
      break;
    case "fantomes":
      res = await base().eq("visit_count", 1).lt("last_visit_at", d.d180);
      break;
    case "a_relancer":
      res = await base().lt("last_visit_at", d.d45).gte("last_visit_at", d.d120);
      break;
    case "perdus":
    case "perdu":
      res = await base().lt("last_visit_at", d.d120);
      break;
    case "proches_graal": {
      const { data: rewards } = await (admin as any)
        .from("loyalty_rewards")
        .select("points_cost")
        .eq("shop_id", shopId)
        .eq("active", true)
        .order("points_cost", { ascending: true })
        .limit(1);
      const minCost: number = (rewards?.[0] as any)?.points_cost ?? 0;
      if (!minCost) return new Set();
      const threshold = Math.floor(minCost * 0.8);
      res = await (admin as any)
        .from("customers")
        .select("id")
        .eq("shop_id", shopId)
        .eq("opted_in", true)
        .is("unsubscribed_at", null)
        .gte("points_balance", threshold)
        .lt("points_balance", minCost);
      break;
    }
    case "anniversaire_imminent": {
      const now = Date.now();
      const days: string[] = [];
      for (let i = 0; i < 7; i++) {
        const day = new Date(now + i * 86_400_000);
        days.push(`${String(day.getMonth() + 1).padStart(2, "0")}-${String(day.getDate()).padStart(2, "0")}`);
      }
      res = await (admin as any)
        .from("customers")
        .select("id")
        .eq("shop_id", shopId)
        .eq("opted_in", true)
        .is("unsubscribed_at", null)
        .in("birth_month_day", days);
      break;
    }
    case "sans_wallet":
      res = await (admin as any)
        .from("customers")
        .select("id")
        .eq("shop_id", shopId)
        .eq("opted_in", true)
        .is("unsubscribed_at", null)
        .is("apple_push_token", null)
        .is("google_wallet_object_id", null);
      break;
    default:
      // "tous" or unknown → all opted-in
      res = await base();
  }

  return new Set((res.data ?? []).map(r => r.id));
}

async function getIdsForTag(
  admin: ReturnType<typeof getSupabaseAdminClient>,
  shopId: string,
  tag: string
): Promise<Set<string>> {
  const { data } = await (admin as any)
    .from("visits")
    .select("customer_id")
    .eq("shop_id", shopId)
    .contains("tags", [tag]);
  return new Set((data ?? []).map((r: { customer_id: string }) => r.customer_id));
}

function intersect(sets: Set<string>[]): Set<string> {
  if (!sets.length) return new Set();
  return sets.reduce((acc, s) => new Set([...acc].filter(id => s.has(id))));
}

function union(sets: Set<string>[]): Set<string> {
  const result = new Set<string>();
  for (const s of sets) s.forEach(id => result.add(id));
  return result;
}

// ─── Auth helper ──────────────────────────────────────────────────────────────

async function authenticate(request: NextRequest) {
  const supabase = await getSupabaseServerClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) return null;
  const shopId = await getShopId();
  if (!shopId) return null;
  return { user, shopId, admin: getSupabaseAdminClient() };
}

// ─── GET — simple single-segment or legacy category ──────────────────────────

/**
 * GET /api/admin/campaigns/estimate?segment=champions
 *   OR ?category=Robes  (legacy)
 */
export async function GET(request: NextRequest) {
  const auth = await authenticate(request);
  if (!auth) return NextResponse.json({ error: "Non autorisé" }, { status: 401 });

  const { shopId, admin } = auth;
  const { searchParams } = request.nextUrl;
  const segment  = searchParams.get("segment");
  const category = searchParams.get("category");

  if (segment) {
    const ids = await getIdsForSegment(admin, shopId, segment);
    return NextResponse.json({ count: ids.size, segment });
  }

  // ── Legacy category targeting ────────────────────────────────────────────
  const d = dates();

  if (!category) {
    const { count } = await (admin as any)
      .from("customers")
      .select("id", { count: "exact", head: true })
      .eq("shop_id", shopId)
      .eq("opted_in", true)
      .is("unsubscribed_at", null)
      .gte("last_visit_at", d.d120);
    return NextResponse.json({ count: count ?? 0, category: null, label: "Tous les clients actifs" });
  }

  const { data: matchingVisits } = await (admin as any)
    .from("visits")
    .select("customer_id")
    .eq("shop_id", shopId)
    .contains("tags", [category]);

  const customerIds = [...new Set((matchingVisits ?? []).map((v: { customer_id: string }) => v.customer_id))];
  if (!customerIds.length) {
    return NextResponse.json({ count: 0, category, label: `Clients "${category}"` });
  }

  const { count } = await (admin as any)
    .from("customers")
    .select("id", { count: "exact", head: true })
    .eq("shop_id", shopId)
    .eq("opted_in", true)
    .is("unsubscribed_at", null)
    .gte("last_visit_at", d.d120)
    .in("id", customerIds);

  return NextResponse.json({ count: count ?? 0, category, label: `Clients "${category}" actifs` });
}

// ─── POST — compound multi-condition query ────────────────────────────────────

/**
 * POST /api/admin/campaigns/estimate
 * Body: {
 *   conditions: Array<{ type: "rfm" | "tag"; value: string }>,
 *   operator: "and" | "or"
 * }
 */
export async function POST(request: NextRequest) {
  const auth = await authenticate(request);
  if (!auth) return NextResponse.json({ error: "Non autorisé" }, { status: 401 });

  const { shopId, admin } = auth;

  const body = await request.json() as {
    conditions?: { type: "rfm" | "tag"; value: string }[];
    operator?: "and" | "or";
  };

  const conditions = body.conditions ?? [];
  const operator = body.operator === "or" ? "or" : "and";

  if (!conditions.length) {
    // No conditions → all opted-in
    const { count } = await (admin as any)
      .from("customers")
      .select("id", { count: "exact", head: true })
      .eq("shop_id", shopId)
      .eq("opted_in", true)
      .is("unsubscribed_at", null);
    return NextResponse.json({ count: count ?? 0 });
  }

  // Evaluate each condition in parallel
  const sets = await Promise.all(
    conditions.map(c =>
      c.type === "tag"
        ? getIdsForTag(admin, shopId, c.value)
        : getIdsForSegment(admin, shopId, c.value)
    )
  );

  const result = operator === "or" ? union(sets) : intersect(sets);
  return NextResponse.json({ count: result.size, operator, conditions });
}
