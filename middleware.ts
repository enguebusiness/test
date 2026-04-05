import { NextResponse } from "next/server";
import type { NextRequest } from "next/server";

// Middleware minimal — l'auth est gérée dans chaque route/page via requireAdmin() et verifySession()
export function middleware(request: NextRequest) {
  return NextResponse.next();
}

export const config = {
  matcher: [],
};
