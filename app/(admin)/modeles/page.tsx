import { redirect } from "next/navigation";
import type { Metadata } from "next";
import { getSupabaseServerClient, getShopId } from "@/lib/supabase/server";
import { getSupabaseAdminClient } from "@/lib/supabase/admin";
import { PageWrapper } from "@/components/ui/PageWrapper";

export const metadata: Metadata = { title: "Modèles" };

const T = { text: "#1C1C1E", textTer: "#8E8E93" };

export default async function ModelesPage() {
  const supabase = await getSupabaseServerClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (user?.app_metadata?.role !== "admin") redirect("/admin/dashboard");

  const shopId = await getShopId();
  if (!shopId) return null;

  const admin = getSupabaseAdminClient();

  // Récupérer les configs d'automation pour afficher les sujets/messages personnalisés
  const { data: config } = await (admin as any)
    .from("automation_configs")
    .select("post_session_subject, post_session_message, consumable_subject, consumable_message, pet_birthday_subject, pet_birthday_message")
    .eq("shop_id", shopId)
    .maybeSingle();

  const c = config as any;

  const emailTemplates = [
    {
      name: "Bienvenue",
      usage: "Après le 1er passage",
      icon: "👋",
      customizable: false,
    },
    {
      name: "Compte-rendu séance",
      usage: "Après une séance terminée",
      icon: "🐾",
      customizable: true,
      hasCustom: !!c?.post_session_subject || !!c?.post_session_message,
    },
    {
      name: "Rappel consommable",
      usage: "45 jours après un achat produit",
      icon: "🛍",
      customizable: true,
      hasCustom: !!c?.consumable_subject || !!c?.consumable_message,
    },
    {
      name: "Anniversaire animal",
      usage: "Date d'anniversaire de l'animal",
      icon: "🎂",
      customizable: true,
      hasCustom: !!c?.pet_birthday_subject || !!c?.pet_birthday_message,
    },
    {
      name: "Relance inactivité",
      usage: "30 ou 45 jours sans visite",
      icon: "📩",
      customizable: false,
    },
    {
      name: "Confirmation RDV",
      usage: "Après une réservation",
      icon: "✅",
      customizable: false,
    },
    {
      name: "Rappel RDV",
      usage: "La veille du rendez-vous",
      icon: "⏰",
      customizable: false,
    },
  ];

  const walletTemplates = [
    { name: "Nouveau solde de points", usage: "Mise à jour carte fidélité", icon: "💳" },
    { name: "Récompense disponible", usage: "Palier débloqué", icon: "🏆" },
    { name: "Offre expire bientôt", usage: "Dernier rappel avant expiration", icon: "⏰" },
  ];

  return (
    <PageWrapper className="max-w-2xl space-y-8">
      <div>
        <h1 className="text-2xl font-bold" style={{ color: T.text }}>Modèles</h1>
        <p className="mt-1 text-sm" style={{ color: T.textTer }}>
          Templates de messages réutilisables dans vos campagnes.
        </p>
      </div>

      {/* Email templates */}
      <div>
        <p className="text-xs font-semibold mb-3" style={{ color: T.textTer }}>
          Modèles email
        </p>
        <div className="space-y-2">
          {emailTemplates.map((t) => (
            <div
              key={t.name}
              className="flex items-center gap-4 rounded-2xl px-5 py-3.5"
              style={{ background: "#FFFFFF", border: "1px solid #E5E5EA" }}
            >
              <span className="text-lg">{t.icon}</span>
              <div className="min-w-0 flex-1">
                <p className="text-sm font-semibold" style={{ color: T.text }}>{t.name}</p>
                <p className="text-xs mt-0.5" style={{ color: T.textTer }}>
                  {t.usage}
                  {t.hasCustom && (
                    <span className="ml-2 font-medium" style={{ color: "#22C55E" }}>· Personnalisé</span>
                  )}
                </p>
              </div>
              <a
                href="/admin/settings#emails"
                className="shrink-0 rounded-xl px-3 py-1.5 text-[12px] font-semibold"
                style={{ background: "#F2F2F7", color: "#5865F2" }}
              >
                Voir
              </a>
            </div>
          ))}
        </div>
      </div>

      {/* Wallet templates */}
      <div>
        <p className="text-xs font-semibold mb-3" style={{ color: T.textTer }}>
          Notifications Wallet
        </p>
        <div className="space-y-2">
          {walletTemplates.map((t) => (
            <div
              key={t.name}
              className="flex items-center gap-4 rounded-2xl px-5 py-3.5"
              style={{ background: "#FFFFFF", border: "1px solid #E5E5EA" }}
            >
              <span className="text-lg">{t.icon}</span>
              <div className="min-w-0 flex-1">
                <p className="text-sm font-semibold" style={{ color: T.text }}>{t.name}</p>
                <p className="text-xs mt-0.5" style={{ color: T.textTer }}>{t.usage}</p>
              </div>
              <span className="shrink-0 rounded-xl px-3 py-1.5 text-[12px] font-semibold" style={{ background: "#F2F2F7", color: "#8E8E93" }}>
                Auto
              </span>
            </div>
          ))}
        </div>
        <p className="mt-3 text-[11px]" style={{ color: "#AEAEB2" }}>
          Les notifications Wallet sont envoyées automatiquement lors des mises à jour de la carte fidélité.
        </p>
      </div>
    </PageWrapper>
  );
}
