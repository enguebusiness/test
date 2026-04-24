import { NextRequest, NextResponse } from "next/server";
import { requireAuth } from "@/lib/auth-guards";
import { getDb } from "@/lib/db/client";

export async function GET(_req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const { id: petId } = await params;

  const { error: authError, ctx } = await requireAuth();
  if (authError) return authError;
  const { shopId } = ctx!;

  const db = getDb(shopId);

  const data = db
    .prepare(
      "SELECT id, created_at, grooming_notes, coat_condition, observed_needs, added_by FROM visits WHERE shop_id = ? AND pet_id = ? ORDER BY created_at DESC LIMIT 20"
    )
    .all(shopId, petId) as any[];

  return NextResponse.json(data);
}
