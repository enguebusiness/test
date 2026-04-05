import { NextRequest, NextResponse } from "next/server";
import { loginStep1 } from "@/lib/db/superadmin";

/** POST /api/supergestion59/auth/login — étape 1 : email + password */
export async function POST(request: NextRequest) {
  const { email, password } = await request.json() as { email: string; password: string };
  if (!email || !password) {
    return NextResponse.json({ error: "Email et mot de passe requis" }, { status: 400 });
  }

  // Délai fixe pour résister aux timing attacks
  const [result] = await Promise.all([
    loginStep1(email, password),
    new Promise(r => setTimeout(r, 200)),
  ]);

  if (!result.ok) {
    return NextResponse.json({ error: "Identifiants incorrects" }, { status: 401 });
  }

  return NextResponse.json({ tempToken: result.tempToken });
}
