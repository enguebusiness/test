import { NextResponse } from "next/server";
import { getSupabaseAdminClient } from "@/lib/supabase/admin";
import { requireAuth } from "@/lib/auth-guards";

const SUMUP_POLL_INTERVAL_MS = 6_000;

async function refreshSumUpToken(
  conn: { id: string; refresh_token: string | null },
  admin: ReturnType<typeof getSupabaseAdminClient>
): Promise<string | null> {
  if (!conn.refresh_token) return null;
  try {
    const res = await fetch("https://api.sumup.com/token", {
      method: "POST",
      headers: { "Content-Type": "application/x-www-form-urlencoded" },
      body: new URLSearchParams({
        grant_type: "refresh_token",
        refresh_token: conn.refresh_token,
        client_id: process.env.SUMUP_CLIENT_ID!,
        client_secret: process.env.SUMUP_CLIENT_SECRET!,
      }),
    });
    if (!res.ok) {
      console.error("[sumup-refresh] failed:", await res.text());
      return null;
    }
    const tokens = await res.json();
    const { access_token, refresh_token, expires_in } = tokens;
    const tokenExpiresAt = new Date(Date.now() + (expires_in ?? 3600) * 1000).toISOString();
    await (admin as any)
      .from("pos_connections")
      .update({ access_token, refresh_token, token_expires_at: tokenExpiresAt, updated_at: new Date().toISOString() })
      .eq("id", conn.id);
    console.log("[sumup-refresh] token renouvelé");
    return access_token;
  } catch (e) {
    console.error("[sumup-refresh] error:", e);
    return null;
  }
}

export async function GET() {
  const { error: authError, ctx } = await requireAuth();
  if (authError) return authError;
  const { shopId } = ctx!;

  const admin = getSupabaseAdminClient();

  const { data: conn } = await (admin as any)
    .from("pos_connections")
    .select("id, access_token, refresh_token, token_expires_at, last_synced_at")
    .eq("shop_id", shopId)
    .eq("provider", "sumup")
    .eq("active", true)
    .maybeSingle();

  if (conn?.access_token) {
    // Refresh proactif si le token expire dans moins de 5 minutes
    if (conn.token_expires_at && new Date(conn.token_expires_at).getTime() - Date.now() < 5 * 60_000) {
      const newToken = await refreshSumUpToken(conn, admin);
      if (newToken) conn.access_token = newToken;
    }

    const elapsed = Date.now() - (conn.last_synced_at ? new Date(conn.last_synced_at).getTime() : 0);
    if (elapsed >= SUMUP_POLL_INTERVAL_MS) {
      await syncFromSumUp(conn, shopId, admin);
    }
  }

  const { data, error } = await (admin as any)
    .from("pos_transactions")
    .select("id, external_id, amount_cents, currency, transacted_at, items, type")
    .eq("shop_id", shopId)
    .eq("status", "pending")
    .order("transacted_at", { ascending: false })
    .limit(20);

  if (error) return NextResponse.json({ error: error.message }, { status: 500 });
  return NextResponse.json({ transactions: data ?? [] });
}

async function syncFromSumUp(
  conn: { id: string; access_token: string; refresh_token: string | null; last_synced_at: string | null },
  shopId: string,
  admin: ReturnType<typeof getSupabaseAdminClient>
) {
  try {
    await (admin as any)
      .from("pos_connections")
      .update({ last_synced_at: new Date().toISOString() })
      .eq("id", conn.id);

    // oldest_time = dernier sync (ou 2h en arrière au premier démarrage)
    // On utilise oldest_time et non changes_since qui ne retourne que les transactions modifiées
    const oldestTime = conn.last_synced_at
      ? new Date(new Date(conn.last_synced_at).getTime() - 30_000).toISOString() // 30s de chevauchement pour éviter les trous
      : new Date(Date.now() - 2 * 60 * 60 * 1000).toISOString();

    const params = new URLSearchParams({
      limit: "20",
      order: "desc",
      oldest_time: oldestTime,
    });

    const res = await fetch(
      `https://api.sumup.com/v0.1/me/transactions/history?${params}`,
      { headers: { Authorization: `Bearer ${conn.access_token}` } }
    );

    if (res.status === 401) {
      // Token expiré — refresh et retry une fois
      const newToken = await refreshSumUpToken(conn, admin);
      if (!newToken) return;
      conn.access_token = newToken;
      const retry = await fetch(
        `https://api.sumup.com/v0.1/me/transactions/history?${params}`,
        { headers: { Authorization: `Bearer ${newToken}` } }
      );
      if (!retry.ok) {
        console.error(`[sumup-poll] retry after refresh failed ${retry.status}`);
        return;
      }
      const retryJson = await retry.json();
      const retryItems: SumUpTransaction[] = retryJson.items ?? [];
      console.log(`[sumup-poll] ${retryItems.length} transaction(s) après refresh pour shop ${shopId}`);
      for (const tx of retryItems) await processTx(tx, conn, shopId, admin);
      return;
    }

    if (!res.ok) {
      const body = await res.text();
      console.error(`[sumup-poll] API error ${res.status} for shop ${shopId}:`, body);
      return;
    }

    const json = await res.json();
    const items: SumUpTransaction[] = json.items ?? [];
    console.log(`[sumup-poll] ${items.length} transaction(s) depuis SumUp pour shop ${shopId}`);
    if (items.length === 0) return;

    for (const tx of items) await processTx(tx, conn, shopId, admin);
  } catch (err) {
    console.error("[sumup-poll] sync error:", err);
  }
}

async function processTx(
  tx: SumUpTransaction,
  conn: { id: string; access_token: string },
  shopId: string,
  admin: ReturnType<typeof getSupabaseAdminClient>
) {
  const isRefund = (tx.type ?? "").toUpperCase() === "REFUND" || (tx.type ?? "").toUpperCase() === "CHARGE_BACK";
  const isSuccess = (tx.status ?? "").toUpperCase() === "SUCCESSFUL";
  if (!isSuccess) return;

  if (isRefund) {
    await processRefund(tx, conn.id, shopId, admin);
  } else {
    await (admin as any)
      .from("pos_transactions")
      .upsert({
        shop_id: shopId,
        pos_connection_id: conn.id,
        external_id: tx.id,
        type: "sale",
        status: "pending",
        amount_cents: Math.round((tx.amount ?? 0) * 100),
        currency: tx.currency ?? "EUR",
        payment_method: tx.payment_type ?? null,
        items: tx.product_summary
          ? [{ name: tx.product_summary, quantity: 1, price_cents: Math.round((tx.amount ?? 0) * 100) }]
          : [],
        transacted_at: tx.timestamp ?? new Date().toISOString(),
        raw_payload: tx,
      }, { onConflict: "shop_id,external_id", ignoreDuplicates: true });
  }
}

async function processRefund(
  tx: SumUpTransaction,
  posConnectionId: string,
  shopId: string,
  admin: ReturnType<typeof getSupabaseAdminClient>
) {
  // Déjà traité ?
  const { data: existing } = await (admin as any)
    .from("pos_transactions")
    .select("id")
    .eq("shop_id", shopId)
    .eq("external_id", tx.id)
    .maybeSingle();
  if (existing) return;

  // Chercher la transaction originale (SumUp peut fournir transaction_code de l'original)
  const originalCode = tx.transaction_code ?? tx.related_transaction_code ?? null;
  let originalTx: { id: string; customer_id: string | null } | null = null;

  if (originalCode) {
    const { data } = await (admin as any)
      .from("pos_transactions")
      .select("id, customer_id")
      .eq("shop_id", shopId)
      .eq("external_id", originalCode)
      .maybeSingle();
    originalTx = data ?? null;
  }

  const amountCents = Math.round((tx.amount ?? 0) * 100);
  const customerId = originalTx?.customer_id ?? null;

  // Insérer le remboursement
  await (admin as any)
    .from("pos_transactions")
    .insert({
      shop_id: shopId,
      pos_connection_id: posConnectionId,
      external_id: tx.id,
      type: "refund_full",
      status: "auto_processed",
      amount_cents: amountCents,
      currency: tx.currency ?? "EUR",
      payment_method: tx.payment_type ?? null,
      items: tx.product_summary
        ? [{ name: tx.product_summary, quantity: 1, price_cents: amountCents }]
        : [],
      transacted_at: tx.timestamp ?? new Date().toISOString(),
      original_tx_id: originalTx?.id ?? null,
      customer_id: customerId,
      raw_payload: tx,
    });

  // Déduire les points si client connu et mode points
  if (customerId) {
    const { data: shopData } = await admin
      .from("shops")
      .select("loyalty_mode")
      .eq("id", shopId)
      .single();

    if ((shopData as any)?.loyalty_mode === "points" && amountCents > 0) {
      const pointsToDeduct = Math.floor(amountCents / 100);

      const { data: customerRow } = await admin
        .from("customers")
        .select("points_balance")
        .eq("id", customerId)
        .eq("shop_id", shopId)
        .single();

      const currentBalance = (customerRow as any)?.points_balance ?? 0;
      const newBalance = Math.max(0, currentBalance - pointsToDeduct);

      await Promise.all([
        admin
          .from("customers")
          .update({ points_balance: newBalance } as any)
          .eq("id", customerId)
          .eq("shop_id", shopId),
        (admin as any)
          .from("points_transactions")
          .insert({
            shop_id: shopId,
            customer_id: customerId,
            type: "refund",
            points: -pointsToDeduct,
            label: `Remboursement — ${(amountCents / 100).toFixed(2)}€`,
          }),
      ]);
    }
  }
}

interface SumUpTransaction {
  id: string;
  transaction_code?: string;
  related_transaction_code?: string;
  amount?: number;
  currency?: string;
  timestamp?: string;
  status?: string;
  type?: string;
  payment_type?: string;
  product_summary?: string;
}
