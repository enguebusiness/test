import { redirect } from "next/navigation";
import type { Metadata } from "next";
import { getSupabaseServerClient, getShopId } from "@/lib/supabase/server";
import { getSupabaseAdminClient } from "@/lib/supabase/admin";
import { PageWrapper } from "@/components/ui/PageWrapper";

export const metadata: Metadata = { title: "Segments" };

const T = { text: "#1C1C1E", textTer: "#8E8E93" };

const DEFAULT_SEGMENTS = [
  { id: "nouveau",     name: "Nouveaux clients", rule: "1er achat < 30 jours", icon: "🆕" },
  { id: "actif",       name: "Actifs réguliers", rule: "≥ 3 visites sur 90 jours", icon: "🔄" },
  { id: "vip",         name: "VIP", rule: "Montant cumulé > 300 €", icon: "⭐" },
  { id: "a_relancer",  name: "À relancer", rule: "Aucune visite depuis 45 jours", icon: "📩" },
  { id: "perdu",       name: "Perdus", rule: "Aucune visite depuis 120 jours", icon: "💤" },
  { id: "gros_panier", name: "Gros paniers", rule: "Panier moyen > 80 €", icon: "💰" },
];

export default async function SegmentsPage() {
  const supabase = await getSupabaseServerClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (user?.app_metadata?.role !== "admin") redirect("/admin/dashboard");

  const shopId = await getShopId();
  if (!shopId) return null;

  const admin = getSupabaseAdminClient();

  // Compter les clients par segment (calcul dynamique)
  const now = Date.now();
  const d30 = new Date(now - 30 * 86_400_000).toISOString();
  const d45 = new Date(now - 45 * 86_400_000).toISOString();
  const d90 = new Date(now - 90 * 86_400_000).toISOString();
  const d120 = new Date(now - 120 * 86_400_000).toISOString();

  const [newRes, activeRes, relanceRes, perduRes, totalRes] = await Promise.all([
    admin.from("customers").select("id", { count: "exact", head: true }).eq("shop_id", shopId).gte("created_at", d30),
    admin.from("customers").select("id", { count: "exact", head: true }).eq("shop_id", shopId).gte("last_visit_at", d90).gte("visit_count", 3),
    admin.from("customers").select("id", { count: "exact", head: true }).eq("shop_id", shopId).lt("last_visit_at", d45).gte("last_visit_at", d120),
    admin.from("customers").select("id", { count: "exact", head: true }).eq("shop_id", shopId).lt("last_visit_at", d120),
    admin.from("customers").select("id", { count: "exact", head: true }).eq("shop_id", shopId),
  ]);

  const counts = [
    newRes.count ?? 0,
    activeRes.count ?? 0,
    0, // VIP — needs amount_cents (coming with POS)
    relanceRes.count ?? 0,
    perduRes.count ?? 0,
    0, // Gros paniers — needs amount_cents
  ];

  const total = totalRes.count ?? 0;

  return (
    <PageWrapper className="max-w-2xl space-y-8">
      <div>
        <h1 className="text-2xl font-bold" style={{ color: T.text }}>Segments</h1>
        <p className="mt-1 text-sm" style={{ color: T.textTer }}>
          Groupes dynamiques de clients, mis à jour automatiquement. {total} client{total > 1 ? "s" : ""} au total.
        </p>
      </div>

      <div className="space-y-3">
        {DEFAULT_SEGMENTS.map((seg, i) => (
          <a
            key={seg.id}
            href={`/admin/customers?segment=${seg.id}`}
            className="flex items-center justify-between rounded-2xl px-5 py-4 transition-all hover:shadow-sm"
            style={{ background: "#FFFFFF", border: "1px solid #E5E5EA" }}
          >
            <div className="flex items-center gap-4 min-w-0">
              <span className="text-xl">{seg.icon}</span>
              <div className="min-w-0">
                <p className="text-sm font-semibold" style={{ color: T.text }}>{seg.name}</p>
                <p className="text-xs mt-0.5" style={{ color: T.textTer }}>{seg.rule}</p>
              </div>
            </div>
            <div className="flex items-center gap-3">
              <div className="shrink-0 text-right">
                <p className="text-lg font-bold tabular-nums" style={{ color: T.text }}>
                  {counts[i]}
                </p>
                <p className="text-[10px]" style={{ color: T.textTer }}>clients</p>
              </div>
              <span className="text-xs" style={{ color: T.textTer }}>→</span>
            </div>
          </a>
        ))}
      </div>
    </PageWrapper>
  );
}
