import { redirect } from "next/navigation";
import Link from "next/link";
import { ChevronLeft } from "lucide-react";
import type { Metadata } from "next";
import { getSupabaseServerClient, getShopId } from "@/lib/supabase/server";
import { getSupabaseAdminClient } from "@/lib/supabase/admin";
import { SmartSendSettings } from "../SmartSendSettings";
import { PageWrapper } from "@/components/ui/PageWrapper";

export const metadata: Metadata = { title: "Envoi intelligent" };
export const dynamic = "force-dynamic";

export default async function EnvoiPage() {
  const supabase = await getSupabaseServerClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (user?.app_metadata?.role !== "admin") redirect("/admin/dashboard");

  const shopId = await getShopId();
  if (!shopId) return null;

  const admin = getSupabaseAdminClient();
  const { data: shop } = await admin.from("shops")
    .select("shop_type, channel_auto_enabled, channel_fallback_hours, frequency_cap_7d, frequency_cap_30d, stop_on_purchase_days")
    .eq("id", shopId).single();

  if ((shop as any)?.shop_type === "grooming") redirect("/admin/settings");

  const s = shop as Record<string, unknown> | null;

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
          channelAutoEnabled: (s?.channel_auto_enabled as boolean) ?? true,
          channelFallbackHours: (s?.channel_fallback_hours as number) ?? 48,
          frequencyCap7d: (s?.frequency_cap_7d as number) ?? 2,
          frequencyCap30d: (s?.frequency_cap_30d as number) ?? 4,
          stopOnPurchaseDays: (s?.stop_on_purchase_days as number) ?? 3,
        }}
      />
    </PageWrapper>
  );
}
