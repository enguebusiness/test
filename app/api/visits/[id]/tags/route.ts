import { NextRequest, NextResponse } from "next/server";
import { requireAuth } from "@/lib/auth-guards";
import { getDb } from "@/lib/db/client";

export async function PATCH(request: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  try {
    const { id } = await params;
    const body = await request.json();
    const { tags = [] } = body;

    const { error: authError, ctx } = await requireAuth();
    if (authError) return authError;
    const { shopId } = ctx!;

    const db = getDb(shopId);
    db.prepare("UPDATE visits SET tags = ? WHERE id = ? AND shop_id = ?")
      .run(JSON.stringify(tags), id, shopId);

    return NextResponse.json({ success: true });
  } catch (error) {
    console.error("[PATCH /api/visits/[id]/tags]", error);
    return NextResponse.json({ error: "Erreur serveur" }, { status: 500 });
  }
}
