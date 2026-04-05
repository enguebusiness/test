import { redirect } from "next/navigation";
import { cookies } from "next/headers";
import { getSupabaseServerClient, getShopId } from "@/lib/supabase/server";
import { getSupabaseAdminClient } from "@/lib/supabase/admin";
import { AdminSidebar } from "./AdminSidebar";
import { SellerNav } from "./SellerNav";
import { InactivityGuard } from "./InactivityGuard";
import type { UserRole } from "@/types/database";

export default async function AdminLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const supabase = await getSupabaseServerClient();
  const { data: { user } } = await supabase.auth.getUser();

  if (!user) redirect("/login");

  // Le compte supergestion59 n'a pas de shop_id — rediriger vers son dashboard
  if (user.app_metadata?.role === "supergestion59") redirect("/supergestion59/dashboard");

  const shopId = await getShopId();
  if (!shopId) redirect("/login?error=no-shop");

  const role = (user.app_metadata?.role ?? "seller") as UserRole;
  const cookieStore = await cookies();
  const viewOverride = cookieStore.get("view_override")?.value;
  const effectiveRole: UserRole = role === "admin" && viewOverride === "seller" ? "seller" : role;
  const isAdminOverride = role === "admin" && effectiveRole === "seller";
  const isMultiShop = Array.isArray(user.app_metadata?.shop_ids) && user.app_metadata.shop_ids.length > 1;

  const admin = getSupabaseAdminClient();
  const [shopRes, pendingRes, pendingPromosRes] = await Promise.all([
    admin.from("shops").select("id, name, active, shop_type").eq("id", shopId).single(),
    role === "admin"
      ? admin
          .from("deletion_requests")
          .select("id", { count: "exact", head: true })
          .eq("shop_id", shopId)
          .eq("status", "pending")
      : Promise.resolve({ count: 0 }),
    role === "admin"
      ? admin
          .from("custom_promo_requests")
          .select("id", { count: "exact", head: true })
          .eq("shop_id", shopId)
          .eq("status", "pending")
      : Promise.resolve({ count: 0 }),
  ]);

  const shop = shopRes.data;
  if (!shop) redirect("/login?error=shop-not-found");
  if (!shop.active) redirect("/login?error=suspended");

  const pendingDeletions = pendingRes.count ?? 0;
  const pendingPromos = pendingPromosRes.count ?? 0;

  if (effectiveRole === "admin") {
    return (
      <InactivityGuard role={role}>
        <div className="admin-view flex min-h-screen">
          <AdminSidebar shopName={shop.name} shopType={(shop as any).shop_type ?? "retail"} pendingDeletions={pendingDeletions} pendingPromos={pendingPromos} isMultiShop={isMultiShop} />
          <div className="flex flex-1 flex-col overflow-y-auto">
            <main className="flex-1">
              <div className="mx-auto max-w-5xl px-6 py-8">
                {children}
              </div>
            </main>
            <footer className="mt-auto px-4 py-4 text-center">
              <p className="text-[11px]" style={{ color: "#AEAEB2" }}>
                <a href="/politique-confidentialite" style={{ color: "#AEAEB2" }} className="hover:underline">Confidentialité</a>
                {" · "}
                <a href="/cgu" style={{ color: "#AEAEB2" }} className="hover:underline">CGU</a>
                {" · "}
                <a href="https://hooklab.eu" style={{ color: "#AEAEB2" }} className="hover:underline" target="_blank" rel="noopener">Hooklab</a>
              </p>
            </footer>
          </div>
        </div>
      </InactivityGuard>
    );
  }

  // Seller : vue mobile-first (h-dvh) — full-screen sans chrome sur tablette >900px
  return (
    <InactivityGuard role={role}>
      <div className="seller-view flex h-dvh flex-col overflow-hidden min-[900px]:bg-[#F5F4F0]">
        {/* Nav visible uniquement sur mobile — la tablette n'a pas de nav */}
        <div className="min-[900px]:hidden">
          <SellerNav shopName={shop.name} shopId={shopId} isAdminOverride={isAdminOverride} />
        </div>
        <main className="flex flex-1 flex-col overflow-hidden px-4 py-4 sm:px-6 min-[900px]:p-0">
          <div className="mx-auto flex h-full w-full max-w-lg flex-col min-[900px]:max-w-none">
            {children}
          </div>
        </main>
      </div>
    </InactivityGuard>
  );
}
