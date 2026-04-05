import { NextRequest, NextResponse } from "next/server";
import { getDb } from "@/lib/db/client";
import { shopKey, decryptRow } from "@/lib/db/crypto";

/** GET /api/wheel/spin/[token] — données publiques du tour (page cliente) */
export async function GET(_request: NextRequest, { params }: { params: Promise<{ token: string }> }) {
  const { token } = await params;

  // Le token encode le shop_id : on doit chercher dans tous les shops.
  // Strategy: wheel_spins contient shop_id, mais on n'a pas le shopId ici.
  // On lit depuis un DB "global" ou on itère. Pour cette route publique,
  // on utilise la table wheel_spins qui stocke shop_id.
  // On récupère le shop_id depuis le spin, puis on ouvre la bonne DB.

  // First find the spin in each shop db — but without shopId we can't open a DB.
  // The spin token identifies the shop via the wheel_spins.shop_id column.
  // Solution: store a cross-shop index, or include shopId in the URL.
  // Since the original code didn't use shopId here, we need to search across shops.
  // We'll use allShopIds() to find the right DB.
  const { allShopIds } = await import("@/lib/db/client");

  let spin: any = null;
  let foundShopId: string | null = null;

  for (const sid of allShopIds()) {
    const db = getDb(sid);
    const row = db
      .prepare("SELECT * FROM wheel_spins WHERE token = ? LIMIT 1")
      .get(token) as any;
    if (row) {
      spin = row;
      foundShopId = sid;
      break;
    }
  }

  if (!spin || !foundShopId) {
    return NextResponse.json({ error: "Lien invalide ou expiré" }, { status: 404 });
  }

  const db = getDb(foundShopId);
  const key = shopKey(foundShopId);

  // Campagne
  const campaignRow = db
    .prepare("SELECT title, prizes FROM wheel_campaigns WHERE id = ? LIMIT 1")
    .get(spin.campaign_id) as any;

  // Client (PII chiffrée)
  const custRow = db
    .prepare("SELECT first_name, last_name FROM customers WHERE id = ? AND shop_id = ? LIMIT 1")
    .get(spin.customer_id, foundShopId) as any;
  const customer = custRow
    ? decryptRow(custRow, key, ["first_name", "last_name"])
    : null;

  // Shop
  const shopRow = db
    .prepare("SELECT name FROM shops WHERE id = ? LIMIT 1")
    .get(foundShopId) as any;

  return NextResponse.json({
    campaignTitle:    campaignRow?.title ?? "Roue de la Fortune",
    prizes:           JSON.parse(campaignRow?.prizes || "null") ?? [],
    shopName:         shopRow?.name ?? "",
    customerFirstName: customer?.first_name ?? "",
    alreadySpun:      !!spin.spun_at,
    spunAt:           spin.spun_at ?? null,
    prizeLabel:       spin.prize_label,
    prizeDescription: spin.prize_description,
    prizeIndex:       spin.prize_index,
  });
}

/** POST /api/wheel/spin/[token] — execute le tirage, enregistre le résultat */
export async function POST(_request: NextRequest, { params }: { params: Promise<{ token: string }> }) {
  const { token } = await params;

  const { allShopIds } = await import("@/lib/db/client");

  let spin: any = null;
  let foundShopId: string | null = null;

  for (const sid of allShopIds()) {
    const db = getDb(sid);
    const row = db
      .prepare("SELECT * FROM wheel_spins WHERE token = ? LIMIT 1")
      .get(token) as any;
    if (row) {
      spin = row;
      foundShopId = sid;
      break;
    }
  }

  if (!spin || !foundShopId) {
    return NextResponse.json({ error: "Lien invalide ou expiré" }, { status: 404 });
  }
  if (spin.spun_at) {
    return NextResponse.json({ error: "Vous avez déjà joué !" }, { status: 409 });
  }

  const db = getDb(foundShopId);

  const campaignRow = db
    .prepare("SELECT prizes FROM wheel_campaigns WHERE id = ? LIMIT 1")
    .get(spin.campaign_id) as any;

  const prizes = JSON.parse(campaignRow?.prizes || "null") as Array<{
    label: string; description?: string; weight: number; color: string;
  }>;

  if (!prizes || prizes.length === 0) {
    return NextResponse.json({ error: "Aucun lot configuré" }, { status: 400 });
  }

  // Tirage pondéré
  const totalWeight = prizes.reduce((s, p) => s + (p.weight ?? 1), 0);
  let rand       = Math.random() * totalWeight;
  let prizeIndex = prizes.length - 1;
  for (let i = 0; i < prizes.length; i++) {
    rand -= prizes[i].weight ?? 1;
    if (rand <= 0) { prizeIndex = i; break; }
  }
  const prize = prizes[prizeIndex];

  db.prepare(
    "UPDATE wheel_spins SET prize_index = ?, prize_label = ?, prize_description = ?, spun_at = ? WHERE token = ?"
  ).run(prizeIndex, prize.label, prize.description ?? null, new Date().toISOString(), token);

  return NextResponse.json({
    prizeIndex,
    prizeLabel:       prize.label,
    prizeDescription: prize.description ?? null,
  });
}
