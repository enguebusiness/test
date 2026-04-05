import { NextRequest, NextResponse } from "next/server";
import { requireAuth } from "@/lib/auth-guards";
import { getDb } from "@/lib/db/client";

/** DELETE /api/visits/[id] — annulation rapide (undo 5s) */
export async function DELETE(_request: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;

  const { error: authError, ctx } = await requireAuth();
  if (authError) return authError;
  const { shopId } = ctx!;

  const db = getDb(shopId);

  // Sécurité : vérifier que la visite appartient à cette boutique et est récente (<2 min)
  const visit = db.prepare(
    "SELECT id, created_at, shop_id FROM visits WHERE id = ? AND shop_id = ?"
  ).get(id, shopId) as { id: string; created_at: string; shop_id: string } | undefined;

  if (!visit) return NextResponse.json({ error: "Visite introuvable" }, { status: 404 });

  const ageMs = Date.now() - new Date(visit.created_at).getTime();
  if (ageMs > 2 * 60 * 1000) {
    return NextResponse.json({ error: "Délai d'annulation dépassé" }, { status: 409 });
  }

  try {
    db.prepare("DELETE FROM visits WHERE id = ? AND shop_id = ?").run(id, shopId);
    return NextResponse.json({ success: true });
  } catch (error) {
    return NextResponse.json({ error: "Erreur serveur" }, { status: 500 });
  }
}

export async function PATCH(request: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;

  const { error: authError, ctx } = await requireAuth();
  if (authError) return authError;
  const { shopId } = ctx!;

  const body = await request.json();
  const patch: Record<string, unknown> = {};
  if (body.grooming_notes !== undefined) patch.grooming_notes = body.grooming_notes || null;
  if (body.coat_condition !== undefined) patch.coat_condition = body.coat_condition || null;

  if (Object.keys(patch).length === 0) {
    return NextResponse.json({ error: "Aucun champ à mettre à jour" }, { status: 400 });
  }

  const db = getDb(shopId);

  try {
    const sets = Object.keys(patch).map(k => `${k} = ?`).join(", ");
    db.prepare(`UPDATE visits SET ${sets} WHERE id = ? AND shop_id = ?`)
      .run(...Object.values(patch), id, shopId);

    const updated = db.prepare("SELECT * FROM visits WHERE id = ? AND shop_id = ?").get(id, shopId);
    if (!updated) return NextResponse.json({ error: "Visite introuvable" }, { status: 404 });
    return NextResponse.json(updated);
  } catch (error) {
    return NextResponse.json({ error: "Erreur serveur" }, { status: 500 });
  }
}
