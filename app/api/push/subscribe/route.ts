import { NextRequest, NextResponse } from "next/server";
import { getDb } from "@/lib/db/client";
import { shopKey, decrypt } from "@/lib/db/crypto";
import { verifyOptinToken } from "@/lib/utils";
import { randomBytes, createHash } from "crypto";

function opaqueId(): string {
  return createHash("md5").update(randomBytes(16)).digest("hex");
}

/**
 * POST /api/push/subscribe
 * Enregistre une subscription Web Push pour un client.
 * Appelé depuis la page /welcome après opt-in.
 */
export async function POST(request: NextRequest) {
  try {
    const body = await request.json();
    const { token, subscription } = body as {
      token: string;
      subscription: { endpoint: string; keys: { p256dh: string; auth: string } };
    };

    if (!token || !subscription?.endpoint) {
      return NextResponse.json({ error: "Paramètres manquants" }, { status: 400 });
    }

    const payload = await verifyOptinToken(token, process.env.OPTIN_SECRET ?? "");
    if (!payload) {
      return NextResponse.json({ error: "Token invalide" }, { status: 401 });
    }

    const { shopId, email } = payload;
    const db = getDb(shopId);
    const key = shopKey(shopId);

    // Find customer by decrypting email fields
    const customers = db.prepare(
      "SELECT id, email FROM customers WHERE shop_id = ?"
    ).all(shopId) as { id: string; email: string }[];

    const customer = customers.find((c) => {
      try { return decrypt(c.email, key) === email; } catch { return false; }
    });

    if (!customer) {
      return NextResponse.json({ error: "Client introuvable" }, { status: 404 });
    }

    db.prepare(`
      INSERT OR REPLACE INTO push_subscriptions (id, shop_id, customer_id, endpoint, p256dh, auth)
      VALUES (?, ?, ?, ?, ?, ?)
    `).run(
      opaqueId(),
      shopId,
      customer.id,
      subscription.endpoint,
      subscription.keys.p256dh,
      subscription.keys.auth,
    );

    return NextResponse.json({ success: true });
  } catch (error) {
    console.error("[POST /api/push/subscribe]", error);
    return NextResponse.json({ error: "Erreur serveur" }, { status: 500 });
  }
}
