import { NextRequest, NextResponse } from "next/server";
import { requireAdmin } from "@/lib/auth-guards";
import { getDb } from "@/lib/db/client";
import type { CustomSegmentDef } from "@/app/(admin)/segments/segment-definitions";

function getSegments(db: ReturnType<typeof getDb>, shopId: string): CustomSegmentDef[] {
  const row = db.prepare("SELECT custom_segments FROM shops WHERE id = ?").get(shopId) as any;
  if (!row?.custom_segments) return [];
  try {
    return JSON.parse(row.custom_segments) as CustomSegmentDef[];
  } catch {
    return [];
  }
}

function saveSegments(db: ReturnType<typeof getDb>, shopId: string, segments: CustomSegmentDef[]) {
  db.prepare("UPDATE shops SET custom_segments = ? WHERE id = ?").run(JSON.stringify(segments), shopId);
}

/** GET /api/admin/segments — liste les segments custom */
export async function GET() {
  const { error: authError, ctx } = await requireAdmin();
  if (authError) return authError;
  const { shopId } = ctx!;

  const db = getDb(shopId);
  const segments = getSegments(db, shopId);
  return NextResponse.json({ segments });
}

/** POST /api/admin/segments — crée ou remplace un segment custom */
export async function POST(request: NextRequest) {
  const { error: authError, ctx } = await requireAdmin();
  if (authError) return authError;
  const { shopId } = ctx!;

  const body = await request.json() as { segment: CustomSegmentDef };
  if (!body.segment?.id || !body.segment?.label?.trim()) {
    return NextResponse.json({ error: "segment.id et segment.label requis" }, { status: 400 });
  }

  const db = getDb(shopId);
  const segments = getSegments(db, shopId);
  const existing = segments.findIndex(s => s.id === body.segment.id);
  if (existing >= 0) {
    segments[existing] = body.segment;
  } else {
    segments.push(body.segment);
  }
  saveSegments(db, shopId, segments);
  return NextResponse.json({ segment: body.segment });
}

/** DELETE /api/admin/segments?id=X — supprime un segment custom */
export async function DELETE(request: NextRequest) {
  const { error: authError, ctx } = await requireAdmin();
  if (authError) return authError;
  const { shopId } = ctx!;

  const id = request.nextUrl.searchParams.get("id");
  if (!id) return NextResponse.json({ error: "id requis" }, { status: 400 });

  const db = getDb(shopId);
  const segments = getSegments(db, shopId);
  saveSegments(db, shopId, segments.filter(s => s.id !== id));
  return NextResponse.json({ deleted: id });
}
