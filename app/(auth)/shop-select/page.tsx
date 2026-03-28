import { redirect } from "next/navigation";
import { getSupabaseServerClient } from "@/lib/supabase/server";
import { getSupabaseAdminClient } from "@/lib/supabase/admin";
import { ShopPickerClient } from "./ShopPickerClient";

export const metadata = { title: "Choisir une boutique — Récurrence" };

export default async function ShopSelectPage() {
  const supabase = await getSupabaseServerClient();
  const { data: { user } } = await supabase.auth.getUser();

  if (!user) redirect("/login");

  const shopIds: string[] = user.app_metadata?.shop_ids ?? [];
  const singleShopId: string | undefined = user.app_metadata?.shop_id;

  // Mono-boutique → sélection automatique, pas besoin de ce sélecteur
  if (shopIds.length === 0 && singleShopId) {
    redirect("/admin/dashboard");
  }

  if (shopIds.length === 0) {
    redirect("/login?error=no-shop");
  }

  const admin = getSupabaseAdminClient();
  const { data: shops } = await admin
    .from("shops")
    .select("id, name")
    .in("id", shopIds)
    .eq("active", true)
    .order("name");

  if (!shops || shops.length === 0) redirect("/login?error=no-shop");

  // Si une seule boutique active disponible → sélection automatique
  // (l'admin voit la page uniquement s'il a plusieurs boutiques actives)

  return (
    <div className="flex min-h-screen items-center justify-center px-4">
      <div className="w-full max-w-xs">
        <div className="mb-8 text-center">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src="/logo-recurrence.png" alt="Récurrence" style={{ height: 28, width: "auto", margin: "0 auto 16px" }} />
          <h1 className="text-xl font-semibold" style={{ color: "var(--color-primary)" }}>
            Quelle boutique ?
          </h1>
          <p className="mt-1 text-xs text-gray-400">
            Sélectionnez le point de vente à gérer
          </p>
        </div>

        <ShopPickerClient shops={shops} />
      </div>
    </div>
  );
}
