import { getAppUrl } from "@/lib/utils";
import QRCode from "qrcode";
import { NextResponse } from "next/server";
import { getDb } from "@/lib/db/client";
import { getAdminSession } from "@/lib/session";

/**
 * POST /api/scan-session
 * Crée une session de scan QR tablette et retourne le QR pré-généré.
 */
export async function POST() {
  const session = await getAdminSession();
  if (!session) return NextResponse.json({ error: "Non authentifié" }, { status: 401 });

  const { shopId } = session;
  const db = getDb(shopId);
  const sessionToken = crypto.randomUUID();

  try {
    // Expiry : 10 minutes
    const expiresAt = new Date(Date.now() + 10 * 60 * 1000).toISOString();
    db.prepare(`
      INSERT INTO scan_sessions (shop_id, session_token, expires_at)
      VALUES (?, ?, ?)
    `).run(shopId, sessionToken, expiresAt);
  } catch (error) {
    console.error("[POST /api/scan-session]", error);
    return NextResponse.json({ error: "Erreur serveur" }, { status: 500 });
  }

  const appUrl = getAppUrl();
  const connectUrl = `${appUrl}/connect?session=${sessionToken}`;
  const qrDataUrl = await QRCode.toDataURL(connectUrl, {
    width: 280,
    margin: 2,
    color: { dark: "#1C1C1E", light: "#FFFFFF" },
  });

  return NextResponse.json({ sessionToken, qrDataUrl });
}
