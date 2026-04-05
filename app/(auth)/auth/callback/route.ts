import { NextRequest, NextResponse } from "next/server";

// Supabase OAuth callback — no longer used with SQLite auth.
// Redirect to /login for all requests.
export async function GET(request: NextRequest) {
  const { origin } = new URL(request.url);
  return NextResponse.redirect(`${origin}/login`);
}
