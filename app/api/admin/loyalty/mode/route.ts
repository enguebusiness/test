import { NextRequest, NextResponse } from "next/server";
import { requireAdmin } from "@/lib/auth-guards";
import { getDb } from "@/lib/db/client";

export async function GET() {
  const { error: authError, ctx } = await requireAdmin();
  if (authError) return authError;
  const { shopId } = ctx!;

  const db = getDb(shopId);
  const row = db.prepare("SELECT loyalty_mode FROM shops WHERE id = ?").get(shopId) as { loyalty_mode: string } | undefined;
  const loyaltyMode: "visits" | "points" = row?.loyalty_mode === "points" ? "points" : "visits";
  return NextResponse.json({ loyaltyMode });
}

export async function PATCH(request: NextRequest) {
  const { error: authError, ctx } = await requireAdmin();
  if (authError) return authError;
  const { shopId } = ctx!;

  const { loyaltyMode } = await request.json();
  if (loyaltyMode !== "visits" && loyaltyMode !== "points") {
    return NextResponse.json({ error: "Valeur invalide (visits | points)" }, { status: 400 });
  }

  const db = getDb(shopId);
  db.prepare("UPDATE shops SET loyalty_mode = ? WHERE id = ?").run(loyaltyMode, shopId);

  return NextResponse.json({ loyaltyMode });
}
