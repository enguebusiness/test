import { NextRequest, NextResponse } from "next/server";
import { getDb, allShopIds } from "@/lib/db/client";

export const runtime = "nodejs";

type Params = { deviceId: string; passTypeId: string; serialNumber: string };

/**
 * POST — Apple appelle cet endpoint quand l'utilisateur ajoute le pass à son Wallet.
 * Body JSON : { "pushToken": "..." }
 * Header : Authorization: ApplePass {authenticationToken}  (= customer.id)
 * serialNumber = customer.id (défini dans lib/wallet/apple.ts)
 */
export async function POST(
  request: NextRequest,
  { params }: { params: Promise<Params> }
) {
  const { serialNumber } = await params;
  const authHeader = request.headers.get("authorization") ?? "";
  const authToken  = authHeader.replace(/^ApplePass\s+/i, "").trim();

  // authenticationToken dans le pass = customer.id
  if (!authToken || authToken !== serialNumber) {
    return new NextResponse(null, { status: 401 });
  }

  let pushToken: string | undefined;
  try {
    const body = await request.json() as { pushToken?: string };
    pushToken = body.pushToken;
  } catch {
    return new NextResponse(null, { status: 400 });
  }
  if (!pushToken) return new NextResponse(null, { status: 400 });

  for (const shopId of allShopIds()) {
    const db  = getDb(shopId);
    const row = db.prepare("SELECT id FROM customers WHERE id = ? AND shop_id = ? LIMIT 1")
      .get(serialNumber, shopId);
    if (!row) continue;

    db.prepare("UPDATE customers SET apple_push_token = ? WHERE id = ? AND shop_id = ?")
      .run(pushToken, serialNumber, shopId);
    return new NextResponse(null, { status: 201 });
  }

  return new NextResponse(null, { status: 404 });
}

/**
 * DELETE — Apple appelle cet endpoint quand l'utilisateur supprime le pass de son Wallet.
 */
export async function DELETE(
  request: NextRequest,
  { params }: { params: Promise<Params> }
) {
  const { serialNumber } = await params;
  const authHeader = request.headers.get("authorization") ?? "";
  const authToken  = authHeader.replace(/^ApplePass\s+/i, "").trim();

  if (!authToken || authToken !== serialNumber) {
    return new NextResponse(null, { status: 401 });
  }

  for (const shopId of allShopIds()) {
    const db  = getDb(shopId);
    const row = db.prepare("SELECT id FROM customers WHERE id = ? AND shop_id = ? LIMIT 1")
      .get(serialNumber, shopId);
    if (!row) continue;

    db.prepare("UPDATE customers SET apple_push_token = NULL WHERE id = ? AND shop_id = ?")
      .run(serialNumber, shopId);
    return new NextResponse(null, { status: 200 });
  }

  return new NextResponse(null, { status: 404 });
}
