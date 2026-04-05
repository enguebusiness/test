import { NextRequest, NextResponse } from "next/server";
import { timingSafeEqual, randomBytes, createHash } from "crypto";
import { getDb, allShopIds } from "@/lib/db/client";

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

function opaqueId(): string {
  return createHash("md5").update(randomBytes(16)).digest("hex");
}

export async function GET(request: NextRequest) {
  const cronSecret = process.env.CRON_SECRET;
  const incoming = request.headers.get("x-cron-secret") ?? "";
  if (!cronSecret || !timingSafeCompare(cronSecret, incoming)) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  let totalInserted = 0;
  const errors: string[] = [];

  const shopIds = allShopIds();
  for (const shopId of shopIds) {
    try {
      const db = getDb(shopId);

      const connections = db.prepare(`
        SELECT * FROM pos_connections WHERE shop_id = ? AND active = 1
      `).all(shopId) as any[];

      for (const conn of connections) {
        try {
          if (conn.provider === "sumup") {
            const inserted = await syncSumUp(db, shopId, conn, opaqueId);
            totalInserted += inserted;
          }
          // Future: else if (conn.provider === "zettle") { ... }
        } catch (e) {
          errors.push(`${conn.provider}/${shopId}: ${e}`);
        }
      }
    } catch (err) {
      errors.push(`shopId=${shopId}: ${err}`);
    }
  }

  return NextResponse.json({ synced: totalInserted, errors: errors.length ? errors : undefined });
}

// ── SumUp adapter ─────────────────────────────────────────────────────────────

async function syncSumUp(
  db: import("better-sqlite3").Database,
  shopId: string,
  conn: any,
  opaqueId: () => string
): Promise<number> {
  // Refresh token si expiré
  let accessToken = conn.access_token;
  if (conn.token_expires_at && new Date(conn.token_expires_at) < new Date()) {
    accessToken = await refreshSumUpToken(db, conn);
    if (!accessToken) return 0;
  }

  const since = conn.last_synced_at
    ? new Date(conn.last_synced_at)
    : new Date(Date.now() - 24 * 3_600_000);

  const merchantCode = conn.merchant_id;
  if (!merchantCode) return 0;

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
    db.prepare("UPDATE pos_connections SET last_synced_at = ? WHERE id = ?")
      .run(new Date().toISOString(), conn.id);
    return 0;
  }

  let inserted = 0;

  for (const tx of transactions) {
    if (tx.status !== "SUCCESSFUL") continue;

    const externalId = String(tx.transaction_code ?? tx.id);
    const isRefund = tx.type === "REFUND" || (tx.amount != null && tx.amount < 0);
    const amountCents = Math.round(Math.abs(tx.amount ?? 0) * 100);

    const items = (tx.products ?? []).map((p: any) => ({
      name: p.name ?? "Article",
      quantity: p.quantity ?? 1,
      price_cents: Math.round((p.total_price ?? p.price ?? 0) * 100),
    }));

    let type = "sale";
    if (isRefund) {
      type = amountCents === 0 ? "void" : "refund_full";
    }

    let originalTxId: string | null = null;
    if (isRefund && tx.original_transaction_code) {
      const origTx = db.prepare(`
        SELECT id FROM pos_transactions
        WHERE shop_id = ? AND external_id = ?
      `).get(shopId, String(tx.original_transaction_code)) as { id: string } | undefined;
      originalTxId = origTx?.id ?? null;
    }

    // Check if already exists (idempotent)
    const existing = db.prepare(
      "SELECT id FROM pos_transactions WHERE shop_id = ? AND external_id = ?"
    ).get(shopId, externalId);
    if (existing) continue;

    db.prepare(`
      INSERT INTO pos_transactions
        (id, shop_id, pos_connection_id, external_id, type, status, amount_cents, currency,
         items, payment_method, original_tx_id, transacted_at, raw_payload, created_at)
      VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, strftime('%Y-%m-%dT%H:%M:%SZ','now'))
    `).run(
      opaqueId(),
      shopId,
      conn.id,
      externalId,
      type,
      isRefund && originalTxId ? "auto_processed" : "pending",
      isRefund ? -amountCents : amountCents,
      tx.currency ?? "EUR",
      JSON.stringify(items),
      tx.payment_type?.toLowerCase() ?? "card",
      originalTxId,
      tx.timestamp ?? new Date().toISOString(),
      JSON.stringify(tx),
    );

    inserted++;
  }

  db.prepare("UPDATE pos_connections SET last_synced_at = ? WHERE id = ?")
    .run(new Date().toISOString(), conn.id);

  autoProcessRefunds(db, shopId);

  return inserted;
}

// ── Refresh token SumUp ───────────────────────────────────────────────────────

async function refreshSumUpToken(db: import("better-sqlite3").Database, conn: any): Promise<string | null> {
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
    db.prepare("UPDATE pos_connections SET active = 0, updated_at = ? WHERE id = ?")
      .run(new Date().toISOString(), conn.id);
    return null;
  }

  const tokens = await res.json();
  db.prepare(`
    UPDATE pos_connections
    SET access_token = ?, refresh_token = ?, token_expires_at = ?, updated_at = ?
    WHERE id = ?
  `).run(
    tokens.access_token,
    tokens.refresh_token ?? conn.refresh_token,
    new Date(Date.now() + (tokens.expires_in ?? 3600) * 1000).toISOString(),
    new Date().toISOString(),
    conn.id,
  );

  return tokens.access_token;
}

// ── Auto-traitement des refunds ───────────────────────────────────────────────

function autoProcessRefunds(db: import("better-sqlite3").Database, shopId: string) {
  const refunds = db.prepare(`
    SELECT id, amount_cents, original_tx_id FROM pos_transactions
    WHERE shop_id = ? AND status = 'auto_processed' AND original_tx_id IS NOT NULL
  `).all(shopId) as { id: string; amount_cents: number; original_tx_id: string }[];

  for (const refund of refunds) {
    const origTx = db.prepare(`
      SELECT id, visit_id, customer_id, amount_cents FROM pos_transactions
      WHERE id = ?
    `).get(refund.original_tx_id) as {
      id: string; visit_id: string | null; customer_id: string | null; amount_cents: number;
    } | undefined;

    if (!origTx?.visit_id) continue;

    const refundAmount = Math.abs(refund.amount_cents);
    const isFullRefund = refundAmount >= origTx.amount_cents;

    if (isFullRefund) {
      db.prepare("DELETE FROM visits WHERE id = ?").run(origTx.visit_id);
    } else {
      const newAmount = origTx.amount_cents - refundAmount;
      db.prepare("UPDATE visits SET amount_cents = ? WHERE id = ?").run(newAmount, origTx.visit_id);
    }

    db.prepare(`
      UPDATE pos_transactions
      SET status = 'matched', customer_id = ?, matched_at = ?
      WHERE id = ?
    `).run(origTx.customer_id, new Date().toISOString(), refund.id);
  }
}
