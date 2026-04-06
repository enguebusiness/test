import { NextRequest, NextResponse } from "next/server";
import { requireSuperRole } from "@/lib/supergestion59-guard";
import { getPlatformConfig, setPlatformConfig } from "@/lib/db/superadmin";

export async function GET(request: NextRequest) {
  const { response } = await requireSuperRole(request);
  if (response) return response;

  return NextResponse.json({
    recurrence_logo_url: getPlatformConfig("recurrence_logo_url"),
  });
}

export async function PATCH(request: NextRequest) {
  const { response } = await requireSuperRole(request);
  if (response) return response;

  const body = await request.json() as { recurrence_logo_url?: string | null };

  if ("recurrence_logo_url" in body) {
    setPlatformConfig("recurrence_logo_url", body.recurrence_logo_url ?? null);
  }

  return NextResponse.json({ ok: true });
}
