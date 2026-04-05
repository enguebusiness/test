import { redirect } from "next/navigation";
import { getSupabaseServerClient, getShopId } from "@/lib/supabase/server";
import { getSupabaseAdminClient } from "@/lib/supabase/admin";
import type { Metadata } from "next";
import { LoyaltyRewardsClient } from "./LoyaltyRewardsClient";
import { LoyaltyModeToggle } from "./LoyaltyModeToggle";
import { PageWrapper } from "@/components/ui/PageWrapper";

export const metadata: Metadata = { title: "Fidélité" };

export default async function LoyaltyPage() {
  const supabase = await getSupabaseServerClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (user?.app_metadata?.role !== "admin") redirect("/admin/dashboard");

  const shopId = await getShopId();
  if (!shopId) return null;

  const admin = getSupabaseAdminClient();
  const [{ data: rewards }, { data: shopRow }] = await Promise.all([
    (admin as any)
      .from("loyalty_rewards")
      .select("id, name, points_cost, sort_order")
      .eq("shop_id", shopId)
      .eq("active", true)
      .order("sort_order", { ascending: true })
      .order("points_cost", { ascending: true }),
    admin
      .from("shops")
      .select("loyalty_mode, visit_reward_threshold")
      .eq("id", shopId)
      .single(),
  ]);
  const loyaltyMode: "visits" | "points" = ((shopRow as any)?.loyalty_mode === "points") ? "points" : "visits";
  const visitRewardThreshold: number = (shopRow as any)?.visit_reward_threshold ?? 10;

  return (
    <PageWrapper className="space-y-8 max-w-xl">
      <div>
        <h1 className="text-2xl font-bold" style={{ color: "#1C1C1E" }}>Fidélité</h1>
        <p className="mt-1 text-sm" style={{ color: "#8E8E93" }}>
          Programme de récompenses pour vos client(e)s
        </p>
      </div>

      {/* Mode fidélité */}
      <div>
        <p className="text-xs font-semibold uppercase tracking-widest mb-4" style={{ color: "#AEAEB2" }}>
          Mode du programme
        </p>
        <LoyaltyModeToggle initialMode={loyaltyMode} />
      </div>

      {/* Programme explainer */}
      <div className="rounded-2xl p-4" style={{ background: "linear-gradient(135deg, #0B1120, #0F1B2E)" }}>
        <div className="flex items-center gap-3">
          <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl text-xl" style={{ background: "rgba(251,191,36,0.12)", border: "1px solid rgba(251,191,36,0.2)" }}>
            ⭐
          </div>
          <div>
            {loyaltyMode === "points" ? (
              <>
                <p className="text-sm font-bold" style={{ color: "#FFFFFF" }}>1€ dépensé = 1 point</p>
                <p className="text-xs mt-0.5" style={{ color: "rgba(255,255,255,0.45)" }}>
                  Crédité automatiquement après chaque achat · pour toutes vos clientes
                </p>
              </>
            ) : (
              <>
                <p className="text-sm font-bold" style={{ color: "#FFFFFF" }}>Récompense tous les {visitRewardThreshold} passages</p>
                <p className="text-xs mt-0.5" style={{ color: "rgba(255,255,255,0.45)" }}>
                  Déclenchée automatiquement · configurable dans les paramètres
                </p>
              </>
            )}
          </div>
        </div>
      </div>

      {/* Rewards list */}
      <div>
        <p className="text-xs font-semibold uppercase tracking-widest mb-4" style={{ color: "#AEAEB2" }}>
          {loyaltyMode === "visits" ? "Paliers de visite" : "Paliers de récompense"}
        </p>
        <LoyaltyRewardsClient initialRewards={rewards ?? []} loyaltyMode={loyaltyMode} />
      </div>
    </PageWrapper>
  );
}
