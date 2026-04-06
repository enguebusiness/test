/**
 * GET /api/customers/confirm?token=...
 *
 * Confirme l'opt-in d'un client en cliquant sur le bouton "Confirmer l'inscription"
 * dans un email de campagne. Met opted_in = true puis redirige vers /welcome.
 */

import { NextRequest, NextResponse } from "next/server";
import { getDb } from "@/lib/db/client";
import { shopKey, decrypt } from "@/lib/db/crypto";
import { verifyOptinToken, getAppUrl } from "@/lib/utils";

export async function GET(request: NextRequest) {
  const token = request.nextUrl.searchParams.get("token");
  const appUrl = getAppUrl();

  if (!token) {
    return NextResponse.redirect(new URL("/welcome?error=token-manquant", appUrl));
  }

  const payload = await verifyOptinToken(token, process.env.OPTIN_SECRET ?? "", 72 * 60 * 60 * 1000);
  if (!payload) {
    return NextResponse.redirect(new URL("/welcome?error=lien-expire", appUrl));
  }

  const { shopId, email } = payload;
  const db = getDb(shopId);
  const key = shopKey(shopId);

  // Find customer by decrypted email then set opted_in = 1
  const customers = db.prepare(
    "SELECT id, email FROM customers WHERE shop_id = ?"
  ).all(shopId) as { id: string; email: string }[];

  const customer = customers.find((c) => {
    try { return decrypt(c.email, key) === email; } catch { return false; }
  });

  if (customer) {
    db.prepare(
      "UPDATE customers SET opted_in = 1 WHERE id = ? AND shop_id = ?"
    ).run(customer.id, shopId);
  }

  // Rediriger vers la page d'accueil client avec confirmation visuelle
  const welcomeUrl = new URL("/welcome", appUrl);
  welcomeUrl.searchParams.set("token", token);
  welcomeUrl.searchParams.set("optin", "ok");

  return NextResponse.redirect(welcomeUrl);
}
