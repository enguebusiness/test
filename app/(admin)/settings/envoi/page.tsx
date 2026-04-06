import { redirect } from "next/navigation";
import { cookies } from "next/headers";
import Link from "next/link";
import { ChevronLeft } from "lucide-react";
import type { Metadata } from "next";
import { verifySession } from "@/lib/db/auth";
import { getDb } from "@/lib/db/client";
import { SmartSendSettings } from "../SmartSendSettings";
import { PageWrapper } from "@/components/ui/PageWrapper";

export const metadata: Metadata = { title: "Envoi intelligent" };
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
    "SELECT shop_type, channel_auto_enabled, channel_fallback_hours, frequency_cap_7d, frequency_cap_30d, stop_on_purchase_days FROM shops WHERE id = ?"
  ).get(shopId) as any;

  if (shopRow?.shop_type === "grooming") redirect("/admin/settings");

  return (
    <PageWrapper className="max-w-xl space-y-6">
      <div className="flex items-center gap-3">
        <Link href="/admin/settings" className="flex h-8 w-8 items-center justify-center rounded-xl transition-colors hover:bg-[#F2F2F7]" style={{ color: "#8E8E93" }}>
          <ChevronLeft className="h-5 w-5" />
        </Link>
        <div>
          <h1 className="text-xl font-bold" style={{ color: "#1C1C1E", letterSpacing: "-0.02em" }}>Envoi intelligent</h1>
          <p className="text-xs mt-0.5" style={{ color: "#8E8E93" }}>Canal automatique, fréquence et délais</p>
        </div>
      </div>
      <SmartSendSettings
        initial={{
          channelAutoEnabled: (shopRow?.channel_auto_enabled as boolean) ?? true,
          channelFallbackHours: (shopRow?.channel_fallback_hours as number) ?? 48,
          frequencyCap7d: (shopRow?.frequency_cap_7d as number) ?? 2,
          frequencyCap30d: (shopRow?.frequency_cap_30d as number) ?? 4,
          stopOnPurchaseDays: (shopRow?.stop_on_purchase_days as number) ?? 3,
        }}
      />
    </PageWrapper>
  );
}
