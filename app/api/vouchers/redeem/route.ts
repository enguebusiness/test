import { NextRequest, NextResponse } from "next/server";
import { getDb } from "@/lib/db/client";
import { getAdminSession } from "@/lib/session";

export async function POST(request: NextRequest) {
  try {
    const { voucherId } = await request.json();

    if (!voucherId) {
      return NextResponse.json({ error: "voucherId requis" }, { status: 400 });
    }

    const session = await getAdminSession();
    if (!session) {
      return NextResponse.json({ error: "Non authentifié" }, { status: 401 });
    }

    const { shopId } = session;
    const db = getDb(shopId);
    const now = new Date().toISOString();

    // Vérification que le bon appartient à cette boutique et est valide
    const voucher = db.prepare(`
      SELECT id FROM vouchers
      WHERE id = ? AND shop_id = ? AND redeemed_at IS NULL
        AND (expires_at IS NULL OR expires_at >= ?)
    `).get(voucherId, shopId, now) as { id: string } | undefined;

    if (!voucher) {
      return NextResponse.json(
        { error: "Bon introuvable, déjà utilisé ou expiré" },
        { status: 404 }
      );
    }

    // Consommation du bon
    db.prepare(
      "UPDATE vouchers SET redeemed_at = ? WHERE id = ? AND shop_id = ? AND redeemed_at IS NULL"
    ).run(now, voucherId, shopId);

    return NextResponse.json({ success: true });
  } catch (error) {
    console.error("[POST /api/vouchers/redeem]", error);
    return NextResponse.json({ error: "Erreur serveur" }, { status: 500 });
  }
}
