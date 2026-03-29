import { NextRequest, NextResponse } from "next/server";
import { getSupabaseServerClient } from "@/lib/supabase/server";

/** POST /api/admin/view-mode — bascule en vue vendeuse */
export async function POST(request: NextRequest) {
  const supabase = await getSupabaseServerClient();
  const { data: { user } } = await supabase.auth.getUser();

  if (!user || user.app_metadata?.role !== "admin") {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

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
