import { redirect } from "next/navigation";
import type { Metadata } from "next";
import { getSupabaseServerClient, getShopId } from "@/lib/supabase/server";
import { getSupabaseAdminClient } from "@/lib/supabase/admin";
import { SellerManager } from "./SellerManager";
import { SellerInviteLink } from "./SellerInviteLink";
import { ShopTagsManager } from "./ShopTagsManager";
import { LoyaltySettings } from "./LoyaltySettings";

export const metadata: Metadata = { title: "Paramètres" };

function SectionCard({
  number,
  title,
  description,
  children,
}: {
  number: string;
  title: string;
  description: string;
  children: React.ReactNode;
}) {
  return (
    <div className="space-y-4">
      <div className="flex items-start gap-4">
        <div
          className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full text-xs font-bold"
          style={{
            background: "rgba(229,229,229,0.06)",
            border: "0.5px solid rgba(229,229,229,0.14)",
            color: "rgba(229,229,229,0.4)",
          }}
        >
          {number}
        </div>
        <div>
          <p className="text-sm font-semibold text-white/70">{title}</p>
          <p className="mt-0.5 text-xs text-white/30">{description}</p>
        </div>
      </div>
      <div className="pl-12">{children}</div>
    </div>
  );
}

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
    <div className="max-w-2xl space-y-12">
      <div>
        <h1 className="text-2xl font-semibold text-white">Paramètres</h1>
        <p className="mt-1 text-sm text-white/30">
          Configurez votre programme de fidélité et gérez votre équipe.
        </p>
      </div>

      {/* Séparateur */}
      <div style={{ borderTop: "0.5px solid rgba(229,229,229,0.07)" }} />

      {/* 1 — Programme de fidélité */}
      <SectionCard
        number="1"
        title="Programme de fidélité"
        description="Définissez combien de passages déclenchent une récompense, et ce que reçoit la cliente."
      >
        <LoyaltySettings
          initialThreshold={rewardThreshold}
          initialDiscountPct={rewardDiscountPct}
          initialRewardType={rewardType}
          initialRewardLabel={rewardLabel}
        />
      </SectionCard>

      <div style={{ borderTop: "0.5px solid rgba(229,229,229,0.07)" }} />

      {/* 2 — Catégories d'achat */}
      <SectionCard
        number="2"
        title="Catégories d'achat"
        description="Les catégories que vos vendeuses sélectionnent à chaque passage. Organisez-les en sous-catégories pour plus de précision."
      >
        <ShopTagsManager initialTags={visitTags} />
      </SectionCard>

      <div style={{ borderTop: "0.5px solid rgba(229,229,229,0.07)" }} />

      {/* 3 — Équipe */}
      <SectionCard
        number="3"
        title="Mon équipe"
        description="Ajoutez vos vendeuses et générez un lien d'accès pour qu'elles puissent se connecter à leur espace."
      >
        <div className="space-y-4">
          <SellerManager shopId={shopId} sellers={sellersRes.data ?? []} />
          <div
            className="rounded-xl p-4"
            style={{ background: "rgba(255,255,255,0.02)", border: "0.5px solid rgba(229,229,229,0.08)" }}
          >
            <p className="mb-3 text-xs font-medium text-white/35">
              Lien d'inscription — à envoyer à une nouvelle vendeuse
            </p>
            <SellerInviteLink />
          </div>
        </div>
      </SectionCard>
    </div>
  );
}
