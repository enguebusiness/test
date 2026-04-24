import { NextRequest, NextResponse } from "next/server";
import { requireAuth } from "@/lib/auth-guards";
import { getDb } from "@/lib/db/client";
import { randomBytes, createHash } from "crypto";

function opaqueId() {
  return createHash("md5").update(randomBytes(16)).digest("hex");
}

export async function POST(request: NextRequest) {
  try {
    const { customerId, note } = await request.json();
    if (!customerId) return NextResponse.json({ error: "customerId requis" }, { status: 400 });

    const { error: authError, ctx } = await requireAuth();
    if (authError) return authError;
    const { shopId, userId } = ctx!;

    const db = getDb(shopId);

    const customer = db
      .prepare("SELECT id FROM customers WHERE id = ? AND shop_id = ? LIMIT 1")
      .get(customerId, shopId) as any;

    if (!customer) return NextResponse.json({ error: "Client introuvable" }, { status: 404 });

    const id  = opaqueId();
    const now = new Date().toISOString();

    db.prepare(
      `INSERT INTO custom_promo_requests (id, shop_id, customer_id, requested_by, note, status, created_at)
       VALUES (?, ?, ?, ?, ?, 'pending', ?)`
    ).run(id, shopId, customerId, userId, note?.trim() || null, now);

    return NextResponse.json({ id });
  } catch (e) {
    console.error("[POST /api/custom-promos/request]", e);
    return NextResponse.json({ error: "Erreur serveur" }, { status: 500 });
  }
}
