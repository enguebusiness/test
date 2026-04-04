import { redirect } from "next/navigation";
import type { Metadata } from "next";
import Link from "next/link";
import { ChevronLeft } from "lucide-react";
import { getSupabaseServerClient, getShopId } from "@/lib/supabase/server";
import { getSupabaseAdminClient } from "@/lib/supabase/admin";
import { WalletCardSettings } from "../WalletCardSettings";
import { PageWrapper } from "@/components/ui/PageWrapper";

export const metadata: Metadata = { title: "Wallet & Carte fidélité" };
export const dynamic = "force-dynamic";

export default async function WalletSettingsPage() {
  const supabase = await getSupabaseServerClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (user?.app_metadata?.role !== "admin") redirect("/admin/dashboard");

  const shopId = await getShopId();
  if (!shopId) return null;

  const admin = getSupabaseAdminClient();
  const { data: shop } = await admin
    .from("shops")
    .select("name, wallet_primary_color, wallet_logo_url, wallet_strip_url")
    .eq("id", shopId)
    .single();

  const s = shop as Record<string, unknown> | null;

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
          shopName={(s?.name as string) ?? "Ma Boutique"}
          initial={{
            primaryColor: (s?.wallet_primary_color as string | null) ?? null,
            logoUrl:      (s?.wallet_logo_url      as string | null) ?? null,
            stripUrl:     (s?.wallet_strip_url     as string | null) ?? null,
          }}
        />
      </div>
    </PageWrapper>
  );
}
