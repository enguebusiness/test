import { NextRequest, NextResponse } from "next/server";
import { requireAdmin } from "@/lib/auth-guards";
import { getDb } from "@/lib/db/client";
import { shopKey, encrypt } from "@/lib/db/crypto";
import { getAppUrl } from "@/lib/utils";
import { randomBytes, createHash } from "crypto";

function opaqueId() {
  return createHash("md5").update(randomBytes(16)).digest("hex");
}

function basicAuth(email: string, apiKey: string): string {
  return `Basic ${Buffer.from(`${email}:${apiKey}`).toString("base64")}`;
}

function hiboutikBase(account: string): string {
  return `https://${account}.hiboutik.com/api`;
}

/**
 * POST /api/admin/pos/hiboutik
 * Body: { account: string, email: string, apiKey: string }
 * Valide les identifiants Hiboutik, crée la pos_connection et retourne l'URL webhook à configurer.
 */
export async function POST(request: NextRequest) {
  const { error: authError, ctx } = await requireAdmin();
  if (authError) return authError;
  const { shopId } = ctx!;

  const { account, email, apiKey } = await request.json() as {
    account: string;
    email: string;
    apiKey: string;
  };

  if (!account || !email || !apiKey) {
    return NextResponse.json({ error: "account, email et apiKey requis" }, { status: 400 });
  }

  const cleanAccount = account.replace(/\.hiboutik\.com.*$/, "").trim().toLowerCase();

  // Valider les identifiants en appelant /api/customers?limit=1
  const testRes = await fetch(`${hiboutikBase(cleanAccount)}/customers?limit=1`, {
    headers: { Authorization: basicAuth(email, apiKey), Accept: "application/json" },
  });

  if (!testRes.ok) {
    const msg = testRes.status === 401
      ? "Identifiants incorrects — vérifiez l'email et la clé API Hiboutik."
      : `Hiboutik a répondu ${testRes.status}. Vérifiez le nom de compte.`;
    return NextResponse.json({ error: msg }, { status: 400 });
  }

  const db  = getDb(shopId);
  const key = shopKey(shopId);

  // Générer un webhook token unique pour ce shop
  const webhookToken = randomBytes(24).toString("hex");

  const existing = db.prepare(
    "SELECT id FROM pos_connections WHERE shop_id = ? AND provider = 'hiboutik' LIMIT 1"
  ).get(shopId) as { id: string } | undefined;

  const config = JSON.stringify({ webhook_token: webhookToken });
  const encryptedToken = encrypt(Buffer.from(`${email}:${apiKey}`).toString("base64"), key);

  if (existing) {
    db.prepare(`
      UPDATE pos_connections
      SET merchant_id = ?, access_token = ?, config = ?, active = 1, updated_at = strftime('%Y-%m-%dT%H:%M:%SZ','now')
      WHERE id = ?
    `).run(cleanAccount, encryptedToken, config, existing.id);
  } else {
    db.prepare(`
      INSERT INTO pos_connections (id, shop_id, provider, merchant_id, access_token, config, active, created_at, updated_at)
      VALUES (?, ?, 'hiboutik', ?, ?, ?, 1, strftime('%Y-%m-%dT%H:%M:%SZ','now'), strftime('%Y-%m-%dT%H:%M:%SZ','now'))
    `).run(opaqueId(), shopId, cleanAccount, encryptedToken, config);
  }

  const appUrl = getAppUrl();
  const webhookUrl = `${appUrl}/api/webhooks/hiboutik?shop=${shopId}&token=${webhookToken}`;

  return NextResponse.json({ success: true, webhookUrl });
}

/**
 * DELETE /api/admin/pos/hiboutik
 * Déconnecte Hiboutik.
 */
export async function DELETE() {
  const { error: authError, ctx } = await requireAdmin();
  if (authError) return authError;
  const { shopId } = ctx!;

  const db = getDb(shopId);
  db.prepare("UPDATE pos_connections SET active = 0 WHERE shop_id = ? AND provider = 'hiboutik'")
    .run(shopId);

  return NextResponse.json({ success: true });
}
