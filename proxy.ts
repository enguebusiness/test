import { NextResponse, type NextRequest } from "next/server";

// Proxy minimal — l'auth est gérée dans chaque route/page (requireAdmin, verifySession).
// better-sqlite3 ne peut pas tourner dans l'Edge runtime du proxy.
export function proxy(request: NextRequest) {
  return NextResponse.next();
}

export const config = {
  matcher: [],
};
