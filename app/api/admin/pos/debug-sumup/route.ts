import { NextResponse } from "next/server";
import { requireAdmin } from "@/lib/auth-guards";
import { getDb } from "@/lib/db/client";
import { shopKey, decrypt } from "@/lib/db/crypto";

/**
 * GET /api/admin/pos/debug-sumup
 * Appelle directement l'API SumUp history sur 24h et retourne les données brutes.
 * Permet de voir exactement quels types/status SumUp renvoie pour les remboursements.
 * À supprimer après diagnostic.
 */
export async function GET() {
  const { error: authError, ctx } = await requireAdmin();
  if (authError) return authError;
  const { shopId } = ctx!;

  const db  = getDb(shopId);
  const key = shopKey(shopId);

  const connRow = db.prepare(
    "SELECT id, access_token, config FROM pos_connections WHERE shop_id = ? AND provider = 'sumup' AND active = 1 LIMIT 1"
  ).get(shopId) as { id: string; access_token: string | null; config: string | null } | undefined;

  if (!connRow?.access_token) {
    return NextResponse.json({ error: "Pas de connexion SumUp active" }, { status: 404 });
  }

  const token = decrypt(connRow.access_token, key);
  if (!token) return NextResponse.json({ error: "Token illisible" }, { status: 500 });

  // Récupère les 50 dernières transactions sur 24h
  const oldest = new Date(Date.now() - 24 * 60 * 60 * 1000).toISOString();
  const params = new URLSearchParams({ limit: "50", order: "desc", oldest_time: oldest });

  const res = await fetch(
    `https://api.sumup.com/v0.1/me/transactions/history?${params}`,
    { headers: { Authorization: `Bearer ${token}` } }
  );

  if (!res.ok) {
    return NextResponse.json({ error: `SumUp API ${res.status}`, body: await res.text() }, { status: 502 });
  }

  const json = await res.json();
  const items = (json.items ?? []).map((tx: any) => ({
    id: tx.id,
    transaction_code: tx.transaction_code,
    related_transaction_code: tx.related_transaction_code,
    amount: tx.amount,
    currency: tx.currency,
    status: tx.status,
    type: tx.type,
    payment_type: tx.payment_type,
    product_summary: tx.product_summary,
    timestamp: tx.timestamp,
  }));

  // Ce qu'on a en DB pour comparaison
  const dbTxs = db.prepare(
    "SELECT id, status, json_extract(raw, '$.external_id') as ext_id, json_extract(raw, '$.type') as type FROM pos_transactions WHERE shop_id = ? ORDER BY created_at DESC LIMIT 20"
  ).all(shopId);

  return NextResponse.json({ sumup_raw: items, db_transactions: dbTxs });
}
