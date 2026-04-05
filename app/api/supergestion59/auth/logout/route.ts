import { NextResponse } from "next/server";

export async function POST() {
  const response = NextResponse.json({ ok: true });
  response.cookies.set("sg_session", "", { maxAge: 0, path: "/" });
  // On garde sg_device — il représente l'appareil, pas la session
  return response;
}
