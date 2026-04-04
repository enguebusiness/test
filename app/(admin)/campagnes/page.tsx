import { redirect } from "next/navigation";
import type { Metadata } from "next";
import { getSupabaseServerClient, getShopId } from "@/lib/supabase/server";
import { getSupabaseAdminClient } from "@/lib/supabase/admin";
import { PageWrapper } from "@/components/ui/PageWrapper";

export const metadata: Metadata = { title: "Campagnes" };

const T = { text: "#1C1C1E", textTer: "#8E8E93", accent: "#5865F2" };

const STATUS_STYLES: Record<string, { label: string; bg: string; color: string }> = {
  active:    { label: "Active",    bg: "#E8F8EE", color: "#15803D" },
  draft:     { label: "Brouillon", bg: "#F2F2F7", color: "#8E8E93" },
  scheduled: { label: "Programmée",bg: "#EEF0FF", color: "#5865F2" },
  paused:    { label: "En pause",  bg: "#FFF3E0", color: "#FF9500" },
  completed: { label: "Terminée",  bg: "#F2F2F7", color: "#8E8E93" },
};

// Automations par défaut (celles qui existent dans automation_configs)
const AUTO_CAMPAIGNS = [
  { name: "Bienvenue", objective: "Accueillir les nouveaux clients", trigger: "1er passage enregistré", icon: "👋" },
  { name: "Récompense atteinte", objective: "Récompenser la fidélité", trigger: "Palier de visites atteint", icon: "🎁" },
  { name: "Relance inactivité", objective: "Réactiver les dormants", trigger: "45 jours sans visite", icon: "📩" },
  { name: "Anniversaire", objective: "Créer un lien émotionnel", trigger: "Date d'anniversaire", icon: "🎂" },
  { name: "Offre VIP", objective: "Fidéliser les meilleurs clients", trigger: "Segment VIP", icon: "⭐" },
];

export default async function CampagnesPage() {
  const supabase = await getSupabaseServerClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (user?.app_metadata?.role !== "admin") redirect("/admin/dashboard");

  const shopId = await getShopId();
  if (!shopId) return null;

  const admin = getSupabaseAdminClient();

  // Récupérer les campagnes programmées existantes
  const { data: scheduled } = await (admin as any)
    .from("scheduled_campaigns")
    .select("id, name, status, scheduled_at, sent_count, created_at")
    .eq("shop_id", shopId)
    .order("created_at", { ascending: false })
    .limit(20);

  const campaigns = (scheduled ?? []) as Array<{
    id: string; name: string; status: string;
    scheduled_at: string | null; sent_count: number | null; created_at: string;
  }>;

  return (
    <PageWrapper className="max-w-2xl space-y-8">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold" style={{ color: T.text }}>Campagnes</h1>
          <p className="mt-1 text-sm" style={{ color: T.textTer }}>
            Ponctuelles et automatiques — tout au même endroit.
          </p>
        </div>
        <button
          className="flex items-center gap-2 rounded-full px-4 py-2.5 text-sm font-bold transition-all active:scale-95"
          style={{ background: T.accent, color: "#FFFFFF" }}
        >
          + Nouvelle campagne
        </button>
      </div>

      {/* Automations */}
      <div>
        <p className="text-xs font-semibold mb-3" style={{ color: T.textTer }}>
          Scénarios automatiques
        </p>
        <div className="space-y-2">
          {AUTO_CAMPAIGNS.map((c) => (
            <div
              key={c.name}
              className="flex items-center justify-between rounded-2xl px-5 py-3.5"
              style={{ background: "#FFFFFF", border: "1px solid #E5E5EA" }}
            >
              <div className="flex items-center gap-3 min-w-0">
                <span className="text-lg">{c.icon}</span>
                <div className="min-w-0">
                  <p className="text-sm font-semibold" style={{ color: T.text }}>{c.name}</p>
                  <p className="text-xs mt-0.5" style={{ color: T.textTer }}>
                    {c.trigger} · {c.objective}
                  </p>
                </div>
              </div>
              <span
                className="shrink-0 rounded-full px-2.5 py-1 text-[11px] font-semibold"
                style={{ background: "#E8F8EE", color: "#15803D" }}
              >
                Active
              </span>
            </div>
          ))}
        </div>
      </div>

      {/* Campagnes ponctuelles */}
      <div>
        <p className="text-xs font-semibold mb-3" style={{ color: T.textTer }}>
          Campagnes ponctuelles
        </p>
        {campaigns.length === 0 ? (
          <div className="rounded-2xl py-10 text-center" style={{ background: "#F8F9FA", border: "1px solid #E5E5EA" }}>
            <p className="text-sm" style={{ color: T.textTer }}>
              Aucune campagne pour le moment.
            </p>
            <p className="text-xs mt-1" style={{ color: "#AEAEB2" }}>
              Créez votre première campagne pour communiquer avec vos clients.
            </p>
          </div>
        ) : (
          <div className="space-y-2">
            {campaigns.map((c) => {
              const s = STATUS_STYLES[c.status] ?? STATUS_STYLES.draft;
              return (
                <div
                  key={c.id}
                  className="flex items-center justify-between rounded-2xl px-5 py-3.5"
                  style={{ background: "#FFFFFF", border: "1px solid #E5E5EA" }}
                >
                  <div className="min-w-0">
                    <p className="text-sm font-semibold" style={{ color: T.text }}>
                      {c.name || "Sans titre"}
                    </p>
                    <p className="text-xs mt-0.5" style={{ color: T.textTer }}>
                      {c.scheduled_at
                        ? new Date(c.scheduled_at).toLocaleDateString("fr-FR", { day: "numeric", month: "short", hour: "2-digit", minute: "2-digit" })
                        : new Date(c.created_at).toLocaleDateString("fr-FR", { day: "numeric", month: "short" })}
                      {c.sent_count != null && ` · ${c.sent_count} envoyé${c.sent_count > 1 ? "s" : ""}`}
                    </p>
                  </div>
                  <span
                    className="shrink-0 rounded-full px-2.5 py-1 text-[11px] font-semibold"
                    style={{ background: s.bg, color: s.color }}
                  >
                    {s.label}
                  </span>
                </div>
              );
            })}
          </div>
        )}
      </div>
    </PageWrapper>
  );
}
