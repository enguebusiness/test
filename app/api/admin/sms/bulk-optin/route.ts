import { NextRequest, NextResponse } from "next/server";
import { getSupabaseServerClient, getShopId } from "@/lib/supabase/server";
import { getSupabaseAdminClient } from "@/lib/supabase/admin";

/**
 * Normalise un numéro de téléphone français vers le format E.164 (+33…).
 * Retourne null si le format n'est pas reconnu.
 */
function normalizeFrPhone(raw: string): string | null {
  const digits = raw.replace(/\D/g, "");
  if (digits.startsWith("33") && digits.length === 11) return `+${digits}`;
  if (digits.startsWith("0") && digits.length === 10) return `+33${digits.slice(1)}`;
  return null;
}

/**
 * POST /api/admin/sms/bulk-optin
 * Active les rappels SMS pour tous les clients ayant un numéro de téléphone valide.
 * Normalise le numéro en E.164 au passage.
 * Requiert : admin authentifié.
 */
export async function POST(_req: NextRequest) {
  const supabase = await getSupabaseServerClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user || user.app_metadata?.role !== "admin") {
    return NextResponse.json({ error: "Non autorisé" }, { status: 403 });
  }

  const shopId = await getShopId();
  if (!shopId) return NextResponse.json({ error: "Non autorisé" }, { status: 403 });

  const admin = getSupabaseAdminClient();
  const db = admin as any;

  // Récupérer tous les clients avec un numéro de téléphone non nul
  const { data: customers, error } = await admin
    .from("customers")
    .select("id, phone")
    .eq("shop_id", shopId)
    .not("phone", "is", null);

  if (error) return NextResponse.json({ error: error.message }, { status: 500 });

  const toUpdate = (customers ?? [])
    .map((c: any) => ({ id: c.id, normalized: normalizeFrPhone(c.phone ?? "") }))
    .filter((c: any) => c.normalized !== null);

  if (toUpdate.length === 0) {
    return NextResponse.json({ updated: 0, message: "Aucun numéro valide trouvé" });
  }

  // Update en batch
  let updated = 0;
  for (const c of toUpdate) {
    const { error: updateErr } = await db
      .from("customers")
      .update({ sms_opted_in: true, phone_normalized: c.normalized })
      .eq("id", c.id)
      .eq("shop_id", shopId);
    if (!updateErr) updated++;
  }

  return NextResponse.json({ updated, total: toUpdate.length });
}
