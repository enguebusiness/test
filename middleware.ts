import { NextRequest, NextResponse } from "next/server";

export function middleware(request: NextRequest) {
  const { pathname } = request.nextUrl;

  // Les routes API admin nécessitent une session (double protection)
  // La vérification principale reste dans chaque route handler
  // Ce middleware ajoute une couche de défense en profondeur

  // Bloquer les requêtes sans cookie de session sur /api/admin/*
  if (pathname.startsWith("/api/admin/")) {
    // Supabase SSR stocke le token sous la forme sb-<project-ref>-auth-token
    // (éventuellement chunké : sb-<ref>-auth-token.0, .1, …)
    const hasCookie = Array.from(request.cookies.getAll()).some(
      (c) => c.name.includes("supabase") || c.name.startsWith("sb-")
    );

    if (!hasCookie) {
      return NextResponse.json({ error: "Non authentifié" }, { status: 401 });
    }
  }

  return NextResponse.next();
}

export const config = {
  matcher: ["/api/admin/:path*"],
};
