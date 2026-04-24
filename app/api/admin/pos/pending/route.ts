import { NextResponse } from "next/server";
import { requireAuth } from "@/lib/auth-guards";
import { getDb } from "@/lib/db/client";
import { shopKey, encrypt, decrypt } from "@/lib/db/crypto";
import { randomBytes, createHash } from "crypto";

function opaqueId() {
  return createHash("md5").update(randomBytes(16)).digest("hex");
}

const SUMUP_POLL_INTERVAL_MS = 6_000;

interface SumUpTransactionProduct {
  name: string;
  quantity: number;
  unit_price?: string | number;
  total_price?: number;
  price?: number;
  single_price_with_vat?: number; // prix unitaire TTC avant remise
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
  products?: SumUpTransactionProduct[];
}

interface ConnRow {
  id: string;
  access_token: string | null;
  config: string | null;
}

function getConfig(conn: ConnRow): Record<string, unknown> {
  try { return conn.config ? JSON.parse(conn.config) : {}; } catch { return {}; }
}

async function refreshSumUpToken(
  conn: ConnRow & { refresh_token: string | null },
  db: ReturnType<typeof getDb>,
  key: Buffer
): Promise<string | null> {
  const cfg = getConfig(conn);
  const refreshToken = cfg.refresh_token as string | null ?? conn.refresh_token;
  if (!refreshToken) return null;
  try {
    const res = await fetch("https://api.sumup.com/token", {
      method: "POST",
      headers: { "Content-Type": "application/x-www-form-urlencoded" },
      body: new URLSearchParams({
        grant_type: "refresh_token",
        refresh_token: refreshToken,
        client_id: process.env.SUMUP_CLIENT_ID!,
        client_secret: process.env.SUMUP_CLIENT_SECRET!,
      }),
    });
    if (!res.ok) {
      console.error("[sumup-refresh] failed:", await res.text());
      return null;
    }
    const tokens = await res.json();
    const { access_token, refresh_token: newRefresh, expires_in } = tokens;
    const tokenExpiresAt = new Date(Date.now() + (expires_in ?? 3600) * 1000).toISOString();
    const newCfg = { ...cfg, refresh_token: newRefresh, token_expires_at: tokenExpiresAt };
    db.prepare("UPDATE pos_connections SET access_token = ?, config = ? WHERE id = ?")
      .run(encrypt(access_token, key), JSON.stringify(newCfg), conn.id);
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

  const db  = getDb(shopId);
  const key = shopKey(shopId);

  const connRow = db.prepare(
    "SELECT id, access_token, refresh_token, config FROM pos_connections WHERE shop_id = ? AND provider = 'sumup' AND active = 1 LIMIT 1"
  ).get(shopId) as (ConnRow & { refresh_token: string | null }) | undefined;

  if (connRow?.access_token) {
    const cfg = getConfig(connRow);
    const decryptedToken = decrypt(connRow.access_token, key);
    const liveConn = { ...connRow, access_token: decryptedToken! };

    // Refresh proactif si le token expire dans moins de 5 minutes
    const tokenExpiresAt = cfg.token_expires_at as string | null;
    if (tokenExpiresAt && new Date(tokenExpiresAt).getTime() - Date.now() < 5 * 60_000) {
      const newToken = await refreshSumUpToken(connRow, db, key);
      if (newToken) liveConn.access_token = newToken;
    }

    const lastSyncedAt = cfg.last_synced_at as string | null;
    const elapsed = Date.now() - (lastSyncedAt ? new Date(lastSyncedAt).getTime() : 0);
    if (elapsed >= SUMUP_POLL_INTERVAL_MS) {
      await syncFromSumUp(liveConn, connRow, shopId, db, key);
    }
  }

  // Auto-cleanup : les transactions écartées depuis > 24h passent définitivement en 'ignored'
  db.prepare(`
    UPDATE pos_transactions
    SET status = 'ignored'
    WHERE shop_id = ? AND status = 'dismissed'
      AND dismissed_at < datetime('now', '-1 day')
  `).run(shopId);

  const rows = db.prepare(
    "SELECT id, raw, amount, status, created_at, dismissed_at FROM pos_transactions WHERE shop_id = ? AND status IN ('pending', 'pending_refund', 'dismissed') ORDER BY created_at DESC LIMIT 40"
  ).all(shopId) as Array<{ id: string; raw: string | null; amount: number | null; status: string; created_at: string; dismissed_at: string | null }>;

  function mapRow(r: typeof rows[0]) {
    const raw = r.raw ? JSON.parse(r.raw) : {};
    return {
      id: r.id,
      external_id: raw.external_id ?? null,
      amount_cents: raw.amount_cents ?? (raw.amount != null ? Math.round(raw.amount * 100) : null) ?? (r.amount != null ? Math.round(r.amount * 100) : null),
      currency: raw.currency ?? "EUR",
      transacted_at: raw.transacted_at ?? r.created_at,
      items: raw.items ?? [],
      type: (["REFUND", "CHARGE_BACK", "refund_full"].includes(raw.type)) ? "refund_full" : (raw.type ?? "sale"),
      customer_name: raw.customer_name ?? null,
      loyalty_reversed: raw.loyalty_reversed ?? null,
      dismissed_at: r.dismissed_at ?? null,
    };
  }

  const transactions         = rows.filter(r => r.status !== "dismissed").map(mapRow);
  const dismissedTransactions = rows.filter(r => r.status === "dismissed").map(mapRow);

  return NextResponse.json({ transactions, dismissedTransactions });
}

async function syncFromSumUp(
  liveConn: { id: string; access_token: string },
  connRow: ConnRow & { refresh_token: string | null },
  shopId: string,
  db: ReturnType<typeof getDb>,
  key: Buffer
) {
  try {
    // Relire le config depuis la DB pour ne pas écraser un token_expires_at
    // qui vient d'être mis à jour par un refresh proactif dans le même appel.
    const freshRow = db.prepare("SELECT config FROM pos_connections WHERE id = ? LIMIT 1")
      .get(liveConn.id) as { config: string | null } | undefined;
    const cfg = freshRow?.config
      ? (() => { try { return JSON.parse(freshRow.config); } catch { return {}; } })()
      : getConfig(connRow);
    const lastSyncedAt = cfg.last_synced_at as string | null;
    const now = new Date().toISOString();
    db.prepare("UPDATE pos_connections SET config = ? WHERE id = ?")
      .run(JSON.stringify({ ...cfg, last_synced_at: now }), liveConn.id);

    const oldestTime = lastSyncedAt
      ? new Date(new Date(lastSyncedAt).getTime() - 30_000).toISOString()
      : new Date(Date.now() - 2 * 60 * 60 * 1000).toISOString();

    const params = new URLSearchParams({ limit: "20", order: "desc", oldest_time: oldestTime });

    const res = await fetch(
      `https://api.sumup.com/v0.1/me/transactions/history?${params}`,
      { headers: { Authorization: `Bearer ${liveConn.access_token}` } }
    );

    if (res.status === 401) {
      const newToken = await refreshSumUpToken(connRow, db, key);
      if (!newToken) return;
      liveConn.access_token = newToken;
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
      for (const tx of retryItems) await processTx(tx, liveConn, shopId, db);
      return;
    }

    if (!res.ok) {
      console.error(`[sumup-poll] API error ${res.status} for shop ${shopId}:`, await res.text());
      return;
    }

    const json = await res.json();
    const items: SumUpTransaction[] = json.items ?? [];
    console.log(`[sumup-poll] ${items.length} transaction(s) depuis SumUp pour shop ${shopId}`);
    for (const tx of items) await processTx(tx, liveConn, shopId, db);
  } catch (err) {
    console.error("[sumup-poll] sync error:", err);
  }
}

async function processTx(
  tx: SumUpTransaction,
  conn: { id: string; access_token: string },
  shopId: string,
  db: ReturnType<typeof getDb>
) {
  const isRefund  = (tx.type ?? "").toUpperCase() === "REFUND" || (tx.type ?? "").toUpperCase() === "CHARGE_BACK";
  const statusUp  = (tx.status ?? "").toUpperCase();
  // Les remboursements ont status "REFUNDED", pas "SUCCESSFUL"
  if (statusUp !== "SUCCESSFUL" && statusUp !== "REFUNDED") return;
  if (isRefund && statusUp !== "REFUNDED") return;
  if (!isRefund && statusUp !== "SUCCESSFUL") return;

  if (isRefund) {
    processRefund(tx, conn.id, shopId, db);
  } else {
    const existing = db.prepare(
      "SELECT id FROM pos_transactions WHERE shop_id = ? AND json_extract(raw, '$.external_id') = ? LIMIT 1"
    ).get(shopId, tx.id);
    if (existing) return;

    const amountCents = Math.round((tx.amount ?? 0) * 100);

    // Récupérer les produits détaillés via l'API de détail si nécessaire
    let products: SumUpTransactionProduct[] = tx.products ?? [];
    if (products.length === 0 && tx.id) {
      try {
        const detailRes = await fetch(
          `https://api.sumup.com/v0.1/me/transactions?id=${encodeURIComponent(tx.id)}`,
          { headers: { Authorization: `Bearer ${conn.access_token}` } }
        );
        if (detailRes.ok) {
          const detail = await detailRes.json();
          products = detail.products ?? [];
        }
      } catch { /* non-fatal */ }
    }

    const items = products.length > 0
      ? products.map(p => {
          const qty = p.quantity ?? 1;
          const priceCents = Math.round(((p.total_price ?? p.price ?? 0) as number) * 100);
          // unit_price / single_price_with_vat = prix unitaire avant remise
          const rawUnit = p.single_price_with_vat ?? (typeof p.unit_price === "number" ? p.unit_price : parseFloat(p.unit_price as string || "0"));
          const unitPriceCents = rawUnit > 0 ? Math.round(rawUnit * 100) : null;
          const baseCents = unitPriceCents ? unitPriceCents * qty : null;
          return {
            name: p.name,
            quantity: qty,
            price_cents: priceCents,
            ...(baseCents && baseCents !== priceCents ? { unit_price_cents: unitPriceCents, base_cents: baseCents } : {}),
          };
        })
      : tx.product_summary
        ? [{ name: tx.product_summary, quantity: 1, price_cents: amountCents }]
        : [];

    const raw = JSON.stringify({
      external_id: tx.id,
      transaction_code: tx.transaction_code ?? null,
      type: "sale",
      amount_cents: amountCents,
      currency: tx.currency ?? "EUR",
      payment_method: tx.payment_type ?? null,
      items,
      transacted_at: tx.timestamp ?? new Date().toISOString(),
    });
    db.prepare(
      "INSERT OR IGNORE INTO pos_transactions (id, shop_id, pos_connection_id, amount, status, raw) VALUES (?, ?, ?, ?, 'pending', ?)"
    ).run(opaqueId(), shopId, conn.id, (tx.amount ?? 0), raw);
  }
}

function processRefund(
  tx: SumUpTransaction,
  posConnectionId: string,
  shopId: string,
  db: ReturnType<typeof getDb>
) {
  const existing = db.prepare(
    "SELECT id, status FROM pos_transactions WHERE shop_id = ? AND json_extract(raw, '$.external_id') = ? LIMIT 1"
  ).get(shopId, tx.id) as { id: string; status: string } | undefined;

  if (existing) {
    // Si le remboursement a été silencieusement traité avant le fix, le rendre visible
    if (existing.status === "auto_processed") {
      db.prepare("UPDATE pos_transactions SET status = 'pending_refund' WHERE id = ?").run(existing.id);
    }
    return;
  }

  // SumUp: le remboursement partage le même transaction_code que le paiement original
  // On cherche d'abord par transaction_code (nouveau champ), puis par external_id (fallback)
  const txCode = tx.transaction_code ?? null;
  let originalTx: { id: string; customer_id: string | null; visit_id: string | null } | null = null;

  if (txCode) {
    originalTx = db.prepare(
      "SELECT id, customer_id, visit_id FROM pos_transactions WHERE shop_id = ? AND json_extract(raw, '$.transaction_code') = ? AND json_extract(raw, '$.type') = 'sale' LIMIT 1"
    ).get(shopId, txCode) as { id: string; customer_id: string | null; visit_id: string | null } | null;
  }
  // Fallback : chercher par external_id (ancien format sans transaction_code)
  if (!originalTx && txCode) {
    originalTx = db.prepare(
      "SELECT id, customer_id, visit_id FROM pos_transactions WHERE shop_id = ? AND json_extract(raw, '$.external_id') = ? LIMIT 1"
    ).get(shopId, txCode) as { id: string; customer_id: string | null; visit_id: string | null } | null;
  }

  const amountCents = Math.round((tx.amount ?? 0) * 100);
  const customerId  = originalTx?.customer_id ?? null;

  // Résoudre le nom du client pour l'affichage (décryptage)
  let customerName: string | null = null;
  if (customerId) {
    try {
      const key = shopKey(shopId);
      const cRow = db.prepare(
        "SELECT first_name, last_name, email FROM customers WHERE id = ? AND shop_id = ?"
      ).get(customerId, shopId) as any;
      if (cRow) {
        const fn = decrypt(cRow.first_name, key) ?? "";
        const ln = decrypt(cRow.last_name, key) ?? "";
        customerName = [fn, ln].filter(Boolean).join(" ") || decrypt(cRow.email, key) || null;
      }
    } catch { /* non-fatal */ }
  }

  // Déterminer les articles remboursés (depuis le raw de la transaction originale)
  let refundedItems: string[] = [];
  let originalAmountCents = 0;
  if (originalTx?.id) {
    const origTxRow = db.prepare("SELECT raw FROM pos_transactions WHERE id = ?").get(originalTx.id) as { raw: string | null } | null;
    const origRaw = origTxRow?.raw ? JSON.parse(origTxRow.raw) : {};
    const origItems: { name: string; quantity: number; price_cents: number }[] = origRaw.items ?? [];
    originalAmountCents = origRaw.amount_cents ?? 0;

    if (origItems.length > 0) {
      if (amountCents >= originalAmountCents) {
        // Remboursement total : tous les articles
        refundedItems = origItems.flatMap(i => Array(i.quantity ?? 1).fill(i.name));
      } else {
        // Remboursement partiel : matcher par montant
        let remaining = amountCents;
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
  }

  const isFullRefund = originalAmountCents > 0 && amountCents >= originalAmountCents;

  // Fidélité : déduire points ou visites si client connu
  const shop = db.prepare("SELECT loyalty_mode FROM shops WHERE id = ?").get(shopId) as { loyalty_mode: string } | null;
  const loyaltyMode = shop?.loyalty_mode === "points" ? "points" : "visits";
  let loyaltyReversed: string | null = null;

  if (customerId && amountCents > 0) {
    if (loyaltyMode === "points") {
      const pointsToDeduct = Math.floor(amountCents / 100);
      const customer = db.prepare("SELECT points_balance FROM customers WHERE id = ? AND shop_id = ?").get(customerId, shopId) as { points_balance: number } | null;
      const currentBalance = customer?.points_balance ?? 0;
      const newBalance = Math.max(0, currentBalance - pointsToDeduct);
      db.prepare("UPDATE customers SET points_balance = ? WHERE id = ? AND shop_id = ?").run(newBalance, customerId, shopId);
      try {
        db.prepare("INSERT INTO points_transactions (shop_id, customer_id, delta, reason) VALUES (?, ?, ?, ?)").run(
          shopId, customerId, -pointsToDeduct, `Remboursement — ${(amountCents / 100).toFixed(2)}€`
        );
      } catch { /* table may not exist */ }
      loyaltyReversed = `-${pointsToDeduct} pts`;
    } else if (loyaltyMode === "visits" && originalTx?.visit_id) {
      // Décrémenter visit_count uniquement si remboursement total
      if (isFullRefund) {
        db.prepare("UPDATE customers SET visit_count = MAX(0, COALESCE(visit_count, 1) - 1) WHERE id = ? AND shop_id = ?").run(customerId, shopId);
        // Mettre à jour last_visit_at avec la visite précédente si applicable
        const prevVisit = db.prepare(
          "SELECT created_at FROM visits WHERE customer_id = ? AND shop_id = ? AND id != ? AND (refunded_amount IS NULL OR refunded_amount = 0) ORDER BY created_at DESC LIMIT 1"
        ).get(customerId, shopId, originalTx.visit_id) as { created_at: string } | null;
        db.prepare("UPDATE customers SET last_visit_at = ? WHERE id = ? AND shop_id = ?")
          .run(prevVisit?.created_at ?? null, customerId, shopId);
      }
      loyaltyReversed = isFullRefund ? "-1 visite" : `-${(amountCents / 100).toFixed(2)}€ remboursés`;
    }

    // Marquer la visite comme remboursée dans l'historique (tous modes confondus)
    if (originalTx?.visit_id) {
      db.prepare("UPDATE visits SET refunded_amount = ?, refunded_items = ? WHERE id = ? AND shop_id = ?")
        .run(amountCents / 100, JSON.stringify(refundedItems), originalTx.visit_id, shopId);
    }
  }

  const raw = JSON.stringify({
    external_id: tx.id,
    type: "refund_full",
    amount_cents: amountCents,
    currency: tx.currency ?? "EUR",
    payment_method: tx.payment_type ?? null,
    items: tx.product_summary
      ? [{ name: tx.product_summary, quantity: 1, price_cents: amountCents }]
      : [],
    transacted_at: tx.timestamp ?? new Date().toISOString(),
    customer_name: customerName,
    loyalty_reversed: loyaltyReversed,
    refunded_items: refundedItems,
    is_full_refund: isFullRefund,
  });

  db.prepare(
    "INSERT INTO pos_transactions (id, shop_id, pos_connection_id, customer_id, original_tx_id, amount, status, raw) VALUES (?, ?, ?, ?, ?, ?, 'pending_refund', ?)"
  ).run(opaqueId(), shopId, posConnectionId, customerId, originalTx?.id ?? null, (tx.amount ?? 0), raw);
}
