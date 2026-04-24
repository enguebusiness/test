import { redirect } from "next/navigation";
import { cookies } from "next/headers";
import Link from "next/link";
import { ChevronLeft } from "lucide-react";
import type { Metadata } from "next";
import { verifySession } from "@/lib/db/auth";
import { getDb } from "@/lib/db/client";
import { SellerManager } from "../SellerManager";
import { SellerInviteLink } from "../SellerInviteLink";
import { PageWrapper } from "@/components/ui/PageWrapper";

export const metadata: Metadata = { title: "Mon équipe" };
export const dynamic = "force-dynamic";

export default async function EquipePage() {
  const jar = await cookies();
  const token = jar.get("admin_session")?.value;
  if (!token) redirect("/login");
  const session = await verifySession(token);
  if (!session) redirect("/login");
  const { shopId } = session;
  const db = getDb(shopId);

  const shopRow = db.prepare("SELECT shop_type FROM shops WHERE id = ?").get(shopId) as any;
  if (shopRow?.shop_type === "grooming") redirect("/admin/settings");

  const sellers = db.prepare(
    "SELECT id, shop_id, name, location, pin, active, created_at FROM sellers WHERE shop_id = ? ORDER BY name"
  ).all(shopId) as any[];

  return (
    <PageWrapper className="max-w-xl space-y-6">
      <div className="flex items-center gap-3">
        <Link href="/admin/settings" className="flex h-8 w-8 items-center justify-center rounded-xl transition-colors hover:bg-[#F2F2F7]" style={{ color: "#8E8E93" }}>
          <ChevronLeft className="h-5 w-5" />
        </Link>
        <div>
          <h1 className="text-xl font-bold" style={{ color: "#1C1C1E", letterSpacing: "-0.02em" }}>Mon équipe</h1>
          <p className="text-xs mt-0.5" style={{ color: "#8E8E93" }}>Gérez les accès de vos vendeur(euse)s</p>
        </div>
      </div>

      <div className="space-y-4">
        <SellerManager shopId={shopId} sellers={sellers} />
        <div className="rounded-2xl p-4" style={{ background: "#FFFFFF", border: "1px solid #E5E5EA" }}>
          <p className="mb-3 text-xs font-medium" style={{ color: "#8E8E93" }}>
            Envoyez ce lien à un(e) nouveau(elle) vendeur(euse) pour qu'il(elle) puisse se connecter
          </p>
          <SellerInviteLink />
        </div>
      </div>
    </PageWrapper>
  );
}
