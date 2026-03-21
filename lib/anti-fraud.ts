import { getSupabaseAdminClient } from "@/lib/supabase/admin";

interface AntiFraudResult {
  allowed: boolean;
  nextAllowedAt?: Date;
}

/**
 * Vérifie l'anti-fraude : une seule visite autorisée par client par intervalle de cooldown.
 * Double protection : vérification applicative + index unique PostgreSQL.
 */
export async function checkAntiFraud(
  customerId: string,
  shopId: string,
  cooldownHours = 3
): Promise<AntiFraudResult> {
  const supabase = getSupabaseAdminClient();

  const cutoff = new Date(Date.now() - cooldownHours * 60 * 60 * 1000).toISOString();

  const { data, error } = await supabase
    .from("visits")
    .select("created_at")
    .eq("customer_id", customerId)
    .eq("shop_id", shopId)
    .gte("created_at", cutoff)
    .order("created_at", { ascending: false })
    .limit(1)
    .maybeSingle();

  if (error) {
    console.error("[anti-fraud] Erreur requête:", error);
    // En cas d'erreur DB, on bloque par sécurité
    return { allowed: false };
  }

  if (!data) {
    return { allowed: true };
  }

  const lastVisit = new Date(data.created_at);
  const nextAllowedAt = new Date(lastVisit.getTime() + cooldownHours * 60 * 60 * 1000);

  return { allowed: false, nextAllowedAt };
}
