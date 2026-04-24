import { redirect } from "next/navigation";
import { cookies } from "next/headers";
import { verifySession } from "@/lib/db/auth";
import { getDb } from "@/lib/db/client";
import { getPlatformConfig } from "@/lib/db/superadmin";
import { AdminSidebar } from "./AdminSidebar";
import { SellerNav } from "./SellerNav";
import { InactivityGuard } from "./InactivityGuard";
import { SimplifiedAdminShell } from "./SimplifiedAdminShell";
import type { UserRole } from "@/types/database";

type ShopRow = {
  id: string; name: string; active: number; shop_type: string; simplified_view: number;
};

export default async function AdminLayout({ children }: { children: React.ReactNode }) {
  const jar          = await cookies();
  const token        = jar.get("admin_session")?.value;
  const viewOverride = jar.get("view_override")?.value;

  if (!token) redirect("/login");

  const session = await verifySession(token);
  if (!session) redirect("/login");

  const { shopId, userId } = session;

  const db   = getDb(shopId);
  const shop = db.prepare("SELECT id, name, active, shop_type, simplified_view FROM shops WHERE id = ? LIMIT 1")
    .get(shopId) as ShopRow | undefined;

  const platformLogoUrl = getPlatformConfig("recurrence_logo_url");

  if (!shop) redirect("/login?error=shop-not-found");
  if (!shop.active) redirect("/login?error=suspended");

  // Vue simplifiée : le gérant ne voit que les stats et les résultats de campagnes
  if (shop.simplified_view === 1) {
    return <SimplifiedAdminShell shopId={shopId} shopName={shop.name} />;
  }

  // Compte les demandes en attente pour le badge de nav
  const pendingDeletions = (db.prepare(
    "SELECT COUNT(*) as cnt FROM deletion_requests WHERE shop_id = ? AND status = 'pending'"
  ).get(shopId) as { cnt: number }).cnt;

  const pendingPromos = (db.prepare(
    "SELECT COUNT(*) as cnt FROM custom_promo_requests WHERE shop_id = ? AND status = 'pending'"
  ).get(shopId) as { cnt: number }).cnt;

  // Pour l'instant tous les admin_users ont le rôle "admin"
  const role: UserRole         = "admin";
  const effectiveRole: UserRole = role === "admin" && viewOverride === "seller" ? "seller" : role;
  const isAdminOverride         = role === "admin" && effectiveRole === "seller";

  if (effectiveRole === "admin") {
    return (
      <InactivityGuard role={role}>
        <div className="admin-view flex h-dvh">
          <AdminSidebar
            shopName={shop.name}
            shopType={shop.shop_type ?? "retail"}
            pendingDeletions={pendingDeletions}
            pendingPromos={pendingPromos}
            isMultiShop={false}
            platformLogoUrl={platformLogoUrl}
          />
          <div className="flex flex-1 flex-col overflow-y-auto min-h-0">
            <main className="flex-1">
              <div className="mx-auto max-w-5xl px-6 py-8">
                {children}
              </div>
            </main>
            <footer className="mt-auto px-4 py-4 text-center space-y-2">
              {platformLogoUrl && (
                <a href="https://hooklab.eu" target="_blank" rel="noopener" className="inline-block">
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img
                    src={platformLogoUrl}
                    alt="Récurrence"
                    style={{ maxHeight: 56, maxWidth: 240, objectFit: "contain", opacity: 0.45, display: "block", margin: "0 auto" }}
                  />
                </a>
              )}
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

  // Seller : vue mobile-first
  return (
    <InactivityGuard role={role}>
      <div className="seller-view flex h-dvh flex-col overflow-hidden min-[900px]:bg-[#F5F4F0]">
        <div className="min-[900px]:hidden">
          <SellerNav shopName={shop.name} shopId={shopId} isAdminOverride={isAdminOverride} platformLogoUrl={platformLogoUrl} />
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
