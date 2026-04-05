import { NextRequest, NextResponse } from "next/server";
import { requireAuth } from "@/lib/auth-guards";
import { getDb } from "@/lib/db/client";
import { shopKey, encrypt, decryptRow } from "@/lib/db/crypto";

const PII = ["email", "first_name", "last_name", "phone"] as const;

/** PATCH /api/customers/[customerId] — mise à jour des notes, prénom, nom */
export async function PATCH(
  request: NextRequest,
  { params }: { params: Promise<{ customerId: string }> }
) {
  const { customerId } = await params;

  const { error: authError, ctx } = await requireAuth();
  if (authError) return authError;
  const { shopId } = ctx!;

  const body = await request.json();
  const key  = shopKey(shopId);

  const patch: Record<string, unknown> = {};
  if (body.notes      !== undefined) patch.notes      = body.notes?.trim()      || null;
  if (body.first_name !== undefined) patch.first_name = body.first_name?.trim() ? encrypt(body.first_name.trim(), key) : null;
  if (body.last_name  !== undefined) patch.last_name  = body.last_name?.trim()  ? encrypt(body.last_name.trim(), key)  : null;

  if (Object.keys(patch).length === 0) {
    return NextResponse.json({ error: "Aucun champ à mettre à jour" }, { status: 400 });
  }

  const db   = getDb(shopId);
  const sets = Object.keys(patch).map(k => `${k} = ?`).join(", ");

  try {
    db.prepare(`UPDATE customers SET ${sets} WHERE id = ? AND shop_id = ?`)
      .run(...Object.values(patch), customerId, shopId);

    const raw = db.prepare(
      "SELECT id, notes, first_name, last_name FROM customers WHERE id = ? AND shop_id = ?"
    ).get(customerId, shopId) as any;

    if (!raw) return NextResponse.json({ error: "Client introuvable" }, { status: 404 });

    const data = decryptRow(raw, key, ["first_name", "last_name"] as any);
    return NextResponse.json(data);
  } catch (error) {
    return NextResponse.json({ error: "Erreur serveur" }, { status: 500 });
  }
}
