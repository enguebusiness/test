import { redirect } from "next/navigation";
import { cookies } from "next/headers";
import Link from "next/link";
import { ChevronLeft } from "lucide-react";
import type { Metadata } from "next";
import { verifySession } from "@/lib/db/auth";
import { getDb } from "@/lib/db/client";
import { PageWrapper } from "@/components/ui/PageWrapper";
import { ServicesSettings } from "../ServicesSettings";

export const metadata: Metadata = { title: "Prestations de toilettage" };
export const dynamic = "force-dynamic";

const DEFAULT_SERVICES = [
  { id: null, name: "Toilettage complet", duration_min: 90, active: 1, sort_order: 0 },
  { id: null, name: "Bain + Coupe",       duration_min: 75, active: 1, sort_order: 1 },
  { id: null, name: "Bain seul",          duration_min: 45, active: 1, sort_order: 2 },
  { id: null, name: "Coupe seule",        duration_min: 45, active: 1, sort_order: 3 },
  { id: null, name: "Coupe griffes",      duration_min: 15, active: 1, sort_order: 4 },
  { id: null, name: "Autre",              duration_min: 60, active: 1, sort_order: 5 },
];

export default async function ServicesPage() {
  const jar = await cookies();
  const token = jar.get("admin_session")?.value;
  if (!token) redirect("/login");
  const session = await verifySession(token);
  if (!session) redirect("/login");
  const { shopId } = session;

  const db = getDb(shopId);
  const rows = db.prepare(
    "SELECT * FROM grooming_services WHERE shop_id = ? ORDER BY sort_order ASC, created_at ASC"
  ).all(shopId) as {
    id: string; name: string; duration_min: number; active: number; sort_order: number; created_at: string;
  }[];

  const initialServices = rows.length > 0 ? rows : DEFAULT_SERVICES as any[];
  const isDefault = rows.length === 0;

  return (
    <PageWrapper className="max-w-xl space-y-6">
      <div className="flex items-center gap-3">
        <Link
          href="/admin/settings"
          className="flex h-8 w-8 items-center justify-center rounded-xl transition-colors hover:bg-[#F2F2F7]"
          style={{ color: "#8E8E93" }}
        >
          <ChevronLeft className="h-5 w-5" />
        </Link>
        <div>
          <h1 className="text-xl font-bold" style={{ color: "#1C1C1E", letterSpacing: "-0.02em" }}>
            Prestations de toilettage
          </h1>
          <p className="text-xs mt-0.5" style={{ color: "#8E8E93" }}>
            Gérez vos prestations et leurs durées
          </p>
        </div>
      </div>

      <ServicesSettings initialServices={initialServices} isDefault={isDefault} />
    </PageWrapper>
  );
}
