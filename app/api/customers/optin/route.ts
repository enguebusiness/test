import { NextRequest, NextResponse } from "next/server";
import { getDb } from "@/lib/db/client";
import { shopKey, encrypt, decryptRow } from "@/lib/db/crypto";
import { verifyOptinToken , getAppUrl} from "@/lib/utils";
import { checkRateLimit } from "@/lib/rate-limit";

/**
 * GET /api/customers/optin?token=xxx
 *
 * Double opt-in RGPD : appelé quand le client clique sur le lien dans l'email.
 * - Vérifie le token HMAC signé (valide 72h)
 * - Marque le client comme opted_in
 * - Redirige vers la page de bienvenue avec les liens wallet
 */
export async function GET(request: NextRequest) {
  // Base URL fiable : priorité à l'en-tête forwarded par le proxy, puis APP_URL
  const forwarded = request.headers.get("x-forwarded-host");
  const proto     = request.headers.get("x-forwarded-proto") ?? "https";
  const baseUrl   = forwarded
    ? `${proto}://${forwarded}`
    : (getAppUrl());

  const redirect = (path: string) => NextResponse.redirect(`${baseUrl}${path}`);

  const ip =
    request.headers.get("x-forwarded-for")?.split(",")[0]?.trim() ??
    request.headers.get("x-real-ip") ??
    "unknown";
  const rl = checkRateLimit(`optin:${ip}`, 20, 60 * 1000);
  if (!rl.allowed) {
    return redirect("/welcome?error=trop-de-requetes");
  }

  const { searchParams } = new URL(request.url);
  const token = searchParams.get("token");

  if (!token) return redirect("/welcome?error=token-manquant");

  const payload = await verifyOptinToken(token, process.env.OPTIN_SECRET ?? "", 72 * 60 * 60 * 1000);
  if (!payload) return redirect("/welcome?error=lien-expire");

  const { shopId, email } = payload;
  const db  = getDb(shopId);
  const key = shopKey(shopId);

  // Find customer by encrypted email
  const rows = db.prepare(
    "SELECT id, email, opted_in FROM customers WHERE shop_id = ?"
  ).all(shopId) as any[];

  const customer = rows.find(r => {
    try { return decryptRow(r, key, ["email"] as any).email === email; } catch { return false; }
  });

  if (!customer) return redirect("/welcome?error=client-introuvable");

  if (!customer.opted_in) {
    db.prepare("UPDATE customers SET opted_in = 1, opted_in_at = ? WHERE id = ?")
      .run(new Date().toISOString(), customer.id);
  }

  return redirect(`/welcome?token=${token}&optin=ok`);
}
