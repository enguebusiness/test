import { NextRequest, NextResponse } from "next/server";
import { getSupabaseAdminClient } from "@/lib/supabase/admin";
import { mapItemsToTags, generateDefaultRules, type CategoryRule } from "@/lib/campaigns/product-mapper";
import { requireAuth } from "@/lib/auth-guards";

/**
 * POST /api/admin/pos/assign
 * Body: { transactionId: string, customerId: string }
 * Attribue une transaction POS à un client → crée une visite + crédite les points.
 *
 * POST /api/admin/pos/assign { transactionId, action: "ignore" }
 * Ignore une transaction (ne la reproposer plus).
 *
 * Accessible aux sellers (pas uniquement aux admins) — leur rôle principal.
 * La sécurité repose sur la validation shop_id à chaque requête DB.
 */
export async function POST(request: NextRequest) {
  const { error: authError, ctx } = await requireAuth();
  if (authError) return authError;
  const { user, shopId } = ctx!;

  const { transactionId, customerId, action } = await request.json();
  if (!transactionId) return NextResponse.json({ error: "transactionId requis" }, { status: 400 });

  const admin = getSupabaseAdminClient();

  // Vérifier que la transaction existe et appartient au shop
  const { data: tx } = await (admin as any)
    .from("pos_transactions")
    .select("*")
    .eq("id", transactionId)
    .eq("shop_id", shopId)
    .eq("status", "pending")
    .maybeSingle();

  if (!tx) return NextResponse.json({ error: "Transaction introuvable ou déjà traitée" }, { status: 404 });

  // Action "ignore" — marquer comme ignorée
  if (action === "ignore") {
    await (admin as any)
      .from("pos_transactions")
      .update({ status: "ignored", matched_at: new Date().toISOString() })
      .eq("id", transactionId);
    return NextResponse.json({ success: true, action: "ignored" });
  }

  // Attribution à un client
  if (!customerId) return NextResponse.json({ error: "customerId requis" }, { status: 400 });

  // Vérifier que le client appartient au shop
  const { data: customer } = await admin
    .from("customers")
    .select("id, visit_count, points_balance")
    .eq("id", customerId)
    .eq("shop_id", shopId)
    .maybeSingle();

  if (!customer) return NextResponse.json({ error: "Client introuvable" }, { status: 404 });

  // Mapper les produits vers les catégories de la boutique
  const sellerName = user.user_metadata?.name ?? user.email?.split("@")[0] ?? "Caisse";
  const items = tx.items ?? [];

  // Charger les règles de mapping + les tags par défaut + loyalty_mode
  const [rulesRes, shopRes] = await Promise.all([
    (admin as any).from("product_category_rules").select("category, keywords").eq("shop_id", shopId),
    admin.from("shops").select("visit_tags, loyalty_mode").eq("id", shopId).single(),
  ]);
  const rules: CategoryRule[] = (rulesRes.data ?? []) as CategoryRule[];
  const shopData = shopRes.data as any;
  const visitTags: string[] = shopData?.visit_tags ?? [];
  const loyaltyMode: "visits" | "points" = shopData?.loyalty_mode === "points" ? "points" : "visits";

  // Si pas de règles → générer depuis les tags
  const effectiveRules = rules.length > 0 ? rules : generateDefaultRules(visitTags);
  const tags = mapItemsToTags(items, effectiveRules, visitTags);

  const { data: visit, error: visitErr } = await admin
    .from("visits")
    .insert({
      shop_id: shopId,
      customer_id: customerId,
      tags,
      amount_cents: tx.amount_cents,
      items: tx.items,
      pos_tx_id: tx.id,
      added_by: sellerName,
    })
    .select("id, visit_count")
    .single();

  if (visitErr) {
    return NextResponse.json({ error: visitErr.message }, { status: 500 });
  }

  // En mode points : créditer points_balance (1€ = 1 point)
  let newPointsBalance: number | null = null;
  if (loyaltyMode === "points" && tx.amount_cents > 0) {
    const pointsToAdd = Math.floor(tx.amount_cents / 100);
    const currentBalance = (customer as any).points_balance ?? 0;
    const { data: updated } = await admin
      .from("customers")
      .update({ points_balance: currentBalance + pointsToAdd } as any)
      .eq("id", customerId)
      .eq("shop_id", shopId)
      .select("points_balance")
      .single();
    newPointsBalance = (updated as any)?.points_balance ?? null;
  }

  // Marquer la transaction comme matchée
  await (admin as any)
    .from("pos_transactions")
    .update({
      status: "matched",
      customer_id: customerId,
      visit_id: visit.id,
      matched_at: new Date().toISOString(),
    })
    .eq("id", transactionId);

  return NextResponse.json({
    success: true,
    visitId: visit.id,
    visitCount: visit.visit_count,
    amountCents: tx.amount_cents,
    items: tx.items,
    ...(newPointsBalance !== null ? { newPointsBalance } : {}),
  });
}
