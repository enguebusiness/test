import { getShopId } from "@/lib/supabase/server";
import { getSupabaseAdminClient } from "@/lib/supabase/admin";
import { CustomPromoManager } from "./CustomPromoManager";
import type { Metadata } from "next";

export const metadata: Metadata = { title: "Récompenses personnalisées" };

const T = { text: "#1C1C1E", textTer: "#8E8E93" };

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
        <h1 className="text-2xl font-bold" style={{ color: T.text }}>Récompenses personnalisées</h1>
        <p className="mt-0.5 text-sm" style={{ color: T.textTer }}>
          Offres sur-mesure pour vos clientes fidèles — indépendantes du compteur ou liées à une visite cible
        </p>
      </div>
      <CustomPromoManager shopId={shopId} initialPending={pending ?? []} />
    </div>
  );
}
