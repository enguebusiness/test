import { redirect } from "next/navigation";
import { cookies } from "next/headers";
import type { Metadata } from "next";
import Link from "next/link";
import { ChevronLeft } from "lucide-react";
import { verifySession } from "@/lib/db/auth";
import { getDb } from "@/lib/db/client";
import { WalletCardSettings } from "../WalletCardSettings";
import { PageWrapper } from "@/components/ui/PageWrapper";

export const metadata: Metadata = { title: "Wallet & Carte fidélité" };
export const dynamic = "force-dynamic";

export default async function WalletSettingsPage() {
  const jar = await cookies();
  const token = jar.get("admin_session")?.value;
  if (!token) redirect("/login");
  const session = await verifySession(token);
  if (!session) redirect("/login");
  const { shopId } = session;
  const db = getDb(shopId);

  const shopRow = db.prepare(
    "SELECT name, wallet_primary_color, wallet_logo_url, wallet_strip_url FROM shops WHERE id = ?"
  ).get(shopId) as any;

  return (
    <PageWrapper className="max-w-3xl space-y-6">
      <div className="flex items-center gap-3">
        <Link href="/admin/settings"
          className="flex h-8 w-8 items-center justify-center rounded-full"
          style={{ background: "#F2F2F7" }}>
          <ChevronLeft className="h-4 w-4" style={{ color: "#8E8E93" }} />
        </Link>
        <div>
          <h1 className="text-xl font-bold" style={{ color: "#1C1C1E", letterSpacing: "-0.02em" }}>
            Wallet & Carte fidélité
          </h1>
          <p className="text-xs mt-0.5" style={{ color: "#8E8E93" }}>
            Personnalisez l&apos;apparence de votre carte Apple Wallet et Google Wallet
          </p>
        </div>
      </div>

      <div className="rounded-2xl p-6" style={{ background: "#FFFFFF", border: "1px solid #E5E5EA" }}>
        <WalletCardSettings
          shopName={(shopRow?.name as string) ?? "Ma Boutique"}
          initial={{
            primaryColor: (shopRow?.wallet_primary_color as string | null) ?? null,
            logoUrl:      (shopRow?.wallet_logo_url      as string | null) ?? null,
            stripUrl:     (shopRow?.wallet_strip_url     as string | null) ?? null,
          }}
        />
      </div>
    </PageWrapper>
  );
}
