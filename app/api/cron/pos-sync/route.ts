import { NextRequest, NextResponse } from "next/server";
import { timingSafeEqual, randomBytes, createHash } from "crypto";
import { getDb, allShopIds } from "@/lib/db/client";
import { shopKey, decrypt } from "@/lib/db/crypto";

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
          } else if (conn.provider === "zettle") {
            const key = shopKey(shopId);
            const decryptedConn = {
              ...conn,
              access_token: conn.access_token ? decrypt(conn.access_token, key) : null,
              refresh_token: conn.refresh_token ? decrypt(conn.refresh_token, key) : null,
            };
            const inserted = await syncZettle(db, shopId, decryptedConn, opaqueId);
            totalInserted += inserted;
          } else if (conn.provider === "square") {
            const key = shopKey(shopId);
            const decryptedConn = {
              ...conn,
              access_token: conn.access_token ? decrypt(conn.access_token, key) : null,
              refresh_token: conn.refresh_token ? decrypt(conn.refresh_token, key) : null,
            };
            const inserted = await syncSquare(db, shopId, decryptedConn, opaqueId);
            totalInserted += inserted;
          } else if (conn.provider === "hiboutik") {
            const key = shopKey(shopId);
            const decryptedConn = {
              ...conn,
              access_token: conn.access_token ? decrypt(conn.access_token, key) : null,
            };
            const inserted = await syncHiboutik(db, shopId, decryptedConn, opaqueId);
            totalInserted += inserted;
          }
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
    SELECT id, amount, original_tx_id FROM pos_transactions
    WHERE shop_id = ? AND status = 'auto_processed' AND original_tx_id IS NOT NULL
  `).all(shopId) as { id: string; amount: number; original_tx_id: string }[];

  for (const refund of refunds) {
    const origTx = db.prepare(`
      SELECT id, visit_id, customer_id, amount, raw FROM pos_transactions
      WHERE id = ?
    `).get(refund.original_tx_id) as {
      id: string; visit_id: string | null; customer_id: string | null; amount: number; raw: string | null;
    } | undefined;

    if (!origTx?.visit_id) continue;

    // Montants en centimes (amount est en centimes dans pos_transactions)
    const refundAmount = Math.abs(refund.amount);
    const origAmount   = Math.abs(origTx.amount);
    const isFullRefund = refundAmount >= origAmount;

    // Calculer les articles remboursés depuis le raw de la transaction originale
    const origRaw = origTx.raw ? JSON.parse(origTx.raw) : {};
    const origItems: { name: string; quantity: number; price_cents: number }[] = origRaw.items ?? [];
    let refundedItems: string[] = [];
    if (origItems.length > 0) {
      if (isFullRefund) {
        refundedItems = origItems.flatMap(i => Array(i.quantity ?? 1).fill(i.name));
      } else {
        let remaining = refundAmount;
        for (const item of origItems) {
          const itemCents = Math.round(item.price_cents);
          if (remaining >= itemCents) {
            refundedItems.push(item.name);
            remaining -= itemCents;
          }
          if (remaining <= 0) break;
        }
      }
    }

    // Marquer la visite comme remboursée (ne pas supprimer — conserver l'historique)
    db.prepare("UPDATE visits SET refunded_amount = ?, refunded_items = ? WHERE id = ?")
      .run(refundAmount / 100, JSON.stringify(refundedItems), origTx.visit_id);

    // Décrémenter visit_count si remboursement total
    if (isFullRefund && origTx.customer_id) {
      db.prepare("UPDATE customers SET visit_count = MAX(0, COALESCE(visit_count, 1) - 1) WHERE id = ? AND shop_id = ?")
        .run(origTx.customer_id, shopId);
    }

    db.prepare(`
      UPDATE pos_transactions
      SET status = 'matched', customer_id = ?, matched_at = ?
      WHERE id = ?
    `).run(origTx.customer_id, new Date().toISOString(), refund.id);
  }
}

// ── Zettle adapter ────────────────────────────────────────────────────────────

async function syncZettle(
  db: import("better-sqlite3").Database,
  shopId: string,
  conn: any,
  opaqueId: () => string
): Promise<number> {
  let accessToken = conn.access_token;

  // Refresh token si expiré
  if (conn.token_expires_at && new Date(conn.token_expires_at) < new Date()) {
    accessToken = await refreshZettleToken(db, shopId, conn);
    if (!accessToken) return 0;
  }

  // Zettle Purchase API v2 — historique paginé depuis lastPurchaseHash
  const since = conn.last_synced_at
    ? new Date(conn.last_synced_at)
    : new Date(Date.now() - 24 * 3_600_000);

  const params = new URLSearchParams({
    startDate: since.toISOString(),
    limit: "50",
  });

  const res = await fetch(
    `https://purchase.izettle.com/purchases/v2?${params}`,
    { headers: { Authorization: `Bearer ${accessToken}` } }
  );

  if (!res.ok) {
    console.error(`[pos-sync] Zettle API ${res.status}: ${await res.text()}`);
    return 0;
  }

  const data = await res.json();
  const purchases: any[] = data.purchases ?? [];

  if (!Array.isArray(purchases) || purchases.length === 0) {
    db.prepare("UPDATE pos_connections SET last_synced_at = ? WHERE id = ?")
      .run(new Date().toISOString(), conn.id);
    return 0;
  }

  let inserted = 0;

  for (const purchase of purchases) {
    const externalId = String(purchase.purchaseUUID ?? purchase.uuid);

    const existing = db.prepare(
      "SELECT id FROM pos_transactions WHERE shop_id = ? AND external_id = ?"
    ).get(shopId, externalId);
    if (existing) continue;

    // Zettle envoie les montants en minor units (centimes)
    const amountCents = Number(purchase.amount ?? 0);

    const products = (purchase.products ?? []) as any[];
    const items = products.map((p: any) => ({
      name: p.name ?? "Article",
      quantity: p.quantity ?? 1,
      price_cents: Number(p.unitPrice ?? p.grossAmount ?? 0),
    }));

    const isRefund = purchase.purchaseType === "REFUND" || amountCents < 0;
    const type = isRefund ? "refund_full" : "sale";

    let originalTxId: string | null = null;
    if (isRefund && purchase.refundsForPurchaseUUID) {
      const origTx = db.prepare(`
        SELECT id FROM pos_transactions
        WHERE shop_id = ? AND external_id = ?
      `).get(shopId, String(purchase.refundsForPurchaseUUID)) as { id: string } | undefined;
      originalTxId = origTx?.id ?? null;
    }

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
      isRefund ? -Math.abs(amountCents) : amountCents,
      purchase.currency ?? "EUR",
      JSON.stringify(items),
      (purchase.payments?.[0]?.type ?? "card").toLowerCase(),
      originalTxId,
      purchase.timestamp ?? new Date().toISOString(),
      JSON.stringify(purchase),
    );

    inserted++;
  }

  db.prepare("UPDATE pos_connections SET last_synced_at = ? WHERE id = ?")
    .run(new Date().toISOString(), conn.id);

  autoProcessRefunds(db, shopId);

  return inserted;
}

async function refreshZettleToken(db: import("better-sqlite3").Database, shopId: string, conn: any): Promise<string | null> {
  if (!conn.refresh_token) return null;

  const res = await fetch("https://oauth.zettle.com/oauth/token", {
    method: "POST",
    headers: {
      "Content-Type": "application/x-www-form-urlencoded",
      "Authorization": `Basic ${Buffer.from(`${process.env.ZETTLE_CLIENT_ID}:${process.env.ZETTLE_CLIENT_SECRET}`).toString("base64")}`,
    },
    body: new URLSearchParams({
      grant_type: "refresh_token",
      refresh_token: conn.refresh_token,
    }),
  });

  if (!res.ok) {
    console.error("[pos-sync] Zettle token refresh failed:", await res.text());
    db.prepare("UPDATE pos_connections SET active = 0, updated_at = ? WHERE id = ?")
      .run(new Date().toISOString(), conn.id);
    return null;
  }

  const tokens = await res.json();
  const key = shopKey(shopId);
  const { encrypt } = await import("@/lib/db/crypto");
  db.prepare(`
    UPDATE pos_connections
    SET access_token = ?, refresh_token = ?, token_expires_at = ?, updated_at = ?
    WHERE id = ?
  `).run(
    encrypt(tokens.access_token, key),
    encrypt(tokens.refresh_token ?? conn.refresh_token, key),
    new Date(Date.now() + (tokens.expires_in ?? 7200) * 1000).toISOString(),
    new Date().toISOString(),
    conn.id,
  );

  return tokens.access_token;
}

// ── Square adapter ─────────────────────────────────────────────────────────────

async function syncSquare(
  db: import("better-sqlite3").Database,
  shopId: string,
  conn: any,
  opaqueId: () => string
): Promise<number> {
  let accessToken = conn.access_token;

  // Refresh token si expiré
  if (conn.token_expires_at && new Date(conn.token_expires_at) < new Date()) {
    accessToken = await refreshSquareToken(db, shopId, conn);
    if (!accessToken) return 0;
  }

  const since = conn.last_synced_at
    ? new Date(conn.last_synced_at)
    : new Date(Date.now() - 24 * 3_600_000);

  const params = new URLSearchParams({
    begin_time: since.toISOString(),
    end_time: new Date().toISOString(),
    limit: "100",
    sort_order: "ASC",
  });

  const res = await fetch(
    `https://connect.squareup.com/v2/payments?${params}`,
    {
      headers: {
        "Authorization": `Bearer ${accessToken}`,
        "Square-Version": "2024-01-18",
      },
    }
  );

  if (!res.ok) {
    console.error(`[pos-sync] Square API ${res.status}: ${await res.text()}`);
    return 0;
  }

  const data = await res.json();
  const payments: any[] = data.payments ?? [];

  if (!Array.isArray(payments) || payments.length === 0) {
    db.prepare("UPDATE pos_connections SET last_synced_at = ? WHERE id = ?")
      .run(new Date().toISOString(), conn.id);
    return 0;
  }

  let inserted = 0;

  for (const payment of payments) {
    if (payment.status !== "COMPLETED") continue;

    const externalId = String(payment.id);

    const existing = db.prepare(
      "SELECT id FROM pos_transactions WHERE shop_id = ? AND external_id = ?"
    ).get(shopId, externalId);
    if (existing) continue;

    // Square : montant en minor units (centimes)
    const amountCents = Number(payment.amount_money?.amount ?? 0);
    const currency = payment.amount_money?.currency ?? "EUR";

    // Récupérer les line items via l'order lié
    let items: { name: string; quantity: number; price_cents: number }[] = [];
    if (payment.order_id) {
      try {
        const orderRes = await fetch(
          `https://connect.squareup.com/v2/orders/${payment.order_id}`,
          {
            headers: {
              "Authorization": `Bearer ${accessToken}`,
              "Square-Version": "2024-01-18",
            },
          }
        );
        if (orderRes.ok) {
          const orderData = await orderRes.json();
          const lineItems = orderData.order?.line_items ?? [];
          items = lineItems.map((li: any) => ({
            name: li.name ?? "Article",
            quantity: Number(li.quantity ?? 1),
            price_cents: Number(li.base_price_money?.amount ?? 0),
          }));
        }
      } catch {
        // Non-fatal
      }
    }

    db.prepare(`
      INSERT INTO pos_transactions
        (id, shop_id, pos_connection_id, external_id, type, status, amount_cents, currency,
         items, payment_method, transacted_at, raw_payload, created_at)
      VALUES (?, ?, ?, ?, 'sale', 'pending', ?, ?, ?, ?, ?, ?, strftime('%Y-%m-%dT%H:%M:%SZ','now'))
    `).run(
      opaqueId(),
      shopId,
      conn.id,
      externalId,
      amountCents,
      currency,
      JSON.stringify(items),
      (payment.source_type ?? "card").toLowerCase(),
      payment.created_at ?? new Date().toISOString(),
      JSON.stringify(payment),
    );

    inserted++;
  }

  db.prepare("UPDATE pos_connections SET last_synced_at = ? WHERE id = ?")
    .run(new Date().toISOString(), conn.id);

  return inserted;
}

async function refreshSquareToken(db: import("better-sqlite3").Database, shopId: string, conn: any): Promise<string | null> {
  if (!conn.refresh_token) return null;

  const res = await fetch("https://connect.squareup.com/oauth2/token", {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      "Square-Version": "2024-01-18",
    },
    body: JSON.stringify({
      client_id: process.env.SQUARE_APP_ID!,
      client_secret: process.env.SQUARE_APP_SECRET!,
      grant_type: "refresh_token",
      refresh_token: conn.refresh_token,
    }),
  });

  if (!res.ok) {
    console.error("[pos-sync] Square token refresh failed:", await res.text());
    db.prepare("UPDATE pos_connections SET active = 0, updated_at = ? WHERE id = ?")
      .run(new Date().toISOString(), conn.id);
    return null;
  }

  const tokens = await res.json();
  const key = shopKey(shopId);
  const { encrypt } = await import("@/lib/db/crypto");
  db.prepare(`
    UPDATE pos_connections
    SET access_token = ?, refresh_token = ?, token_expires_at = ?, updated_at = ?
    WHERE id = ?
  `).run(
    encrypt(tokens.access_token, key),
    encrypt(tokens.refresh_token ?? conn.refresh_token, key),
    tokens.expires_at ?? new Date(Date.now() + 30 * 24 * 3_600_000).toISOString(),
    new Date().toISOString(),
    conn.id,
  );

  return tokens.access_token;
}

// ── Hiboutik adapter ──────────────────────────────────────────────────────────

async function syncHiboutik(
  db: import("better-sqlite3").Database,
  shopId: string,
  conn: any,
  opaqueId: () => string
): Promise<number> {
  const credentials = conn.access_token; // decrypted base64(email:apiKey)
  if (!credentials || !conn.merchant_id) return 0;

  const base = `https://${conn.merchant_id}.hiboutik.com/api`;
  const authHeader = `Basic ${credentials}`;

  const since = conn.last_synced_at
    ? new Date(conn.last_synced_at)
    : new Date(Date.now() - 24 * 3_600_000);

  // Hiboutik : GET /sales avec filtre par date
  const dateStr = since.toISOString().slice(0, 10); // YYYY-MM-DD
  const res = await fetch(`${base}/sales?date_created_min=${dateStr}&limit=100`, {
    headers: { Authorization: authHeader, Accept: "application/json" },
  });

  if (!res.ok) {
    console.error(`[pos-sync] Hiboutik API ${res.status} for shop ${shopId}: ${await res.text()}`);
    return 0;
  }

  const data = await res.json();
  const sales: any[] = Array.isArray(data) ? data : (data.sales ?? data.results ?? []);

  if (sales.length === 0) {
    db.prepare("UPDATE pos_connections SET last_synced_at = ? WHERE id = ?")
      .run(new Date().toISOString(), conn.id);
    return 0;
  }

  let inserted = 0;

  for (const sale of sales) {
    const saleId    = String(sale.sale_id ?? sale.id ?? "");
    if (!saleId) continue;
    const externalId = `hiboutik-${saleId}`;

    const existing = db.prepare(
      "SELECT id FROM pos_transactions WHERE shop_id = ? AND external_id = ? LIMIT 1"
    ).get(shopId, externalId);
    if (existing) continue;

    // Récupérer les articles de la vente
    let items: { name: string; quantity: number; price_cents: number }[] = [];
    let amountCents = Math.round(parseFloat(sale.total_ttc ?? sale.amount ?? "0") * 100);

    try {
      const itemsRes = await fetch(`${base}/sale_items/${saleId}`, {
        headers: { Authorization: authHeader, Accept: "application/json" },
      });
      if (itemsRes.ok) {
        const saleItems: any[] = await itemsRes.json();
        if (Array.isArray(saleItems) && saleItems.length > 0) {
          items = saleItems.map((item: any) => ({
            name: item.product_display_name ?? item.product_name ?? "Article",
            quantity: Number(item.quantity ?? 1),
            price_cents: Math.round(parseFloat(item.product_price ?? "0") * 100),
          }));
          if (amountCents === 0) {
            amountCents = items.reduce((s, i) => s + i.price_cents * i.quantity, 0);
          }
        }
      }
    } catch { /* non-fatal */ }

    const transactedAt = sale.completed_at ?? sale.created_at ?? new Date().toISOString();

    db.prepare(`
      INSERT INTO pos_transactions
        (id, shop_id, pos_connection_id, external_id, type, status, amount, raw, created_at)
      VALUES (?, ?, ?, ?, 'sale', 'pending', ?, ?, strftime('%Y-%m-%dT%H:%M:%SZ','now'))
    `).run(
      opaqueId(),
      shopId,
      conn.id,
      externalId,
      amountCents / 100,
      JSON.stringify({
        external_id: externalId,
        type: "sale",
        amount_cents: amountCents,
        currency: "EUR",
        items,
        transacted_at: transactedAt,
      }),
    );

    inserted++;
  }

  db.prepare("UPDATE pos_connections SET last_synced_at = ? WHERE id = ?")
    .run(new Date().toISOString(), conn.id);

  return inserted;
}
}
