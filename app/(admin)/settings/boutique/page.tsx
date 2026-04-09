import { redirect } from "next/navigation";
import { cookies } from "next/headers";
import Link from "next/link";
import { ChevronLeft } from "lucide-react";
import type { Metadata } from "next";
import { verifySession } from "@/lib/db/auth";
import { getDb } from "@/lib/db/client";
import { PageWrapper } from "@/components/ui/PageWrapper";
import { BoutiqueSettingsForm } from "./BoutiqueSettingsForm";

export const metadata: Metadata = { title: "Coordonnées boutique" };
export const dynamic = "force-dynamic";

const T = { text: "#1C1C1E", textTer: "#8E8E93" };

export default async function BoutiquePage() {
  const jar = await cookies();
  const token = jar.get("admin_session")?.value;
  if (!token) redirect("/login");
  const session = await verifySession(token);
  if (!session) redirect("/login");
  const { shopId } = session;

  const db = getDb(shopId);
  const shopRow = db.prepare("SELECT shop_type, theme FROM shops WHERE id = ?").get(shopId) as any;
  if (shopRow?.shop_type === "grooming") redirect("/admin/settings");

  let theme: Record<string, unknown> = {};
  try { if (shopRow?.theme) theme = JSON.parse(shopRow.theme); } catch { /* ignore */ }

  const initial = {
    storeAddress:     (theme.store_address     as string) ?? null,
    storePhone:       (theme.store_phone       as string) ?? null,
    storeHours:       (theme.store_hours       as string) ?? null,
    storeMapUrl:      (theme.store_map_url     as string) ?? null,
    pointsExpiryDays: (theme.points_expiry_days as number) ?? null,
    pointsExpiryMode: (theme.points_expiry_mode as string) ?? null,
  };

  return (
    <PageWrapper className="max-w-xl space-y-6">
      <div className="flex items-center gap-3">
        <Link href="/admin/settings" className="flex items-center gap-1 text-sm transition-colors hover:opacity-70" style={{ color: T.textTer }}>
          <ChevronLeft className="h-4 w-4" />
          Réglages
        </Link>
      </div>

      <div>
        <h1 className="text-xl font-bold" style={{ color: T.text, letterSpacing: "-0.02em" }}>Coordonnées boutique</h1>
        <p className="mt-0.5 text-sm" style={{ color: T.textTer }}>Adresse, téléphone, horaires et expiration des points</p>
      </div>

      <BoutiqueSettingsForm initial={initial} />
    </PageWrapper>
  );
}
