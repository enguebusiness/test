import { redirect } from "next/navigation";
import type { Metadata } from "next";
import { getSupabaseServerClient, getShopId } from "@/lib/supabase/server";
import { getSupabaseAdminClient } from "@/lib/supabase/admin";
import { SellerManager } from "./SellerManager";
import { SellerInviteLink } from "./SellerInviteLink";
import { ShopTagsManager } from "./ShopTagsManager";
import { StripeSettings } from "./StripeSettings";
import { AppleWalletPreview, GoogleWalletPreview } from "@/components/wallet/WalletCardPreview";
import { SmsOptinCard } from "./SmsOptinCard";
import { SmsStatsCard } from "./SmsStatsCard";
import { EmailTemplateSettings } from "./EmailTemplateSettings";
import { RebookingPhoneInput } from "./RebookingPhoneInput";
import { TestEmailSender } from "./TestEmailSender";
import { PosConnectionCard } from "./PosConnectionCard";
import { SmartSendSettings } from "./SmartSendSettings";
import { ProductMappingRules } from "./ProductMappingRules";
import { PosTestSimulator } from "./PosTestSimulator";
import { PageWrapper } from "@/components/ui/PageWrapper";

export const metadata: Metadata = { title: "Paramètres" };

const T = {
  text: "#1C1C1E", textTer: "#8E8E93", textQ: "#AEAEB2",
  accent: "#5865F2", accentLight: "#EEF0FF",
};

function SectionCard({ number, title, description, children, id }: {
  number: string; title: string; description: string; children: React.ReactNode; id?: string;
}) {
  return (
    <div id={id} className="space-y-4">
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
  const [sellersRes, shopRes, deletionRes, posRes] = await Promise.all([
    admin.from("sellers").select("*").eq("shop_id", shopId).order("name"),
    admin.from("shops").select("name, shop_type, visit_tags, visit_reward_threshold, wallet_bg_color, wallet_fg_color, wallet_label_color, wallet_logo_url, wallet_strip_url, wallet_logo_text, wallet_tagline, wallet_program_name, email_header_bg_color, email_header_logo_url, email_header_banner_url, rebooking_phone").eq("id", shopId).single(),
    admin.from("deletion_requests").select("id", { count: "exact", head: true }).eq("shop_id", shopId).eq("status", "pending"),
    (admin as any).from("pos_connections").select("provider, active, merchant_id, last_synced_at").eq("shop_id", shopId).eq("active", true).maybeSingle(),
  ]);

  const isGrooming = (shopRes.data as any)?.shop_type === "grooming";
  const pendingDeletionsCount = deletionRes.count ?? 0;

  const shopData = shopRes.data as {
    name?: string; shop_type?: string; visit_tags?: string[]; visit_reward_threshold?: number;
    wallet_bg_color?: string | null; wallet_fg_color?: string | null; wallet_label_color?: string | null;
    wallet_logo_url?: string | null; wallet_strip_url?: string | null; wallet_logo_text?: string | null;
    wallet_tagline?: string | null; wallet_program_name?: string | null;
    email_header_bg_color?: string | null; email_header_logo_url?: string | null; email_header_banner_url?: string | null;
    rebooking_phone?: string | null;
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

  return (
    <PageWrapper className="max-w-2xl space-y-12">
      <div>
        <h1 className="text-2xl font-bold" style={{ color: T.text }}>Paramètres</h1>
        <p className="mt-1 text-sm" style={{ color: T.textTer }}>
          Gérez les catégories d'achat, la carte fidélité et votre équipe.
        </p>
      </div>

      <div style={{ borderTop: "1px solid #E5E5EA" }} />

      {!isGrooming && (
        <>
          <SectionCard number="1" title="Catégories d'achat" description="Ce que vous vendez — vos vendeur(euse)s choisissent la catégorie à chaque passage.">
            <ShopTagsManager initialTags={visitTags} />
          </SectionCard>
          <div style={{ borderTop: "1px solid #E5E5EA" }} />
        </>
      )}

      {!isGrooming && (
        <>
          <SectionCard number="2" title="Carte de fidélité" description="La carte que vos client(e)s voient sur leur téléphone.">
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
        </>
      )}

      {!isGrooming && (
        <>
          <SectionCard number="3" title="Paiement en ligne (Stripe)" description="Configurez vos clés Stripe et activez le paiement à la réservation pour chaque prestation.">
            <StripeSettings />
          </SectionCard>
          <div style={{ borderTop: "1px solid #E5E5EA" }} />
        </>
      )}

      {!isGrooming && (
        <>
          <SectionCard number="4" title="Caisse enregistreuse" description="Connectez votre caisse pour importer automatiquement les ventes dans les fiches clients.">
            <PosConnectionCard connection={(posRes.data as any) ?? null} />
          </SectionCard>
          <div style={{ borderTop: "1px solid #E5E5EA" }} />
        </>
      )}

      {!isGrooming && (
        <>
          <SectionCard number="5" title="Mapping produits → catégories" description="Configurez comment les articles de votre caisse sont classés dans vos catégories d'achat.">
            <ProductMappingRules visitTags={visitTags} />
          </SectionCard>
          <div style={{ borderTop: "1px solid #E5E5EA" }} />
        </>
      )}

      {!isGrooming && (
        <>
          <SectionCard number="6" title="Tester la caisse" description="Simulez un encaissement pour vérifier que tout fonctionne (mapping, catégories, fiche client).">
            <PosTestSimulator />
          </SectionCard>
          <div style={{ borderTop: "1px solid #E5E5EA" }} />
        </>
      )}

      {!isGrooming && (
        <>
          <SectionCard number="7" title="Envoi intelligent" description="Le système choisit automatiquement le meilleur canal (email ou Wallet) pour chaque client.">
            <SmartSendSettings
              initial={{
                channelAutoEnabled: (shopData as any)?.channel_auto_enabled ?? true,
                channelFallbackHours: (shopData as any)?.channel_fallback_hours ?? 48,
                frequencyCap7d: (shopData as any)?.frequency_cap_7d ?? 2,
                frequencyCap30d: (shopData as any)?.frequency_cap_30d ?? 4,
                stopOnPurchaseDays: (shopData as any)?.stop_on_purchase_days ?? 3,
              }}
            />
          </SectionCard>
          <div style={{ borderTop: "1px solid #E5E5EA" }} />
        </>
      )}

      {isGrooming && (
        <>
          <SectionCard number="1" title="Emails — Apparence" description="Personnalisez la bannière de vos emails de rendez-vous avec votre couleur et votre logo.">
            <EmailTemplateSettings
              shopName={shopData?.name ?? ""}
              initial={{
                headerBgColor:  shopData?.email_header_bg_color   ?? null,
                headerLogoUrl:  shopData?.email_header_logo_url   ?? null,
                headerBannerUrl: shopData?.email_header_banner_url ?? null,
              }}
            />
          </SectionCard>
          <div style={{ borderTop: "1px solid #E5E5EA" }} />
        </>
      )}

      {isGrooming && (
        <>
          <SectionCard number="2" title="Téléphone de contact" description="Le numéro affiché dans les emails pour reprendre rendez-vous (CTA « Appeler »).">
            <RebookingPhoneInput initial={shopData?.rebooking_phone ?? ""} />
          </SectionCard>
          <div style={{ borderTop: "1px solid #E5E5EA" }} />
        </>
      )}

      {isGrooming && (
        <>
          <SectionCard number="3" title="Tester les emails" description="Envoyez-vous chaque template pour vérifier le rendu dans votre boîte de réception.">
            <TestEmailSender />
          </SectionCard>
          <div style={{ borderTop: "1px solid #E5E5EA" }} />
        </>
      )}

      {isGrooming && (
        <>
          <SectionCard number="4" title="Rappels SMS" description="Activez les rappels SMS la veille des rendez-vous pour réduire les no-shows.">
            <div className="space-y-3">
              <SmsStatsCard />
              <SmsOptinCard />
            </div>
          </SectionCard>
          <div style={{ borderTop: "1px solid #E5E5EA" }} />
        </>
      )}

      <SectionCard number={isGrooming ? "5" : "8"} title="Mon équipe" description="Ajoutez vos vendeur(euse)s et donnez-leur accès à l'application.">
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

      <>
        <div style={{ borderTop: "1px solid #E5E5EA" }} />
        <SectionCard id="rgpd" number={isGrooming ? "6" : "9"} title="Données &amp; RGPD" description="Demandes de suppression de compte et journal d'audit.">
            <div className="space-y-3">
              <a
                href="/admin/deletion-requests"
                className="flex items-center justify-between rounded-2xl px-4 py-3 transition-all hover:shadow-sm"
                style={{ background: "#FFFFFF", border: "1px solid #E5E5EA" }}
              >
                <div>
                  <p className="text-sm font-medium" style={{ color: "#1C1C1E" }}>Suppressions de compte</p>
                  <p className="text-xs mt-0.5" style={{ color: "#8E8E93" }}>
                    {pendingDeletionsCount > 0 ? `${pendingDeletionsCount} demande${pendingDeletionsCount > 1 ? "s" : ""} en attente` : "Aucune demande en attente"}
                  </p>
                </div>
                {pendingDeletionsCount > 0 && (
                  <span
                    className="flex h-6 min-w-6 items-center justify-center rounded-full px-1.5 text-[11px] font-bold"
                    style={{ background: "#FFE5E5", color: "#DC2626" }}
                  >
                    {pendingDeletionsCount}
                  </span>
                )}
              </a>
              <a
                href="/admin/audit"
                className="flex items-center justify-between rounded-2xl px-4 py-3 transition-all hover:shadow-sm"
                style={{ background: "#FFFFFF", border: "1px solid #E5E5EA" }}
              >
                <p className="text-sm font-medium" style={{ color: "#1C1C1E" }}>Journal d'audit</p>
                <span className="text-xs" style={{ color: "#8E8E93" }}>→</span>
              </a>
            </div>
          </SectionCard>
      </>
    </PageWrapper>
  );
}
