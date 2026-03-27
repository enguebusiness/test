import { redirect } from "next/navigation";
import type { Metadata } from "next";
import { getSupabaseServerClient, getShopId } from "@/lib/supabase/server";
import { getSupabaseAdminClient } from "@/lib/supabase/admin";
import { SellerManager } from "./SellerManager";
import { SellerInviteLink } from "./SellerInviteLink";
import { ShopTagsManager } from "./ShopTagsManager";
import { LoyaltySettings } from "./LoyaltySettings";
import { AppleWalletPreview, GoogleWalletPreview } from "@/components/wallet/WalletCardPreview";

export const metadata: Metadata = { title: "Paramètres" };

const T = {
  text: "#1C1C1E", textTer: "#8E8E93", textQ: "#AEAEB2",
  accent: "#5865F2", accentLight: "#EEF0FF",
};

function SectionCard({ number, title, description, children }: {
  number: string; title: string; description: string; children: React.ReactNode;
}) {
  return (
    <div className="space-y-4">
      <div className="flex items-start gap-4">
        <div
          className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full text-xs font-bold"
          style={{ background: T.accentLight, color: T.accent }}
        >
          {number}
        </div>
        <div>
          <p className="text-sm font-semibold" style={{ color: T.text }}>{title}</p>
          <p className="mt-0.5 text-xs" style={{ color: T.textTer }}>{description}</p>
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
    admin.from("shops").select("name, visit_tags, visit_reward_threshold, visit_reward_discount_pct, reward_type, reward_label, reward_amount_euros, reward_min_purchase_euros, wallet_bg_color, wallet_fg_color, wallet_label_color, wallet_logo_url, wallet_strip_url, wallet_logo_text, wallet_tagline, wallet_program_name").eq("id", shopId).single(),
  ]);

  const shopData = shopRes.data as {
    name?: string; visit_tags?: string[]; visit_reward_threshold?: number;
    visit_reward_discount_pct?: number; reward_type?: "voucher_pct" | "gift" | "voucher_fixed"; reward_label?: string | null;
    reward_amount_euros?: number | null; reward_min_purchase_euros?: number | null;
    wallet_bg_color?: string | null; wallet_fg_color?: string | null; wallet_label_color?: string | null;
    wallet_logo_url?: string | null; wallet_strip_url?: string | null; wallet_logo_text?: string | null;
    wallet_tagline?: string | null; wallet_program_name?: string | null;
  } | null;

  const walletDesign = {
    bgColor: shopData?.wallet_bg_color ?? "#1a1a2e",
    fgColor: shopData?.wallet_fg_color ?? "#ffffff",
    labelColor: shopData?.wallet_label_color ?? "#e8c547",
    logoUrl: shopData?.wallet_logo_url ?? null,
    stripUrl: shopData?.wallet_strip_url ?? null,
    logoText: shopData?.wallet_logo_text ?? shopData?.name ?? "",
    tagline: shopData?.wallet_tagline ?? null,
    programName: shopData?.wallet_program_name ?? null,
  };

  const visitTags: string[] = shopData?.visit_tags ?? ["Robe", "Haut", "Bas", "Accessoire", "Chaussures", "Veste / Manteau", "Lingerie", "Autre"];
  const rewardThreshold: number = shopData?.visit_reward_threshold ?? 10;
  const rewardDiscountPct: number = shopData?.visit_reward_discount_pct ?? 20;
  const rewardType: "voucher_pct" | "gift" | "voucher_fixed" = shopData?.reward_type ?? "voucher_pct";
  const rewardLabel: string = shopData?.reward_label ?? "";
  const rewardAmountEuros: number = shopData?.reward_amount_euros ?? 10;
  const rewardMinPurchaseEuros: number | null = shopData?.reward_min_purchase_euros ?? null;

  return (
    <div className="max-w-2xl space-y-12">
      <div>
        <h1 className="text-2xl font-bold" style={{ color: T.text }}>Paramètres</h1>
        <p className="mt-1 text-sm" style={{ color: T.textTer }}>
          Configurez votre programme de fidélité et gérez votre équipe.
        </p>
      </div>

      <div style={{ borderTop: "1px solid #E5E5EA" }} />

      <SectionCard number="1" title="Programme de fidélité" description="Après combien de visites votre client(e) gagne une récompense ? Et quelle récompense reçoit-il(elle) ?">
        <LoyaltySettings
          initialThreshold={rewardThreshold}
          initialDiscountPct={rewardDiscountPct}
          initialRewardType={rewardType}
          initialRewardLabel={rewardLabel}
          initialRewardAmountEuros={rewardAmountEuros}
          initialRewardMinPurchaseEuros={rewardMinPurchaseEuros}
        />
      </SectionCard>

      <div style={{ borderTop: "1px solid #E5E5EA" }} />

      <SectionCard number="2" title="Catégories d'achat" description="Ce que vous vendez — vos vendeur(euse)s choisissent la catégorie à chaque passage.">
        <ShopTagsManager initialTags={visitTags} />
      </SectionCard>

      <div style={{ borderTop: "1px solid #E5E5EA" }} />

      <SectionCard number="3" title="Carte de fidélité" description="La carte que vos client(e)s voient sur leur téléphone.">
        <div className="space-y-6">
          <div>
            <p className="text-[10px] font-semibold uppercase tracking-widest mb-3" style={{ color: T.textQ }}>Apple Wallet</p>
            <AppleWalletPreview design={walletDesign} visitCount={3} threshold={rewardThreshold} />
          </div>
          <div>
            <p className="text-[10px] font-semibold uppercase tracking-widest mb-3" style={{ color: T.textQ }}>Google Wallet</p>
            <GoogleWalletPreview design={walletDesign} visitCount={3} threshold={rewardThreshold} />
          </div>
        </div>
      </SectionCard>

      <div style={{ borderTop: "1px solid #E5E5EA" }} />

      <SectionCard number="4" title="Mon équipe" description="Ajoutez vos vendeur(euse)s et donnez-leur accès à l'application.">
        <div className="space-y-4">
          <SellerManager shopId={shopId} sellers={sellersRes.data ?? []} />
          <div className="bento-card p-4">
            <p className="mb-3 text-xs font-medium" style={{ color: T.textTer }}>
              Envoyez ce lien à un(e) nouveau(elle) vendeur(euse) pour qu'il(elle) puisse se connecter
            </p>
            <SellerInviteLink />
          </div>
        </div>
      </SectionCard>
    </div>
  );
}
