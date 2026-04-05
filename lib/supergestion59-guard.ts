import { NextRequest, NextResponse } from "next/server";
import { cookies } from "next/headers";
import { verifySuperadminRequest, auditSg } from "@/lib/db/superadmin";

/**
 * Vérifie que la requête vient de supergestion59 via SQLite (plus Supabase).
 * Vérifie les deux cookies : sg_session (7j) ET sg_device (1 an).
 * Les deux doivent être valides — si le device n'est pas reconnu, accès refusé.
 */
export async function requireSuperRole(request?: NextRequest) {
  const jar          = await cookies();
  const sessionToken = jar.get("sg_session")?.value;
  const deviceToken  = jar.get("sg_device")?.value;

  const result = verifySuperadminRequest(sessionToken, deviceToken);

  if (!result.ok) {
    return {
      response: NextResponse.json({ error: "Non authentifié" }, { status: 401 }),
      ctx: null,
    };
  }

  return {
    response: null,
    ctx: {
      userId:      result.userId,
      deviceToken: deviceToken!,
      ip:          request?.headers.get("x-forwarded-for")?.split(",")[0].trim(),
    },
  };
}

/** Raccourci pour les routes API — retourne early si non autorisé. */
export async function guardSuperRoute(request: NextRequest) {
  const { response, ctx } = await requireSuperRole(request);
  if (response) return { error: response, ctx: null };
  return { error: null, ctx: ctx! };
}

export { auditSg };
