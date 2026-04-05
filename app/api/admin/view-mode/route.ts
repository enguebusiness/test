import { NextRequest, NextResponse } from "next/server";
import { requireAdmin } from "@/lib/auth-guards";

/** POST /api/admin/view-mode — bascule en vue vendeuse */
export async function POST(_request: NextRequest) {
  const { error: authError } = await requireAdmin();
  if (authError) return authError;

  const response = NextResponse.json({ ok: true });
  response.cookies.set("view_override", "seller", {
    path: "/",
    httpOnly: true,
    sameSite: "lax",
    maxAge: 60 * 60 * 24, // 24h
  });
  return response;
}

/** DELETE /api/admin/view-mode — revient en vue gérant */
export async function DELETE(_request: NextRequest) {
  const response = NextResponse.json({ ok: true });
  response.cookies.delete("view_override");
  return response;
}
