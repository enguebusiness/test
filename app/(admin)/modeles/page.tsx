import { redirect } from "next/navigation";
import type { Metadata } from "next";
import { getSupabaseServerClient } from "@/lib/supabase/server";
import { PageWrapper } from "@/components/ui/PageWrapper";

export const metadata: Metadata = { title: "Modèles" };

const T = { text: "#1C1C1E", textTer: "#8E8E93" };

const EMAIL_TEMPLATES = [
  { name: "Bienvenue", usage: "Après le 1er passage", icon: "👋" },
  { name: "Relance 45 jours", usage: "Réactivation client dormant", icon: "📩" },
  { name: "Récompense débloquée", usage: "Palier fidélité atteint", icon: "🎁" },
  { name: "Anniversaire", usage: "Date d'anniversaire client", icon: "🎂" },
  { name: "Offre VIP", usage: "Clients à forte valeur", icon: "⭐" },
];

const WALLET_TEMPLATES = [
  { name: "Nouveau solde de points", usage: "Mise à jour carte fidélité", icon: "💳" },
  { name: "Récompense disponible", usage: "Palier débloqué", icon: "🏆" },
  { name: "Offre expire bientôt", usage: "Dernier rappel avant expiration", icon: "⏰" },
];

export default async function ModelesPage() {
  const supabase = await getSupabaseServerClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (user?.app_metadata?.role !== "admin") redirect("/admin/dashboard");

  return (
    <PageWrapper className="max-w-2xl space-y-8">
      <div>
        <h1 className="text-2xl font-bold" style={{ color: T.text }}>Modèles</h1>
        <p className="mt-1 text-sm" style={{ color: T.textTer }}>
          Templates de messages et offres réutilisables dans vos campagnes.
        </p>
      </div>

      {/* Email templates */}
      <div>
        <p className="text-xs font-semibold mb-3" style={{ color: T.textTer }}>
          Modèles email
        </p>
        <div className="space-y-2">
          {EMAIL_TEMPLATES.map((t) => (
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
              <button
                className="shrink-0 rounded-xl px-3 py-1.5 text-[12px] font-semibold"
                style={{ background: "#F2F2F7", color: "#5865F2" }}
              >
                Modifier
              </button>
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
          {WALLET_TEMPLATES.map((t) => (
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
              <button
                className="shrink-0 rounded-xl px-3 py-1.5 text-[12px] font-semibold"
                style={{ background: "#F2F2F7", color: "#5865F2" }}
              >
                Modifier
              </button>
            </div>
          ))}
        </div>
      </div>
    </PageWrapper>
  );
}
