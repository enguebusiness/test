import { redirect } from "next/navigation";
import { getSupabaseServerClient, getShopId } from "@/lib/supabase/server";
import { getSupabaseAdminClient } from "@/lib/supabase/admin";
import { SellerPickerClient } from "./SellerPickerClient";
import theme from "@/theme.config";

export const metadata = { title: `Qui êtes-vous ? — ${theme.shopName}` };

export default async function SellerSelectPage() {
  const supabase = await getSupabaseServerClient();
  const { data: { user } } = await supabase.auth.getUser();

  if (!user) redirect("/login");

  const shopId = await getShopId();
  if (!shopId) redirect("/login?error=no-shop");

  const admin = getSupabaseAdminClient();
  const { data: sellers } = await admin
    .from("sellers")
    .select("id, name, location")
    .eq("shop_id", shopId)
    .eq("active", true)
    .order("name");

  return (
    <div className="flex min-h-screen items-center justify-center px-4">
      <div className="w-full max-w-xs">
        <div className="mb-8 text-center">
          <p className="text-xs font-medium uppercase tracking-wider text-gray-400 mb-1">
            {theme.shopName}
          </p>
          <h1 className="text-xl font-semibold" style={{ color: "var(--color-primary)" }}>
            Qui êtes-vous ?
          </h1>
        </div>

        <SellerPickerClient sellers={sellers ?? []} />
      </div>
    </div>
  );
}
