/**
 * POST /api/customers/session
 * Valide le token optin et pose un cookie HTTP rcc_token (1 an).
 * Le cookie est partagé entre Safari et la PWA standalone sur iOS.
 */

import { NextRequest, NextResponse } from "next/server";
import { verifyOptinToken } from "@/lib/utils";

export async function POST(request: NextRequest) {
  const { token } = await request.json() as { token: string };
  if (!token) return NextResponse.json({ error: "Token manquant" }, { status: 400 });

  const payload = await verifyOptinToken(token, process.env.OPTIN_SECRET ?? "");
  if (!payload) return NextResponse.json({ error: "Token invalide" }, { status: 401 });

  const response = NextResponse.json({ ok: true });
  response.cookies.set("rcc_token", token, {
    httpOnly: false,
    sameSite: "lax",
    path: "/",
    maxAge: 10 * 365 * 24 * 60 * 60, // 10 ans — token signature valide Infinity
    secure: process.env.NODE_ENV === "production",
  });
  return response;
}
