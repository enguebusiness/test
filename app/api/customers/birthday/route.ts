import { NextRequest, NextResponse } from "next/server";
import { getSupabaseAdminClient } from "@/lib/supabase/admin";
import { verifyOptinToken } from "@/lib/utils";

/**
 * POST /api/customers/birthday
 * Enregistre le jour et mois d'anniversaire d'une cliente via la page welcome.
 * Authentification par token opt-in (même token que la confirmation d'inscription).
 * On ne collecte que "MM-DD" — aucune année stockée.
 *
 * Body : { token: string, birthMonthDay: string } — format "MM-DD" ex: "03-15"
 */
export async function POST(request: NextRequest) {
  const body = await request.json() as { token?: string; birthMonthDay?: string };
  const { token, birthMonthDay } = body;

  if (!token || !birthMonthDay) {
    return NextResponse.json({ error: "Paramètres manquants" }, { status: 400 });
  }

  // Valider le format MM-DD
  if (!/^\d{2}-\d{2}$/.test(birthMonthDay)) {
    return NextResponse.json({ error: "Format invalide (MM-DD attendu)" }, { status: 400 });
  }
  const [mm, dd] = birthMonthDay.split("-").map(Number);
  if (mm < 1 || mm > 12 || dd < 1 || dd > 31) {
    return NextResponse.json({ error: "Date invalide" }, { status: 400 });
  }

  const payload = await verifyOptinToken(token, process.env.OPTIN_SECRET ?? "fallback-secret");
  if (!payload) {
    return NextResponse.json({ error: "Lien expiré" }, { status: 401 });
  }

  const admin = getSupabaseAdminClient();
  const { error } = await admin
    .from("customers")
    .update({ birth_month_day: birthMonthDay })
    .eq("shop_id", payload.shopId)
    .eq("email", payload.email);

  if (error) return NextResponse.json({ error: error.message }, { status: 500 });
  return NextResponse.json({ success: true });
}
