/**
 * POST /api/admin/campaigns/preview
 * Retourne la répartition des canaux pour une audience donnée.
 *
 * Body:
 * {
 *   segment_type: string | null,
 *   segment_rules: object | null,
 *   has_email: boolean,
 *   has_apple: boolean,
 *   has_web: boolean,
 * }
 *
 * Response:
 * {
 *   total: number,
 *   email: number,   // recevra par email
 *   apple: number,   // recevra par Apple Wallet push
 *   web: number,     // recevra par web push
 *   none: number,    // aucun canal disponible
 * }
 */

import { NextRequest, NextResponse } from "next/server";
import { getSupabaseAdminClient } from "@/lib/supabase/admin";
import { requireAdmin } from "@/lib/auth-guards";

// ─── Audience resolution (copie allégée de dispatch.ts) ─────────────────────

function dates() {
  const now = Date.now();
  return {
    d30:  new Date(now - 30  * 86_400_000).toISOString(),
    d45:  new Date(now - 45  * 86_400_000).toISOString(),
    d60:  new Date(now - 60  * 86_400_000).toISOString(),
    d90:  new Date(now - 90  * 86_400_000).toISOString(),
    d120: new Date(now - 120 * 86_400_000).toISOString(),
    d180: new Date(now - 180 * 86_400_000).toISOString(),
  };
}

type AdminClient = ReturnType<typeof getSupabaseAdminClient>;

async function resolveCustomSegmentIds(admin: AdminClient, shopId: string, customSegId: string): Promise<Set<string>> {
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
    let q = baseQ(); for (const cond of seg.conditions) q = applyCondition(q, cond);
    const { data } = await q.limit(5000);
    return new Set((data ?? []).map((r: { id: string }) => r.id));
  }
  const sets = await Promise.all(seg.conditions.map(cond => {
    let q = baseQ(); q = applyCondition(q, cond);
    return q.limit(5000).then((r: { data: { id: string }[] }) => new Set((r.data ?? []).map(x => x.id)));
  }));
  const result = new Set<string>();
  for (const s of sets) s.forEach((id: string) => result.add(id));
  return result;
}

async function idsForSegment(admin: AdminClient, shopId: string, segId: string): Promise<Set<string>> {
  if (segId.startsWith("custom_segment:")) {
    return resolveCustomSegmentIds(admin, shopId, segId.slice("custom_segment:".length));
  }
  const d = dates();
  const base = () => (admin as any).from("customers").select("id").eq("shop_id", shopId).eq("opted_in", true).is("unsubscribed_at", null);
  let res: { data: { id: string }[] | null };
  switch (segId) {
    case "champions":    res = await base().gte("last_visit_at", d.d30).gte("visit_count", 5); break;
    case "actifs":       res = await base().gte("last_visit_at", d.d60).gte("visit_count", 3); break;
    case "nouveaux":     res = await base().gte("created_at", d.d30); break;
    case "a_risque":     res = await base().gte("visit_count", 3).lt("last_visit_at", d.d60).gte("last_visit_at", d.d90); break;
    case "fantomes":     res = await base().eq("visit_count", 1).lt("last_visit_at", d.d180); break;
    case "a_relancer":   res = await base().lt("last_visit_at", d.d45).gte("last_visit_at", d.d120); break;
    case "perdus":
    case "perdu":        res = await base().lt("last_visit_at", d.d120); break;
    case "sans_wallet":  res = await (admin as any).from("customers").select("id").eq("shop_id", shopId).eq("opted_in", true).is("unsubscribed_at", null).is("apple_push_token", null).is("google_wallet_object_id", null); break;
    default:             res = await base();
  }
  return new Set((res.data ?? []).map(r => r.id));
}

function intersect(sets: Set<string>[]): Set<string> {
  if (!sets.length) return new Set();
  return sets.reduce((acc, s) => new Set([...acc].filter(id => s.has(id))));
}
function union(sets: Set<string>[]): Set<string> {
  const out = new Set<string>(); for (const s of sets) s.forEach(id => out.add(id)); return out;
}

async function resolveAudienceIds(admin: AdminClient, shopId: string, segmentType: string | null, segmentRules: any): Promise<string[]> {
  if (segmentType === "specific" && segmentRules?.customer_ids?.length) {
    return segmentRules.customer_ids as string[];
  }
  if (segmentType === "custom" && segmentRules?.conditions?.length) {
    const { conditions, operators, operator: globalOp } = segmentRules;
    const sets = await Promise.all(conditions.map((c: { type: string; value: string }) =>
      c.type === "tag"
        ? (admin as any).from("visits").select("customer_id").eq("shop_id", shopId).contains("tags", [c.value]).then((r: { data: { customer_id: string }[] }) => new Set((r.data ?? []).map(x => x.customer_id)))
        : idsForSegment(admin, shopId, c.value)
    ));
    if (operators && operators.length === sets.length - 1) {
      let result = sets[0];
      for (let i = 1; i < sets.length; i++) {
        result = operators[i - 1] === "or" ? union([result, sets[i]]) : intersect([result, sets[i]]);
      }
      return [...result];
    }
    return [...(globalOp === "or" ? union(sets) : intersect(sets))];
  }
  if (segmentType && segmentType !== "tous") {
    return [...(await idsForSegment(admin, shopId, segmentType))];
  }
  const { data } = await (admin as any).from("customers").select("id").eq("shop_id", shopId).eq("opted_in", true).is("unsubscribed_at", null);
  return (data ?? []).map((r: { id: string }) => r.id);
}

// ─── Route ───────────────────────────────────────────────────────────────────

export async function POST(request: NextRequest) {
  const { error: authError, ctx } = await requireAdmin();
  if (authError) return authError;
  const { shopId } = ctx!;
  const admin = getSupabaseAdminClient();

  const body = await request.json() as {
    segment_type?: string | null;
    segment_rules?: any;
    has_email?: boolean;
    has_apple?: boolean;
    has_web?: boolean;
  };

  const hasEmail = body.has_email ?? false;
  const hasApple = body.has_apple ?? false;
  const hasWeb   = body.has_web   ?? false;

  // Résoudre l'audience
  const audienceIds = await resolveAudienceIds(admin, shopId, body.segment_type ?? null, body.segment_rules ?? null);
  if (!audienceIds.length) {
    return NextResponse.json({ total: 0, email: 0, apple: 0, web: 0, none: 0 });
  }

  // Charger les colonnes pertinentes pour tous les clients de l'audience (par chunks de 500)
  type CustomerRow = { id: string; email: string | null; opted_in: boolean; unsubscribed_at: string | null; apple_push_token: string | null };
  let customers: CustomerRow[] = [];
  for (let i = 0; i < audienceIds.length; i += 500) {
    const chunk = audienceIds.slice(i, i + 500);
    const { data } = await (admin as any)
      .from("customers")
      .select("id, email, opted_in, unsubscribed_at, apple_push_token")
      .in("id", chunk)
      .eq("shop_id", shopId);
    customers = customers.concat(data ?? []);
  }

  // Clients avec web push subscription
  const webPushIds = new Set<string>();
  if (hasWeb && customers.length > 0) {
    for (let i = 0; i < customers.length; i += 500) {
      const chunk = customers.slice(i, i + 500).map(c => c.id);
      const { data } = await (admin as any)
        .from("push_subscriptions")
        .select("customer_id")
        .in("customer_id", chunk)
        .eq("shop_id", shopId);
      for (const row of (data ?? [])) webPushIds.add(row.customer_id);
    }
  }

  let emailCount = 0, appleCount = 0, webCount = 0, noneCount = 0;

  for (const c of customers) {
    const canEmail = hasEmail && !!c.email && c.opted_in && !c.unsubscribed_at;
    const canApple = hasApple && !!c.apple_push_token;
    const canWeb   = hasWeb   && webPushIds.has(c.id);

    // Priorité : Apple push > Web push pour éviter double notification push
    // Email est toujours envoyé s'il est disponible (canal différent)
    if (canEmail) emailCount++;
    if (canApple) appleCount++;
    else if (canWeb) webCount++; // web push seulement si pas de Apple push

    if (!canEmail && !canApple && !canWeb) noneCount++;
  }

  return NextResponse.json({
    total: customers.length,
    email: emailCount,
    apple: appleCount,
    web:   webCount,
    none:  noneCount,
  });
}
