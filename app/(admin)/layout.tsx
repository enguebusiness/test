import { redirect } from "next/navigation";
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

  const shopId = await getShopId();
  if (!shopId) redirect("/login?error=no-shop");

  const role = (user.app_metadata?.role ?? "seller") as UserRole;

  const admin = getSupabaseAdminClient();
  const { data: shop } = await admin
    .from("shops")
    .select("id, name")
    .eq("id", shopId)
    .single();

  if (!shop) redirect("/login?error=shop-not-found");

  if (role === "admin") {
    return (
      <InactivityGuard role={role}>
        <div className="flex min-h-screen bg-[var(--color-background)]">
          <AdminSidebar shopName={shop.name} />
          <main className="flex-1 overflow-y-auto">
            <div className="mx-auto max-w-5xl px-6 py-8">
              {children}
            </div>
          </main>
        </div>
      </InactivityGuard>
    );
  }

  // Seller : vue sombre mobile-first
  return (
    <InactivityGuard role={role}>
      <div className="seller-view flex flex-col">
        <SellerNav shopName={shop.name} />
        <main className="flex-1 px-4 py-4">
          {children}
        </main>
      </div>
    </InactivityGuard>
  );
}
