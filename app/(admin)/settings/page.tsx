import { redirect } from "next/navigation";
import { getSupabaseServerClient, getShopId } from "@/lib/supabase/server";
import { getSupabaseAdminClient } from "@/lib/supabase/admin";
import { SellerManager } from "./SellerManager";
import { SellerInviteLink } from "./SellerInviteLink";

export const metadata = { title: "Paramètres" };

export default async function SettingsPage() {
  const supabase = await getSupabaseServerClient();
  const { data: { user } } = await supabase.auth.getUser();

  if (user?.app_metadata?.role !== "admin") redirect("/admin/dashboard");

  const shopId = await getShopId();
  if (!shopId) return null;

  const admin = getSupabaseAdminClient();
  const { data: sellers } = await admin
    .from("sellers")
    .select("*")
    .eq("shop_id", shopId)
    .order("name");

  return (
    <div className="space-y-8">
      <h1 className="text-xl font-semibold text-gray-900">Paramètres</h1>

      <div>
        <p className="mb-3 text-xs font-medium uppercase tracking-wider text-gray-400">
          Accès vendeuses
        </p>
        <SellerInviteLink />
      </div>

      <div>
        <p className="mb-3 text-xs font-medium uppercase tracking-wider text-gray-400">
          Équipe — Vendeuses
        </p>
        <SellerManager shopId={shopId} sellers={sellers ?? []} />
      </div>
    </div>
  );
}
