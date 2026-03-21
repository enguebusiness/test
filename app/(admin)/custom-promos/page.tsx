import { getShopId } from "@/lib/supabase/server";
import { getSupabaseAdminClient } from "@/lib/supabase/admin";
import { CustomPromoManager } from "./CustomPromoManager";

export const metadata = { title: "Récompenses personnalisées" };

export default async function CustomPromosPage() {
  const shopId = await getShopId();
  if (!shopId) return null;

  const admin = getSupabaseAdminClient();
  const { data: pending } = await admin
    .from("custom_promo_requests")
    .select("*, customer:customers(id, first_name, last_name, email, visit_count)")
    .eq("shop_id", shopId)
    .eq("status", "pending")
    .order("created_at", { ascending: true });

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-semibold text-white">Récompenses personnalisées</h1>
        <p className="mt-0.5 text-sm text-white/35">
          Offres sur-mesure pour vos clientes fidèles — indépendantes du compteur ou liées à une visite cible
        </p>
      </div>
      <CustomPromoManager shopId={shopId} initialPending={pending ?? []} />
    </div>
  );
}
