import { redirect } from "next/navigation";
import { getSupabaseServerClient, getShopId } from "@/lib/supabase/server";
import { getSupabaseAdminClient } from "@/lib/supabase/admin";
import { CampaignForm } from "./CampaignForm";
import { Badge } from "@/components/ui/badge";
import { formatDateShort } from "@/lib/utils";

export const metadata = { title: "Marketing" };

export default async function MarketingPage() {
  const supabase = await getSupabaseServerClient();
  const { data: { user } } = await supabase.auth.getUser();

  // Vérification rôle admin côté serveur
  if (user?.app_metadata?.role !== "admin") redirect("/admin/dashboard");

  const shopId = await getShopId();
  if (!shopId) return null;

  const admin = getSupabaseAdminClient();

  const [campaignsRes, tagsRes, audienceRes] = await Promise.all([
    admin
      .from("campaigns")
      .select("*")
      .eq("shop_id", shopId)
      .order("created_at", { ascending: false })
      .limit(20),
    // Tags existants pour le ciblage (dédupliqués depuis les visites)
    admin.rpc("get_current_shop_id").then(() =>
      admin
        .from("visits")
        .select("tags")
        .eq("shop_id", shopId)
        .limit(500)
    ),
    // Taille de l'audience totale
    admin
      .from("customers")
      .select("id", { count: "exact", head: true })
      .eq("shop_id", shopId)
      .eq("opted_in", true)
      .is("unsubscribed_at", null),
  ]);

  // Extraction des tags uniques
  const allTags = new Set<string>();
  tagsRes.data?.forEach((v) => v.tags?.forEach((t: string) => allTags.add(t)));

  const campaigns = campaignsRes.data ?? [];
  const totalAudience = audienceRes.count ?? 0;

  return (
    <div className="space-y-8">
      <div className="flex items-start justify-between">
        <div>
          <h1 className="text-xl font-semibold text-gray-900">Marketing</h1>
          <p className="mt-0.5 text-sm text-gray-500">
            {totalAudience} client{totalAudience > 1 ? "s" : ""} dans votre audience
          </p>
        </div>
      </div>

      {/* Nouvelle campagne */}
      <div>
        <p className="mb-3 text-xs font-medium uppercase tracking-wider text-gray-400">
          Nouvelle campagne
        </p>
        <CampaignForm shopId={shopId} availableTags={[...allTags]} totalAudience={totalAudience} />
      </div>

      {/* Historique */}
      {campaigns.length > 0 && (
        <div>
          <p className="mb-3 text-xs font-medium uppercase tracking-wider text-gray-400">
            Historique
          </p>
          <div className="divide-y divide-gray-50 rounded border border-gray-100 bg-white">
            {campaigns.map((c) => (
              <div key={c.id} className="flex items-start justify-between px-4 py-3">
                <div className="min-w-0">
                  <p className="text-sm font-medium text-gray-900 truncate">{c.title}</p>
                  <p className="mt-0.5 text-xs text-gray-500 truncate">{c.message}</p>
                  <div className="mt-1.5 flex items-center gap-2">
                    <Badge variant={c.status === "sent" ? "success" : "outline"}>
                      {c.status === "sent" ? "Envoyée" : "Brouillon"}
                    </Badge>
                    {c.target_tags && c.target_tags.length > 0 && (
                      <span className="text-xs text-gray-400">
                        Ciblage : {c.target_tags.join(", ")}
                      </span>
                    )}
                  </div>
                </div>
                <div className="ml-4 shrink-0 text-right">
                  {c.status === "sent" && (
                    <>
                      <p className="text-sm font-semibold" style={{ color: "var(--color-primary)" }}>
                        {c.sent_count} envoi{c.sent_count > 1 ? "s" : ""}
                      </p>
                      <p className="text-xs text-gray-400">{formatDateShort(c.sent_at!)}</p>
                    </>
                  )}
                </div>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}
