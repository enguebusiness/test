import { NextRequest, NextResponse } from "next/server";
import { getDb } from "@/lib/db/client";
import { shopKey, decryptRow } from "@/lib/db/crypto";
import { verifyOptinToken } from "@/lib/utils";

export async function POST(req: NextRequest) {
  let body: { token?: string; campaignId?: string; response?: string };
  try { body = await req.json(); } catch { return NextResponse.json({ error: "Invalid JSON" }, { status: 400 }); }

  const { token, campaignId, response } = body;
  if (!token || !campaignId || (response !== "yes" && response !== "no")) {
    return NextResponse.json({ error: "Paramètres invalides" }, { status: 400 });
  }

  const payload = await verifyOptinToken(token, process.env.OPTIN_SECRET ?? "");
  if (!payload) return NextResponse.json({ error: "Token invalide" }, { status: 401 });

  const { shopId, email } = payload;
  const db  = getDb(shopId);
  const key = shopKey(shopId);

  const rows = db.prepare("SELECT id, email FROM customers WHERE shop_id = ?").all(shopId) as any[];
  const customer = rows.map(r => decryptRow(r, key, ["email"] as any)).find(c => c.email === email);
  if (!customer) return NextResponse.json({ error: "Client introuvable" }, { status: 404 });

  const now = new Date().toISOString();
  db.prepare(`
    INSERT INTO event_rsvp (shop_id, campaign_id, customer_id, response, created_at, updated_at)
    VALUES (?, ?, ?, ?, ?, ?)
    ON CONFLICT(shop_id, campaign_id, customer_id)
    DO UPDATE SET response = excluded.response, updated_at = excluded.updated_at
  `).run(shopId, campaignId, customer.id, response, now, now);

  return NextResponse.json({ ok: true, response });
}
