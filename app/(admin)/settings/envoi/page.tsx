import { redirect } from "next/navigation";
import { cookies } from "next/headers";
import Link from "next/link";
import { ChevronLeft } from "lucide-react";
import type { Metadata } from "next";
import { verifySession } from "@/lib/db/auth";
import { getDb } from "@/lib/db/client";
import { FrequencyCapSettings } from "../SmartSendSettings";
import { PageWrapper } from "@/components/ui/PageWrapper";

export const metadata: Metadata = { title: "Fréquence des emails" };
export const dynamic = "force-dynamic";

export default async function EnvoiPage() {
  const jar = await cookies();
  const token = jar.get("admin_session")?.value;
  if (!token) redirect("/login");
  const session = await verifySession(token);
  if (!session) redirect("/login");
  const { shopId } = session;
  const db = getDb(shopId);

  const shopRow = db.prepare(
    "SELECT campaign_interval_days FROM shops WHERE id = ?"
  ).get(shopId) as any;

  return (
    <PageWrapper className="max-w-xl space-y-6">
      <div className="flex items-center gap-3">
        <Link href="/admin/settings" className="flex h-8 w-8 items-center justify-center rounded-xl transition-colors hover:bg-[#F2F2F7]" style={{ color: "#8E8E93" }}>
          <ChevronLeft className="h-5 w-5" />
        </Link>
        <div>
          <h1 className="text-xl font-bold" style={{ color: "#1C1C1E", letterSpacing: "-0.02em" }}>Cadence des envois</h1>
          <p className="text-xs mt-0.5" style={{ color: "#8E8E93" }}>Intervalle minimum entre deux campagnes</p>
        </div>
      </div>
      <FrequencyCapSettings
        initial={{
          campaignIntervalDays: (shopRow?.campaign_interval_days as number) ?? 21,
        }}
      />
    </PageWrapper>
  );
}
