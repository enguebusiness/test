import { NextRequest, NextResponse } from "next/server";
import { getSupabaseServerClient, getShopId } from "@/lib/supabase/server";
import { getSupabaseAdminClient } from "@/lib/supabase/admin";
import type { CustomSegmentDef } from "@/app/(admin)/segments/segment-definitions";

async function auth(request?: NextRequest) {
  const supabase = await getSupabaseServerClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user || user.app_metadata?.role !== "admin") return null;
  const shopId = await getShopId();
  if (!shopId) return null;
  return { admin: getSupabaseAdminClient(), shopId };
}

async function getSegments(admin: ReturnType<typeof getSupabaseAdminClient>, shopId: string): Promise<CustomSegmentDef[]> {
  const { data } = await (admin as any).from("shops").select("custom_segments").eq("id", shopId).single();
  return (data?.custom_segments as CustomSegmentDef[]) ?? [];
}

async function saveSegments(admin: ReturnType<typeof getSupabaseAdminClient>, shopId: string, segments: CustomSegmentDef[]) {
  await (admin as any).from("shops").update({ custom_segments: segments }).eq("id", shopId);
}

/** GET /api/admin/segments — liste les segments custom */
export async function GET() {
  const ctx = await auth();
  if (!ctx) return NextResponse.json({ error: "Non autorisé" }, { status: 403 });
  const segments = await getSegments(ctx.admin, ctx.shopId);
  return NextResponse.json({ segments });
}

/** POST /api/admin/segments — crée ou remplace un segment custom */
export async function POST(request: NextRequest) {
  const ctx = await auth(request);
  if (!ctx) return NextResponse.json({ error: "Non autorisé" }, { status: 403 });

  const body = await request.json() as { segment: CustomSegmentDef };
  if (!body.segment?.id || !body.segment?.label?.trim()) {
    return NextResponse.json({ error: "segment.id et segment.label requis" }, { status: 400 });
  }

  const segments = await getSegments(ctx.admin, ctx.shopId);
  const existing = segments.findIndex(s => s.id === body.segment.id);
  if (existing >= 0) {
    segments[existing] = body.segment;
  } else {
    segments.push(body.segment);
  }
  await saveSegments(ctx.admin, ctx.shopId, segments);
  return NextResponse.json({ segment: body.segment });
}

/** DELETE /api/admin/segments?id=X — supprime un segment custom */
export async function DELETE(request: NextRequest) {
  const ctx = await auth(request);
  if (!ctx) return NextResponse.json({ error: "Non autorisé" }, { status: 403 });

  const id = request.nextUrl.searchParams.get("id");
  if (!id) return NextResponse.json({ error: "id requis" }, { status: 400 });

  const segments = await getSegments(ctx.admin, ctx.shopId);
  await saveSegments(ctx.admin, ctx.shopId, segments.filter(s => s.id !== id));
  return NextResponse.json({ deleted: id });
}
