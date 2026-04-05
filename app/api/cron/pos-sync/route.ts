import { NextRequest, NextResponse } from "next/server";
import { timingSafeEqual } from "crypto";
import { getSupabaseAdminClient } from "@/lib/supabase/admin";

/**
 * GET /api/cron/pos-sync
 * À appeler toutes les 5 min via cron externe.
 * Pour chaque pos_connection active :
 *   - Récupère les nouvelles transactions depuis last_synced_at
 *   - Les insère dans pos_transactions (idempotent via external_id)
 *   - Gère les refunds en liant à la transaction originale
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

  // Récupérer toutes les connexions POS actives
  const { data: connections } = await (admin as any)
    .from("pos_connections")
    .select("*")
    .eq("active", true);

  if (!connections?.length) return NextResponse.json({ synced: 0 });

  let totalInserted = 0;
  const errors: string[] = [];

  for (const conn of connections) {
    try {
      if (conn.provider === "sumup") {
        const inserted = await syncSumUp(admin, conn);
        totalInserted += inserted;
      }
      // Future: else if (conn.provider === "zettle") { ... }
    } catch (e) {
      errors.push(`${conn.provider}/${conn.shop_id}: ${e}`);
    }
  }

  return NextResponse.json({ synced: totalInserted, errors: errors.length ? errors : undefined });
}

// ── SumUp adapter ─────────────────────────────────────────────────────────────

async function syncSumUp(admin: any, conn: any): Promise<number> {
  // Refresh token si expiré
  let accessToken = conn.access_token;
  if (conn.token_expires_at && new Date(conn.token_expires_at) < new Date()) {
    accessToken = await refreshSumUpToken(admin, conn);
    if (!accessToken) return 0;
  }

  // Récupérer les transactions depuis la dernière sync (ou 24h par défaut)
  const since = conn.last_synced_at
    ? new Date(conn.last_synced_at)
    : new Date(Date.now() - 24 * 3_600_000);

  const merchantCode = conn.merchant_id;
  if (!merchantCode) return 0;

  // SumUp API: GET /v2.1/me/transactions/history
  const params = new URLSearchParams({
    oldest_time: since.toISOString(),
    newest_time: new Date().toISOString(),
    limit: "100",
    statuses: "SUCCESSFUL",
    changes_since: since.toISOString(),
  });

  const res = await fetch(
    `https://api.sumup.com/v0.1/me/transactions/history?${params}`,
    { headers: { Authorization: `Bearer ${accessToken}` } }
  );

  if (!res.ok) {
    console.error(`[pos-sync] SumUp API ${res.status}: ${await res.text()}`);
    return 0;
  }

  const data = await res.json();
  const transactions: any[] = data.items ?? data ?? [];
  if (!Array.isArray(transactions) || transactions.length === 0) {
    // Mettre à jour last_synced_at même sans nouvelles transactions
    await admin.from("pos_connections")
      .update({ last_synced_at: new Date().toISOString() })
      .eq("id", conn.id);
    return 0;
  }

  let inserted = 0;

  for (const tx of transactions) {
    if (tx.status !== "SUCCESSFUL") continue;

    const externalId = String(tx.transaction_code ?? tx.id);
    const isRefund = tx.type === "REFUND" || (tx.amount != null && tx.amount < 0);
    const amountCents = Math.round(Math.abs(tx.amount ?? 0) * 100);

    // Extraire les produits (si disponibles)
    const items = (tx.products ?? []).map((p: any) => ({
      name: p.name ?? "Article",
      quantity: p.quantity ?? 1,
      price_cents: Math.round((p.total_price ?? p.price ?? 0) * 100),
    }));

    // Déterminer le type de transaction
    let type = "sale";
    if (isRefund) {
      type = amountCents === 0 ? "void" : "refund_full";
    }

    // Pour les refunds, essayer de trouver la transaction originale
    let originalTxId: string | null = null;
    if (isRefund && tx.original_transaction_code) {
      const { data: origTx } = await admin
        .from("pos_transactions")
        .select("id")
        .eq("shop_id", conn.shop_id)
        .eq("external_id", String(tx.original_transaction_code))
        .maybeSingle();
      originalTxId = origTx?.id ?? null;
    }

    // Upsert (idempotent via external_id unique par shop)
    const { error } = await admin
      .from("pos_transactions")
      .upsert({
        shop_id: conn.shop_id,
        pos_connection_id: conn.id,
        external_id: externalId,
        type,
        status: isRefund && originalTxId ? "auto_processed" : "pending",
        amount_cents: isRefund ? -amountCents : amountCents,
        currency: tx.currency ?? "EUR",
        items,
        payment_method: tx.payment_type?.toLowerCase() ?? "card",
        original_tx_id: originalTxId,
        transacted_at: tx.timestamp ?? new Date().toISOString(),
        raw_payload: tx,
      }, { onConflict: "shop_id,external_id", ignoreDuplicates: true });

    if (!error) inserted++;
  }

  // Mettre à jour le curseur de sync
  await admin.from("pos_connections")
    .update({ last_synced_at: new Date().toISOString() })
    .eq("id", conn.id);

  // Auto-traiter les refunds liés à des transactions déjà matchées
  await autoProcessRefunds(admin, conn.shop_id);

  return inserted;
}

// ── Refresh token SumUp ───────────────────────────────────────────────────────

async function refreshSumUpToken(admin: any, conn: any): Promise<string | null> {
  if (!conn.refresh_token) return null;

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
    console.error("[pos-sync] SumUp token refresh failed:", await res.text());
    // Désactiver la connexion si le refresh échoue
    await admin.from("pos_connections")
      .update({ active: false, updated_at: new Date().toISOString() })
      .eq("id", conn.id);
    return null;
  }

  const tokens = await res.json();
  await admin.from("pos_connections")
    .update({
      access_token: tokens.access_token,
      refresh_token: tokens.refresh_token ?? conn.refresh_token,
      token_expires_at: new Date(Date.now() + (tokens.expires_in ?? 3600) * 1000).toISOString(),
      updated_at: new Date().toISOString(),
    })
    .eq("id", conn.id);

  return tokens.access_token;
}

// ── Auto-traitement des refunds ───────────────────────────────────────────────

async function autoProcessRefunds(admin: any, shopId: string) {
  // Trouver les refunds auto_processed dont la transaction originale a une visite
  const { data: refunds } = await admin
    .from("pos_transactions")
    .select("id, amount_cents, original_tx_id")
    .eq("shop_id", shopId)
    .eq("status", "auto_processed")
    .not("original_tx_id", "is", null);

  if (!refunds?.length) return;

  for (const refund of refunds) {
    // Trouver la transaction originale et sa visite
    const { data: origTx } = await admin
      .from("pos_transactions")
      .select("id, visit_id, customer_id, amount_cents")
      .eq("id", refund.original_tx_id)
      .maybeSingle();

    if (!origTx?.visit_id) continue;

    const refundAmount = Math.abs(refund.amount_cents);
    const isFullRefund = refundAmount >= origTx.amount_cents;

    if (isFullRefund) {
      // Remboursement total → supprimer la visite
      await admin.from("visits").delete().eq("id", origTx.visit_id);
      // visit_count sera décrémenté par le trigger DB
    } else {
      // Remboursement partiel → ajuster le montant
      const newAmount = origTx.amount_cents - refundAmount;
      await admin.from("visits")
        .update({ amount_cents: newAmount })
        .eq("id", origTx.visit_id);
    }

    // Marquer le refund comme traité
    await admin.from("pos_transactions")
      .update({
        status: "matched",
        customer_id: origTx.customer_id,
        matched_at: new Date().toISOString(),
      })
      .eq("id", refund.id);
  }
}
