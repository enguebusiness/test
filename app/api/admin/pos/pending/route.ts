import { NextResponse } from "next/server";
import { getSupabaseAdminClient } from "@/lib/supabase/admin";
import { requireAuth } from "@/lib/auth-guards";

const SUMUP_POLL_INTERVAL_MS = 6_000;

/**
 * GET /api/admin/pos/pending
 * Retourne les transactions POS en attente (status = 'pending').
 * Si une connexion SumUp active existe et que le dernier sync date de > 6s,
 * fetch les nouvelles transactions depuis l'API SumUp avant de répondre.
 */
export async function GET() {
  const { error: authError, ctx } = await requireAuth();
  if (authError) return authError;
  const { shopId } = ctx!;

  const admin = getSupabaseAdminClient();

  // Récupérer la connexion SumUp active
  const { data: conn } = await (admin as any)
    .from("pos_connections")
    .select("id, access_token, last_synced_at")
    .eq("shop_id", shopId)
    .eq("provider", "sumup")
    .eq("active", true)
    .maybeSingle();

  // Sync SumUp si connexion active et intervalle écoulé
  if (conn?.access_token) {
    const lastSync = conn.last_synced_at ? new Date(conn.last_synced_at).getTime() : 0;
    const elapsed = Date.now() - lastSync;

    if (elapsed >= SUMUP_POLL_INTERVAL_MS) {
      await syncFromSumUp(conn, shopId, admin);
    }
  }

  // Retourner les transactions en attente depuis notre base
  const { data, error } = await (admin as any)
    .from("pos_transactions")
    .select("id, external_id, amount_cents, currency, transacted_at, items")
    .eq("shop_id", shopId)
    .eq("status", "pending")
    .order("transacted_at", { ascending: false })
    .limit(20);

  if (error) {
    return NextResponse.json({ error: error.message }, { status: 500 });
  }

  return NextResponse.json({ transactions: data ?? [] });
}

async function syncFromSumUp(
  conn: { id: string; access_token: string; last_synced_at: string | null },
  shopId: string,
  admin: ReturnType<typeof getSupabaseAdminClient>
) {
  try {
    // Marquer le début du sync immédiatement pour éviter les appels parallèles
    await (admin as any)
      .from("pos_connections")
      .update({ last_synced_at: new Date().toISOString() })
      .eq("id", conn.id);

    // Construire les params : ne récupérer que les transactions depuis le dernier sync
    const params = new URLSearchParams({
      limit: "20",
      order: "desc",
      "statuses[]": "SUCCESSFUL",
    });
    if (conn.last_synced_at) {
      // changes_since retourne les transactions modifiées depuis ce timestamp
      params.set("changes_since", conn.last_synced_at);
    } else {
      // Premier sync : prendre les 2 dernières heures
      const since = new Date(Date.now() - 2 * 60 * 60 * 1000).toISOString();
      params.set("oldest_time", since);
    }

    const res = await fetch(
      `https://api.sumup.com/v0.1/me/transactions/history?${params}`,
      {
        headers: { Authorization: `Bearer ${conn.access_token}` },
      }
    );

    if (!res.ok) {
      console.error(`[sumup-poll] API error ${res.status} for shop ${shopId}`);
      return;
    }

    const json = await res.json();
    const items: SumUpTransaction[] = json.items ?? [];

    if (items.length === 0) return;

    // Upsert chaque transaction (idempotent via external_id)
    const rows = items.map((tx) => ({
      shop_id: shopId,
      pos_connection_id: conn.id,
      external_id: tx.id,
      type: "sale" as const,
      status: "pending" as const,
      amount_cents: Math.round((tx.amount ?? 0) * 100),
      currency: tx.currency ?? "EUR",
      payment_method: tx.payment_type ?? null,
      items: tx.product_summary
        ? [{ name: tx.product_summary, quantity: 1, price_cents: Math.round((tx.amount ?? 0) * 100) }]
        : [],
      transacted_at: tx.timestamp ?? new Date().toISOString(),
      raw_payload: tx,
    }));

    await (admin as any)
      .from("pos_transactions")
      .upsert(rows, { onConflict: "shop_id,external_id", ignoreDuplicates: true });

  } catch (err) {
    console.error("[sumup-poll] sync error:", err);
  }
}

interface SumUpTransaction {
  id: string;
  transaction_code?: string;
  amount?: number;
  currency?: string;
  timestamp?: string;
  status?: string;
  payment_type?: string;
  product_summary?: string;
}
