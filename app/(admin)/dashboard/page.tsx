import { getSupabaseServerClient, getShopId } from "@/lib/supabase/server";
import { SellerSpeedBoard } from "./SellerSpeedBoard";
import { AdminCockpit } from "./AdminCockpit";
import type { UserRole } from "@/types/database";

export const metadata = { title: "Tableau de bord" };

export default async function DashboardPage() {
  const supabase = await getSupabaseServerClient();
  const { data: { user } } = await supabase.auth.getUser();
  const role = (user?.app_metadata?.role ?? "seller") as UserRole;

  const shopId = await getShopId();
  if (!shopId) return null;

  if (role === "seller") {
    return <SellerSpeedBoard shopId={shopId} />;
  }

  return <AdminCockpit />;
}
