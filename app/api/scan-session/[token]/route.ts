import { NextRequest, NextResponse } from "next/server";
import { getDb, allShopIds } from "@/lib/db/client";
import { getShop } from "@/lib/db/superadmin";

interface Params {
  params: Promise<{ token: string }>;
}

/**
 * GET /api/scan-session/[token]
 * Sondage : retourne le statut de la session (pending / claimed / expired).
 * Utilisé par la tablette (polling) et par la page /connect (pour récupérer le nom boutique).
 * Pas besoin d'auth — le sessionToken aléatoire fait office de secret.
 */
export async function GET(_request: NextRequest, { params }: Params) {
  const { token } = await params;

  // Search across all shop DBs for this session token
  for (const shopId of allShopIds()) {
    try {
      const db = getDb(shopId);
      const session = db.prepare(`
        SELECT customer_id, expires_at, claimed_at, shop_id
        FROM scan_sessions
        WHERE session_token = ?
      `).get(token) as {
        customer_id: string | null;
        expires_at: string;
        claimed_at: string | null;
        shop_id: string;
      } | undefined;

      if (!session) continue;

      const now = new Date();

      if (!session.claimed_at && session.expires_at && new Date(session.expires_at) < now) {
        return NextResponse.json({ status: "expired" });
      }

      if (session.claimed_at) {
        return NextResponse.json({ status: "claimed", customerId: session.customer_id });
      }

      const shopRow = getShop(shopId);
      return NextResponse.json({ status: "pending", shopName: shopRow?.name ?? null });
    } catch {
      // Continue to next shop if error
    }
  }

  return NextResponse.json({ error: "Session introuvable" }, { status: 404 });
}
