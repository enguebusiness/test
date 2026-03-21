import { redirect } from "next/navigation";
import { getSupabaseServerClient, getShopId } from "@/lib/supabase/server";
import { getSupabaseAdminClient } from "@/lib/supabase/admin";
import { AdminNav } from "./AdminNav";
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

  // Les vendeuses doivent avoir sélectionné un nom (vérifié côté client)
  // Le serveur vérifie juste l'authentification

  const admin = getSupabaseAdminClient();
  const { data: shop } = await admin
    .from("shops")
    .select("id, name")
    .eq("id", shopId)
    .single();

  if (!shop) redirect("/login?error=shop-not-found");

  return (
    <InactivityGuard role={role}>
      <div className="flex min-h-screen flex-col">
        <AdminNav shopName={shop.name} role={role} />
        <main className="flex-1 px-4 py-6 sm:px-6 lg:px-8 max-w-4xl mx-auto w-full">
          {children}
        </main>
      </div>
    </InactivityGuard>
  );
}
