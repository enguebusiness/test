import { getSupabaseServerClient } from "@/lib/supabase/server";
import { NextResponse } from "next/server";

/**
 * Vérifie que la requête vient bien du compte supergestion59.
 * Retourne { user } si autorisé, { response } si refus.
 */
export async function requireSuperRole() {
  const supabase = await getSupabaseServerClient();
  const { data: { user } } = await supabase.auth.getUser();

  if (!user) {
    return { response: NextResponse.json({ error: "Non authentifié" }, { status: 401 }) };
  }
  if (user.app_metadata?.role !== "supergestion59") {
    return { response: NextResponse.json({ error: "Accès refusé" }, { status: 403 }) };
  }
  return { user };
}
