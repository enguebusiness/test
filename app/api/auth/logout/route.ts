import { NextRequest, NextResponse } from "next/server";
import { revokeSession } from "@/lib/db/auth";

export async function POST(request: NextRequest) {
  const token = request.cookies.get("admin_session")?.value;
  if (token) {
    await revokeSession(token);
  }
  const response = NextResponse.json({ ok: true });
  response.cookies.set("admin_session", "", { maxAge: 0, path: "/" });
  return response;
}
