import { NextRequest, NextResponse } from "next/server";
import { getDb } from "@/lib/db/client";
import { shopKey, decryptRow } from "@/lib/db/crypto";
import { verifyOptinToken } from "@/lib/utils";
import { generateApplePass } from "@/lib/wallet/apple";

// Doit tourner en Node.js (passkit-generator n'est pas compatible Edge)
export const runtime = "nodejs";

export async function GET(request: NextRequest) {
  const { searchParams } = new URL(request.url);
  const token = searchParams.get("token");

  if (!token) {
    return NextResponse.json({ error: "Token requis" }, { status: 400 });
  }

  const payload = await verifyOptinToken(
    token,
    process.env.OPTIN_SECRET ?? ""
  );

  if (!payload) {
    return NextResponse.json({ error: "Token invalide ou expiré" }, { status: 401 });
  }

  const { shopId, email } = payload;
  const db  = getDb(shopId);
  const key = shopKey(shopId);

  // Récupération shop
  const shopRow = db
    .prepare("SELECT * FROM shops WHERE id = ? LIMIT 1")
    .get(shopId) as any;
  if (!shopRow) {
    return NextResponse.json({ error: "Données introuvables" }, { status: 404 });
  }

  // Récupération de tous les clients pour trouver par email (PII chiffrée)
  const allCustomers = db
    .prepare("SELECT * FROM customers WHERE shop_id = ?")
    .all(shopId) as any[];
  const customers = allCustomers.map((r) =>
    decryptRow(r, key, ["first_name", "last_name", "email", "phone"])
  );
  const customer = customers.find((c) => c.email === email) ?? null;

  if (!customer) {
    return NextResponse.json({ error: "Données introuvables" }, { status: 404 });
  }

  // Comptage des visites
  const visitCount = (
    db
      .prepare("SELECT COUNT(*) as cnt FROM visits WHERE customer_id = ? AND shop_id = ?")
      .get(customer.id, shopId) as any
  ).cnt as number;

  // Vérifie s'il y a un bon actif
  const activeVoucher = db
    .prepare(
      "SELECT id FROM vouchers WHERE customer_id = ? AND redeemed_at IS NULL AND expires_at >= ? LIMIT 1"
    )
    .get(customer.id, new Date().toISOString()) as any;

  const pointsBalance = customer.points_balance ?? 0;

  const passBuffer = await generateApplePass(
    customer,
    shopRow,
    visitCount ?? 0,
    !!activeVoucher,
    pointsBalance
  );

  return new NextResponse(passBuffer as BodyInit, {
    status: 200,
    headers: {
      "Content-Type": "application/vnd.apple.pkpass",
      "Content-Disposition": `attachment; filename="${shopRow.slug}-fidelite.pkpass"`,
      "Cache-Control": "no-store",
    },
  });
}
