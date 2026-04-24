import { NextResponse } from "next/server";

/**
 * POST /api/auth/select-shop
 * Since sessions now embed shopId directly in the admin_session cookie,
 * multi-shop selection is handled at login time. This route is kept for
 * API compatibility but no longer performs any database operations.
 */
export async function POST() {
  return NextResponse.json({ ok: true });
}

/**
 * DELETE /api/auth/select-shop
 * Kept for compatibility — session is cleared via /api/auth/logout instead.
 */
export async function DELETE() {
  return NextResponse.json({ ok: true });
}
