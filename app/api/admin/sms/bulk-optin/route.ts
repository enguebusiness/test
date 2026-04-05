import { NextRequest, NextResponse } from "next/server";
import { requireAdmin } from "@/lib/auth-guards";
import { getDb } from "@/lib/db/client";
import { shopKey, decryptRow } from "@/lib/db/crypto";

/**
 * Normalise un numéro de téléphone français vers le format E.164 (+33…).
 * Retourne null si le format n'est pas reconnu.
 */
function normalizeFrPhone(raw: string): string | null {
  const digits = raw.replace(/\D/g, "");
  if (digits.startsWith("33") && digits.length === 11) return `+${digits}`;
  if (digits.startsWith("0") && digits.length === 10) return `+33${digits.slice(1)}`;
  return null;
}

/**
 * POST /api/admin/sms/bulk-optin
 * Active les rappels SMS pour tous les clients ayant un numéro de téléphone valide.
 * Normalise le numéro en E.164 au passage.
 * Requiert : admin authentifié.
 */
export async function POST(_req: NextRequest) {
  const { error: authError, ctx } = await requireAdmin();
  if (authError) return authError;
  const { shopId } = ctx!;

  const db = getDb(shopId);
  const key = shopKey(shopId);

  // Récupérer tous les clients avec un numéro de téléphone non nul
  const rawCustomers = db
    .prepare("SELECT id, phone FROM customers WHERE shop_id = ? AND phone IS NOT NULL")
    .all(shopId) as any[];

  const customers = rawCustomers.map((c) => decryptRow(c, key, ["phone"]));

  const toUpdate = customers
    .map((c: any) => ({ id: c.id, normalized: normalizeFrPhone(c.phone ?? "") }))
    .filter((c: any) => c.normalized !== null);

  if (toUpdate.length === 0) {
    return NextResponse.json({ updated: 0, message: "Aucun numéro valide trouvé" });
  }

  const updateStmt = db.prepare(
    "UPDATE customers SET sms_opted_in = 1, phone_normalized = ? WHERE id = ? AND shop_id = ?"
  );

  let updated = 0;
  for (const c of toUpdate) {
    try {
      const result = updateStmt.run(c.normalized, c.id, shopId);
      if (result.changes > 0) updated++;
    } catch {
      // skip
    }
  }

  return NextResponse.json({ updated, total: toUpdate.length });
}
