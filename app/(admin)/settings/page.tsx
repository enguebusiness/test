import { redirect } from "next/navigation";
import Link from "next/link";
import type { Metadata } from "next";
import { cookies } from "next/headers";
import { verifySession } from "@/lib/db/auth";
import { getDb } from "@/lib/db/client";
import {
  Store, Zap, CreditCard, Users, Award, Shield, ChevronRight, Mail, Phone, Send, MessageSquare, Wallet, ChevronLeft, MapPin, Smartphone, Scissors,
} from "lucide-react";
import { SellerManager } from "./SellerManager";
import { SellerInviteLink } from "./SellerInviteLink";
import { EmailTemplateSettings } from "./EmailTemplateSettings";
import { WalletCardSettings } from "./WalletCardSettings";
import { UI_FEATURES } from "@/lib/ui-flags";
import { RebookingPhoneInput } from "./RebookingPhoneInput";
import { TestEmailSender } from "./TestEmailSender";
import { SmsOptinCard } from "./SmsOptinCard";
import { SmsStatsCard } from "./SmsStatsCard";
import { PageWrapper } from "@/components/ui/PageWrapper";

export const metadata: Metadata = { title: "Réglages" };
export const dynamic = "force-dynamic";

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
        <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full text-xs font-bold"
          style={{ background: T.accentLight, color: T.accent }}>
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
  const jar = await cookies();
  const token = jar.get("admin_session")?.value;
  if (!token) redirect("/login");
  const session = await verifySession(token);
  if (!session) redirect("/login");
  const { shopId } = session;

  // Admin-only
  const db = getDb(shopId);
  const adminUser = db.prepare("SELECT id FROM admin_users WHERE id=? AND shop_id=?").get(session.userId, shopId);
  if (!adminUser) redirect("/admin/dashboard");

  const shopRow = db.prepare(
    "SELECT name, shop_type, email_header_bg_color, email_header_logo_url, email_header_banner_url, rebooking_phone, wallet_primary_color, wallet_logo_url, wallet_strip_url FROM shops WHERE id=?"
  ).get(shopId) as {
    name?: string; shop_type?: string;
    email_header_bg_color?: string | null; email_header_logo_url?: string | null; email_header_banner_url?: string | null;
    wallet_primary_color?: string | null; wallet_logo_url?: string | null; wallet_strip_url?: string | null;
    rebooking_phone?: string | null;
  } | null;

  const pendingDeletionsRow = db.prepare(
    "SELECT COUNT(*) as cnt FROM deletion_requests WHERE shop_id=? AND status='pending'"
  ).get(shopId) as { cnt: number };
  const pendingDeletionsCount = pendingDeletionsRow?.cnt ?? 0;

  const sellers = db.prepare(
    "SELECT * FROM sellers WHERE shop_id=? ORDER BY name ASC"
  ).all(shopId) as any[];

  const isGrooming = shopRow?.shop_type === "grooming";
  const shopData = shopRow;

  // ── Retail hub ────────────────────────────────────────────────────────────────
  if (!isGrooming) {
    const cards = [
      {
        href: "/admin/settings/caisse",
        icon: Store,
        iconBg: "#FFF3E0",
        iconColor: "#FF9500",
        title: "Caisse enregistreuse",
        description: "Connectez votre caisse et gérez les catégories de visite manuelle.",
      },
      {
        href: "/admin/settings/envoi",
        icon: Zap,
        iconBg: "#F3E8FF",
        iconColor: "#9B59B6",
        title: "Envoi intelligent",
        description: "Canal automatique, fréquence d'envoi, délai d'arrêt après achat.",
      },
      {
        href: "/admin/loyalty",
        icon: Award,
        iconBg: "#FEF9C3",
        iconColor: "#CA8A04",
        title: "Fidélité",
        description: "Programme de points et récompenses pour vos clientes fidèles.",
      },
      {
        href: "/admin/settings/equipe",
        icon: Users,
        iconBg: "#EEF0FF",
        iconColor: "#5865F2",
        title: "Mon équipe",
        description: "Accès vendeur(euse)s et lien d'invitation.",
      },
      ...(UI_FEATURES.wallet ? [{
        href: "/admin/settings/wallet",
        icon: Wallet,
        iconBg: "#FFF0F5",
        iconColor: "#FF2D55",
        title: "Wallet & Carte fidélité",
        description: "Couleur, logo et bannière de votre carte Apple Wallet / Google Wallet.",
      }] : []),
      {
        href: "/admin/settings/boutique",
        icon: MapPin,
        iconBg: "#F0F7FF",
        iconColor: "#3B82F6",
        title: "Coordonnées boutique",
        description: "Adresse, téléphone, horaires et expiration des points de fidélité.",
      },
      {
        href: "/admin/settings/welcome",
        icon: Smartphone,
        iconBg: "#F0FFF4",
        iconColor: "#22C55E",
        title: "Page fidélité client",
        description: "Fond et bannière de la page de suivi des points de vos clients.",
      },
      {
        href: "/admin/deletion-requests",
        icon: Shield,
        iconBg: "#F2F2F7",
        iconColor: "#8E8E93",
        title: "Données & RGPD",
        description: "Demandes de suppression de compte et journal d'audit.",
        badge: pendingDeletionsCount > 0 ? pendingDeletionsCount : undefined,
      },
    ];

    return (
      <PageWrapper className="space-y-6">
        <div>
          <h1 className="text-xl font-bold" style={{ color: T.text, letterSpacing: "-0.02em" }}>Réglages</h1>
          <p className="mt-0.5 text-sm" style={{ color: T.textTer }}>Configurez votre boutique</p>
        </div>

        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
          {cards.map(({ href, icon: Icon, iconBg, iconColor, title, description, badge }) => (
            <Link
              key={href}
              href={href}
              className="group flex items-center gap-4 rounded-2xl p-4 transition-all hover:shadow-sm"
              style={{ background: "#FFFFFF", border: "1px solid #E5E5EA" }}
            >
              <div
                className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl transition-transform group-hover:scale-105"
                style={{ background: iconBg }}
              >
                <Icon className="h-5 w-5" style={{ color: iconColor }} />
              </div>
              <div className="min-w-0 flex-1">
                <div className="flex items-center gap-2">
                  <p className="text-sm font-semibold" style={{ color: T.text }}>{title}</p>
                  {badge !== undefined && (
                    <span className="flex h-5 min-w-5 items-center justify-center rounded-full px-1.5 text-[10px] font-bold"
                      style={{ background: "#FFE5E5", color: "#DC2626" }}>
                      {badge}
                    </span>
                  )}
                </div>
                <p className="mt-0.5 text-xs leading-relaxed" style={{ color: T.textTer }}>{description}</p>
              </div>
              <ChevronRight className="h-4 w-4 shrink-0 transition-transform group-hover:translate-x-0.5" style={{ color: "#C7C7CC" }} />
            </Link>
          ))}
        </div>
      </PageWrapper>
    );
  }

  // ── Grooming : sections numérotées ─────────────────────────────────────────────
  return (
    <PageWrapper className="max-w-2xl space-y-12">
      <div>
        <h1 className="text-2xl font-bold" style={{ color: T.text }}>Paramètres</h1>
        <p className="mt-1 text-sm" style={{ color: T.textTer }}>
          Gérez les emails, votre équipe et les données.
        </p>
      </div>

      <div style={{ borderTop: "1px solid #E5E5EA" }} />

      <SectionCard number="1" title="Emails — Apparence" description="Personnalisez la bannière de vos emails de rendez-vous avec votre couleur et votre logo.">
        <EmailTemplateSettings
          shopName={shopData?.name ?? ""}
          initial={{
            headerBgColor: shopData?.email_header_bg_color ?? null,
            headerLogoUrl: shopData?.email_header_logo_url ?? null,
            headerBannerUrl: shopData?.email_header_banner_url ?? null,
          }}
        />
      </SectionCard>
      <div style={{ borderTop: "1px solid #E5E5EA" }} />

      {UI_FEATURES.wallet && (
        <>
          <SectionCard number="2" title="Wallet & Carte fidélité" description="Personnalisez l'apparence de votre carte Apple Wallet et Google Wallet.">
            <WalletCardSettings
              shopName={shopData?.name ?? ""}
              initial={{
                primaryColor: shopData?.wallet_primary_color ?? null,
                logoUrl:      shopData?.wallet_logo_url      ?? null,
                stripUrl:     shopData?.wallet_strip_url     ?? null,
              }}
            />
          </SectionCard>
          <div style={{ borderTop: "1px solid #E5E5EA" }} />
        </>
      )}

      <SectionCard number="3" title="Téléphone de contact" description="Le numéro affiché dans les emails pour reprendre rendez-vous (CTA « Appeler »).">
        <RebookingPhoneInput initial={shopData?.rebooking_phone ?? ""} />
      </SectionCard>
      <div style={{ borderTop: "1px solid #E5E5EA" }} />

      <SectionCard number="4" title="Tester les emails" description="Envoyez-vous chaque template pour vérifier le rendu dans votre boîte de réception.">
        <TestEmailSender />
      </SectionCard>
      <div style={{ borderTop: "1px solid #E5E5EA" }} />

      <SectionCard number="5" title="Paiement Stripe" description="Clés API et tarifs par prestation pour le paiement en ligne à la réservation.">
        <Link
          href="/admin/settings/stripe"
          className="flex items-center justify-between rounded-2xl px-4 py-3 transition-all hover:shadow-sm"
          style={{ background: "#FFFFFF", border: "1px solid #E5E5EA" }}
        >
          <div className="flex items-center gap-3">
            <div className="flex h-9 w-9 items-center justify-center rounded-xl" style={{ background: "#E8FAF0" }}>
              <CreditCard className="h-4 w-4" style={{ color: "#34C759" }} />
            </div>
            <div>
              <p className="text-sm font-semibold" style={{ color: T.text }}>Configurer Stripe</p>
              <p className="text-xs" style={{ color: T.textTer }}>Clés API · Tarifs par prestation</p>
            </div>
          </div>
          <ChevronLeft className="h-4 w-4 rotate-180" style={{ color: "#C7C7CC" }} />
        </Link>
      </SectionCard>
      <div style={{ borderTop: "1px solid #E5E5EA" }} />

      <SectionCard number="6" title="Prestations de toilettage" description="Configurez vos prestations et leurs durées par défaut.">
        <Link
          href="/admin/settings/services"
          className="flex items-center justify-between rounded-2xl px-4 py-3 transition-all hover:shadow-sm"
          style={{ background: "#FFFFFF", border: "1px solid #E5E5EA" }}
        >
          <div className="flex items-center gap-3">
            <div className="flex h-9 w-9 items-center justify-center rounded-xl" style={{ background: "#EEF0FF" }}>
              <Scissors className="h-4 w-4" style={{ color: "#5865F2" }} />
            </div>
            <div>
              <p className="text-sm font-semibold" style={{ color: T.text }}>Gérer les prestations</p>
              <p className="text-xs" style={{ color: T.textTer }}>Toilettage · Bain · Coupe · Griffes</p>
            </div>
          </div>
          <ChevronLeft className="h-4 w-4 rotate-180" style={{ color: "#C7C7CC" }} />
        </Link>
      </SectionCard>
      <div style={{ borderTop: "1px solid #E5E5EA" }} />

      <SectionCard number="7" title="Rappels SMS" description="Activez les rappels SMS la veille des rendez-vous pour réduire les no-shows.">
        <div className="space-y-3">
          <SmsStatsCard />
          <SmsOptinCard />
        </div>
      </SectionCard>
      <div style={{ borderTop: "1px solid #E5E5EA" }} />

      <SectionCard number="8" title="Mon équipe" description="Ajoutez vos vendeur(euse)s et donnez-leur accès à l'application.">
        <div className="space-y-4">
          <SellerManager shopId={shopId} sellers={sellers} />
          <div className="bento-card p-4">
            <p className="mb-3 text-xs font-medium" style={{ color: T.textTer }}>
              Envoyez ce lien à un(e) nouveau(elle) vendeur(euse) pour qu'il(elle) puisse se connecter
            </p>
            <SellerInviteLink />
          </div>
        </div>
      </SectionCard>

      <div style={{ borderTop: "1px solid #E5E5EA" }} />
      <SectionCard id="rgpd" number="9" title="Données &amp; RGPD" description="Demandes de suppression de compte et journal d'audit.">
        <div className="space-y-3">
          <a href="/admin/deletion-requests"
            className="flex items-center justify-between rounded-2xl px-4 py-3 transition-all hover:shadow-sm"
            style={{ background: "#FFFFFF", border: "1px solid #E5E5EA" }}>
            <div>
              <p className="text-sm font-medium" style={{ color: "#1C1C1E" }}>Suppressions de compte</p>
              <p className="text-xs mt-0.5" style={{ color: "#8E8E93" }}>
                {pendingDeletionsCount > 0 ? `${pendingDeletionsCount} demande${pendingDeletionsCount > 1 ? "s" : ""} en attente` : "Aucune demande en attente"}
              </p>
            </div>
            {pendingDeletionsCount > 0 && (
              <span className="flex h-6 min-w-6 items-center justify-center rounded-full px-1.5 text-[11px] font-bold"
                style={{ background: "#FFE5E5", color: "#DC2626" }}>
                {pendingDeletionsCount}
              </span>
            )}
          </a>
          <a href="/admin/audit"
            className="flex items-center justify-between rounded-2xl px-4 py-3 transition-all hover:shadow-sm"
            style={{ background: "#FFFFFF", border: "1px solid #E5E5EA" }}>
            <p className="text-sm font-medium" style={{ color: "#1C1C1E" }}>Journal d'audit</p>
            <span className="text-xs" style={{ color: "#8E8E93" }}>→</span>
          </a>
        </div>
      </SectionCard>
    </PageWrapper>
  );
}
