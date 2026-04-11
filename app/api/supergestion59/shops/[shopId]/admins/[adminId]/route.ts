import { NextRequest, NextResponse } from "next/server";
import { getDb } from "@/lib/db/client";
import { getShop } from "@/lib/db/superadmin";
import { requireSuperRole } from "@/lib/supergestion59-guard";
import { shopKey, decrypt } from "@/lib/db/crypto";

interface Params { params: Promise<{ shopId: string; adminId: string }> }

/**
 * DELETE /api/supergestion59/shops/[shopId]/admins/[adminId]
 * Supprime un compte gérant individuel et révoque ses sessions.
 * Ne supprime pas les autres comptes gérants de la boutique.
 */
export async function DELETE(request: NextRequest, { params }: Params) {
  const { response } = await requireSuperRole(request);
  if (response) return response;

  const { shopId, adminId } = await params;

  const shop = getShop(shopId);
  if (!shop) return NextResponse.json({ error: "Boutique introuvable" }, { status: 404 });

  try {
    const db  = getDb(shopId);
    const key = shopKey(shopId);

    const admin = db.prepare(
      "SELECT id, email FROM admin_users WHERE id = ? AND shop_id = ? LIMIT 1"
    ).get(adminId, shopId) as { id: string; email: string } | undefined;

    if (!admin) {
      return NextResponse.json({ error: "Compte gérant introuvable" }, { status: 404 });
    }

    // Révoquer les sessions de ce gérant
    db.prepare(`
      UPDATE sessions
      SET revoked_at = strftime('%Y-%m-%dT%H:%M:%SZ','now')
      WHERE shop_id = ? AND user_id = ? AND revoked_at IS NULL
    `).run(shopId, adminId);

    // Supprimer le compte
    db.prepare("DELETE FROM admin_users WHERE id = ? AND shop_id = ?").run(adminId, shopId);

    // Décrypter l'email pour le log
    let emailDisplay = "(chiffré)";
    try { emailDisplay = decrypt(admin.email, key) ?? "(chiffré)"; } catch { /* non-fatal */ }

    console.log(`[superadmin] Compte gérant supprimé : ${emailDisplay} (shop: ${shopId})`);

    return NextResponse.json({ success: true });
  } catch (err: unknown) {
    const msg = err instanceof Error ? err.message : String(err);
    return NextResponse.json({ error: msg }, { status: 500 });
  }
}
