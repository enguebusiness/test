import { getSupabaseAdminClient } from "@/lib/supabase/admin";

const SOFT_WARN_MINUTES = 30;

export interface AntiFraudResult {
  /** Toujours true — plus de blocage dur. */
  allowed: true;
  /** Si true : la vendeuse doit confirmer explicitement avant d'enregistrer. */
  requiresConfirmation: boolean;
  /** ISO string de la dernière visite (présent si requiresConfirmation). */
  lastVisitAt?: string;
}

/**
 * Vérifie si le client a déjà un passage dans les 30 dernières minutes.
 * Ne bloque plus : retourne requiresConfirmation=true pour laisser la vendeuse décider.
 */
export async function checkAntiFraud(
  customerId: string,
  shopId: string,
): Promise<AntiFraudResult> {
  const supabase = getSupabaseAdminClient();
  const cutoff = new Date(Date.now() - SOFT_WARN_MINUTES * 60 * 1000).toISOString();

  const { data } = await supabase
    .from("visits")
    .select("created_at")
    .eq("customer_id", customerId)
    .eq("shop_id", shopId)
    .gte("created_at", cutoff)
    .order("created_at", { ascending: false })
    .limit(1)
    .maybeSingle();

  if (!data) {
    return { allowed: true, requiresConfirmation: false };
  }

  return { allowed: true, requiresConfirmation: true, lastVisitAt: data.created_at };
}
