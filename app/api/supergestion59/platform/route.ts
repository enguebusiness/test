import { NextRequest, NextResponse } from "next/server";
import { requireSuperRole } from "@/lib/supergestion59-guard";
import { getPlatformConfig, setPlatformConfig } from "@/lib/db/superadmin";

const REFERRAL_KEYS = ["recurrence_logo_url", "referral_photo_url", "referral_name", "referral_pitch", "referral_whatsapp", "referral_phone"] as const;

export async function GET(request: NextRequest) {
  const { response } = await requireSuperRole(request);
  if (response) return response;

  return NextResponse.json(
    Object.fromEntries(REFERRAL_KEYS.map(k => [k, getPlatformConfig(k)]))
  );
}

export async function PATCH(request: NextRequest) {
  const { response } = await requireSuperRole(request);
  if (response) return response;

  const body = await request.json() as Record<string, string | null>;
  for (const k of REFERRAL_KEYS) {
    if (k in body) setPlatformConfig(k, body[k] ?? null);
  }

  return NextResponse.json({ ok: true });
}
