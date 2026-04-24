import { NextRequest, NextResponse } from "next/server";
import { loginStep2 } from "@/lib/db/superadmin";

const COOKIE_OPTS = {
  httpOnly: true,
  secure:   process.env.NODE_ENV === "production",
  sameSite: "strict" as const,
  path:     "/",
};

/** POST /api/supergestion59/auth/totp — étape 2 : TOTP + device binding */
export async function POST(request: NextRequest) {
  const { tempToken, code } = await request.json() as { tempToken: string; code: string };
  if (!tempToken || !code) {
    return NextResponse.json({ error: "Paramètres manquants" }, { status: 400 });
  }

  // Récupérer le device token existant s'il y a (MacBook déjà connu)
  const existingDevice = request.cookies.get("sg_device")?.value;
  const userAgent      = request.headers.get("user-agent") ?? "Appareil inconnu";
  const deviceName     = userAgent.slice(0, 80);

  const result = loginStep2(tempToken, code, existingDevice, deviceName);

  if (!result.ok) {
    return NextResponse.json({ error: "Code TOTP incorrect" }, { status: 401 });
  }

  const response = NextResponse.json({ ok: true, deviceIsNew: result.deviceIsNew });

  // Cookie session — 7 jours
  response.cookies.set("sg_session", result.sessionToken, {
    ...COOKIE_OPTS,
    maxAge: 7 * 24 * 3_600,
  });

  // Cookie device — 1 an (permet de reconnaître le MacBook)
  response.cookies.set("sg_device", result.deviceToken, {
    ...COOKIE_OPTS,
    maxAge: 365 * 24 * 3_600,
  });

  return response;
}
