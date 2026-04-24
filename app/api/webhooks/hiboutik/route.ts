import { NextRequest, NextResponse } from "next/server";
import { timingSafeEqual } from "crypto";
import { randomBytes, createHash } from "crypto";
import { getDb } from "@/lib/db/client";
import { shopKey, decrypt, encrypt } from "@/lib/db/crypto";

function opaqueId() {
  return createHash("md5").update(randomBytes(16)).digest("hex");
}

function safeEqual(a: string, b: string): boolean {
  try {
    const ba = Buffer.from(a); const bb = Buffer.from(b);
    if (ba.length !== bb.length) return false;
    return timingSafeEqual(ba, bb);
  } catch { return false; }
}

function hiboutikBase(account: string): string {
  return `https://${account}.hiboutik.com/api`;
}

function basicAuth(encodedCredentials: string): string {
  return `Basic ${encodedCredentials}`;
}

/**
 * POST /api/webhooks/hiboutik?shop={shopId}&token={webhookToken}
 * Reçoit les événements Hiboutik en temps réel.
 * Événements traités :
 *  - sale / sale_creation → insert pos_transaction pending
 *  - customer → upsert client dans la DB locale (si optin)
 *
 * Auth : token secret dans l'URL (stocké dans pos_connections.config.webhook_token)
 */
export async function POST(request: NextRequest) {
  const { searchParams } = new URL(request.url);
  const shopId     = searchParams.get("shop") ?? "";
  const inputToken = searchParams.get("token") ?? "";

  if (!shopId || !inputToken) {
    return NextResponse.json({ error: "Paramètres manquants" }, { status: 400 });
  }

  const db = getDb(shopId);

  const conn = db.prepare(
    "SELECT id, merchant_id, access_token, config FROM pos_connections WHERE shop_id = ? AND provider = 'hiboutik' AND active = 1 LIMIT 1"
  ).get(shopId) as { id: string; merchant_id: string; access_token: string | null; config: string | null } | undefined;

  if (!conn) {
    return NextResponse.json({ error: "Connexion Hiboutik introuvable" }, { status: 404 });
  }

  // Vérifier le token
  const config: Record<string, string> = conn.config ? JSON.parse(conn.config) : {};
  const expectedToken = config.webhook_token ?? "";
  if (!expectedToken || !safeEqual(inputToken, expectedToken)) {
    return NextResponse.json({ error: "Token invalide" }, { status: 401 });
  }

  // Lire le body (Hiboutik envoie application/x-www-form-urlencoded ou JSON)
  const contentType = request.headers.get("content-type") ?? "";
  let payload: Record<string, string> = {};

  if (contentType.includes("application/json")) {
    payload = await request.json();
  } else {
    const text = await request.text();
    for (const pair of text.split("&")) {
      const [k, v] = pair.split("=");
      if (k) payload[decodeURIComponent(k)] = decodeURIComponent(v ?? "");
    }
  }

  const eventType = payload.event_type ?? payload.type ?? "";

  // ── Événement vente ────────────────────────────────────────────────────────
  if (eventType === "sale" || eventType === "sale_creation") {
    const saleId = payload.sale_id ?? payload.id ?? "";
    if (!saleId) return NextResponse.json({ received: true });

    const externalId = `hiboutik-${saleId}`;
    const existing = db.prepare(
      "SELECT id FROM pos_transactions WHERE shop_id = ? AND external_id = ? LIMIT 1"
    ).get(shopId, externalId);
    if (existing) return NextResponse.json({ received: true });

    // Récupérer le détail de la vente via l'API Hiboutik
    let amountCents = 0;
    let items: { name: string; quantity: number; price_cents: number }[] = [];
    let transactedAt = new Date().toISOString();
    let rawPayload = payload;

    if (conn.access_token) {
      try {
        const key = shopKey(shopId);
        const creds = decrypt(conn.access_token, key);
        if (creds) {
          const saleRes = await fetch(`${hiboutikBase(conn.merchant_id)}/sale_items/${saleId}`, {
            headers: { Authorization: basicAuth(creds), Accept: "application/json" },
          });
          if (saleRes.ok) {
            const saleData = await saleRes.json();
            const saleItems: any[] = Array.isArray(saleData) ? saleData : [saleData];
            amountCents = saleItems.reduce((sum: number, item: any) => {
              return sum + Math.round((parseFloat(item.product_price ?? item.price ?? "0")) * (item.quantity ?? 1) * 100);
            }, 0);
            items = saleItems.map((item: any) => ({
              name: item.product_display_name ?? item.product_name ?? "Article",
              quantity: Number(item.quantity ?? 1),
              price_cents: Math.round(parseFloat(item.product_price ?? item.price ?? "0") * 100),
            }));
            rawPayload = saleData;
          }
          // Fallback : lire le total depuis le payload webhook
          if (amountCents === 0) {
            amountCents = Math.round(parseFloat(payload.total_ttc ?? payload.amount ?? "0") * 100);
          }
          if (!transactedAt && payload.completed_at) transactedAt = payload.completed_at;
        }
      } catch { /* non-fatal — on insère quand même avec les données du webhook */ }
    }

    // Fallback si pas d'accès API
    if (amountCents === 0) {
      amountCents = Math.round(parseFloat(payload.total_ttc ?? payload.amount ?? "0") * 100);
    }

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
        raw: rawPayload,
      }),
    );
  }

  // ── Événement client (optionnel — pas de création automatique sans optin) ──
  // On ne crée pas de client sans consentement explicite.
  // Cet event peut être utilisé pour enrichir un client existant (email match).
  if (eventType === "customer") {
    // Traitement futur si besoin de sync bidirectionnelle
  }

  return NextResponse.json({ received: true });
}
