import { getSupabaseAdminClient } from "@/lib/supabase/admin";

/**
 * Vérifie si un feature flag est activé pour une boutique.
 * Priorité : flag shop-specific > flag global.
 * Renvoie false si le flag n'existe pas.
 */
export async function isFeatureEnabled(flagName: string, shopId: string): Promise<boolean> {
  const admin = getSupabaseAdminClient();

  const { data } = await admin
    .from("feature_flags")
    .select("enabled, shop_id")
    .eq("flag_name", flagName)
    .or(`shop_id.eq.${shopId},shop_id.is.null`)
    .order("shop_id", { ascending: false, nullsFirst: false }); // shop-specific first

  if (!data || data.length === 0) return false;

  // Un override shop-specific (shop_id non null) a priorité sur le global
  const shopSpecific = data.find((f) => f.shop_id !== null);
  if (shopSpecific) return shopSpecific.enabled;

  return data[0].enabled;
}

/**
 * Récupère tous les feature flags (pour la page supergestion59).
 * Renvoie les flags globaux + les overrides par boutique.
 */
export async function getAllFlags() {
  const admin = getSupabaseAdminClient();
  const { data } = await admin
    .from("feature_flags")
    .select("*")
    .order("flag_name")
    .order("shop_id", { ascending: true, nullsFirst: true });
  return data ?? [];
}
