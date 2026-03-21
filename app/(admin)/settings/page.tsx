import { redirect } from "next/navigation";
import { getSupabaseServerClient, getShopId } from "@/lib/supabase/server";
import { getSupabaseAdminClient } from "@/lib/supabase/admin";
import { SellerManager } from "./SellerManager";
import { SellerInviteLink } from "./SellerInviteLink";
import { ShopTagsManager } from "./ShopTagsManager";
import { LoyaltySettings } from "./LoyaltySettings";

export const metadata = { title: "Paramètres" };

export default async function SettingsPage() {
  const supabase = await getSupabaseServerClient();
  const { data: { user } } = await supabase.auth.getUser();

  if (user?.app_metadata?.role !== "admin") redirect("/admin/dashboard");

  const shopId = await getShopId();
  if (!shopId) return null;

  const admin = getSupabaseAdminClient();
  const [sellersRes, shopRes] = await Promise.all([
    admin.from("sellers").select("*").eq("shop_id", shopId).order("name"),
    admin
      .from("shops")
      .select("visit_tags, visit_reward_threshold, visit_reward_discount_pct, reward_type, reward_label")
      .eq("id", shopId)
      .single(),
  ]);

  const shopData = shopRes.data as {
    visit_tags?: string[];
    visit_reward_threshold?: number;
    visit_reward_discount_pct?: number;
    reward_type?: "voucher_pct" | "gift";
    reward_label?: string | null;
  } | null;
  const visitTags: string[] = shopData?.visit_tags ?? [
    "Robe", "Haut", "Bas", "Accessoire", "Chaussures", "Veste / Manteau", "Lingerie", "Autre",
  ];
  const rewardThreshold: number = shopData?.visit_reward_threshold ?? 10;
  const rewardDiscountPct: number = shopData?.visit_reward_discount_pct ?? 20;
  const rewardType: "voucher_pct" | "gift" = shopData?.reward_type ?? "voucher_pct";
  const rewardLabel: string = shopData?.reward_label ?? "";

  return (
    <div className="space-y-10">
      <div>
        <h1 className="serif text-2xl font-semibold text-white">Paramètres</h1>
      </div>

      {/* Programme de fidélité */}
      <div>
        <p className="mb-4 text-[10px] font-medium uppercase tracking-widest text-white/30">
          Programme de fidélité
        </p>
        <LoyaltySettings
          initialThreshold={rewardThreshold}
          initialDiscountPct={rewardDiscountPct}
          initialRewardType={rewardType}
          initialRewardLabel={rewardLabel}
        />
      </div>

      {/* Tags de visite */}
      <div>
        <p className="mb-4 text-[10px] font-medium uppercase tracking-widest text-white/30">
          Tags de visite
        </p>
        <ShopTagsManager initialTags={visitTags} />
      </div>

      {/* Accès vendeuses */}
      <div>
        <p className="mb-4 text-[10px] font-medium uppercase tracking-widest text-white/30">
          Accès vendeuses
        </p>
        <SellerInviteLink />
      </div>

      {/* Équipe */}
      <div>
        <p className="mb-4 text-[10px] font-medium uppercase tracking-widest text-white/30">
          Équipe — Vendeuses
        </p>
        <SellerManager shopId={shopId} sellers={sellersRes.data ?? []} />
      </div>
    </div>
  );
}
