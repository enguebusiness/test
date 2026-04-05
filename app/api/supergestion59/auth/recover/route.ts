import { NextRequest, NextResponse } from "next/server";
import { recoverWithCode } from "@/lib/db/superadmin";

const COOKIE_OPTS = {
  httpOnly: true,
  secure:   process.env.NODE_ENV === "production",
  sameSite: "strict" as const,
  path:     "/",
};

/**
 * POST /api/supergestion59/auth/recover
 * Changement d'ordinateur — email + password + TOTP + code de secours.
 */
export async function POST(request: NextRequest) {
  const { email, password, totpCode, recoveryCode, deviceName } =
    await request.json() as {
      email: string; password: string; totpCode: string;
      recoveryCode: string; deviceName?: string;
    };

  if (!email || !password || !totpCode || !recoveryCode) {
    return NextResponse.json({ error: "Tous les champs sont requis" }, { status: 400 });
  }

  const ua   = request.headers.get("user-agent") ?? "Appareil inconnu";
  const name = deviceName || ua.slice(0, 80);

  const result = await recoverWithCode(email, password, totpCode, recoveryCode, name);

  if (!result.ok) {
    return NextResponse.json({ error: result.reason }, { status: 401 });
  }

  const response = NextResponse.json({ ok: true, codesLeft: result.codesLeft });

  response.cookies.set("sg_session", result.sessionToken, {
    ...COOKIE_OPTS,
    maxAge: 7 * 24 * 3_600,
  });
  response.cookies.set("sg_device", result.deviceToken, {
    ...COOKIE_OPTS,
    maxAge: 365 * 24 * 3_600,
  });

  return response;
}
