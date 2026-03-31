import { redirect } from "next/navigation";
import { getSupabaseServerClient, getShopId } from "@/lib/supabase/server";
import { getSupabaseAdminClient } from "@/lib/supabase/admin";
import { AgendaView } from "./AgendaView";

export const dynamic = "force-dynamic";

export default async function AgendaPage() {
  const supabase = await getSupabaseServerClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) redirect("/login");

  const shopId = await getShopId();
  if (!shopId) redirect("/login?error=no-shop");

  const admin = getSupabaseAdminClient();
  const { data: shopRaw } = await admin
    .from("shops")
    .select("name, shop_type, slug")
    .eq("id", shopId)
    .single();
  const shop = shopRaw as { name: string; shop_type: string; slug: string } | null;

  if (shop?.shop_type !== "grooming") redirect("/admin/dashboard");

  return (
    <div className="h-full flex flex-col -mx-6 -my-8 min-[900px]:mx-0 min-[900px]:my-0">
      <AgendaView shopName={shop?.name ?? ""} shopSlug={shop?.slug ?? ""} />
    </div>
  );
}
