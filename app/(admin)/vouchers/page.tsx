import { getShopId } from "@/lib/supabase/server";
import { getSupabaseAdminClient } from "@/lib/supabase/admin";
import { VouchersClient } from "./VouchersClient";
import type { Metadata } from "next";
import { PageWrapper } from "@/components/ui/PageWrapper";

export const metadata: Metadata = { title: "Bons de réduction" };

export default async function VouchersPage() {
  const shopId = await getShopId();
  if (!shopId) return null;

  const admin = getSupabaseAdminClient();
  const [{ data: vouchers }, { data: wheelSpins }] = await Promise.all([
    admin.from("vouchers").select("*, customer:customers(first_name, email, id)").eq("shop_id", shopId).order("issued_at", { ascending: false }).limit(100),
    admin.from("wheel_spins").select("*, customer:customers(first_name, email, id)").eq("shop_id", shopId).not("spun_at", "is", null).order("spun_at", { ascending: false }).limit(100),
  ]);

  const now = new Date();
  const sevenDaysAgo = new Date(now.getTime() - 7 * 24 * 60 * 60 * 1000);
  const active = vouchers?.filter((v) => !v.redeemed_at && new Date(v.expires_at) > now) ?? [];
  const used = vouchers?.filter((v) => v.redeemed_at) ?? [];
  const expired = vouchers?.filter((v) => !v.redeemed_at && new Date(v.expires_at) <= now) ?? [];
  const wheelsActive = wheelSpins?.filter((s) => !s.redeemed_at && new Date(s.spun_at!) > sevenDaysAgo) ?? [];
  const wheelsUsed = wheelSpins?.filter((s) => s.redeemed_at) ?? [];
  const wheelsExpired = wheelSpins?.filter((s) => !s.redeemed_at && new Date(s.spun_at!) <= sevenDaysAgo) ?? [];

  return (
    <PageWrapper className="space-y-8">
      <div>
        <h1 className="text-2xl font-bold" style={{ color: "#1C1C1E" }}>Remises</h1>
        <p className="mt-0.5 text-sm" style={{ color: "#8E8E93" }}>
          {active.length} bon{active.length !== 1 ? "s" : ""} actif{active.length !== 1 ? "s" : ""} · {wheelsActive.length} lot{wheelsActive.length !== 1 ? "s" : ""} roue actif{wheelsActive.length !== 1 ? "s" : ""}
        </p>
      </div>
      <VouchersClient
        active={active} used={used} expired={expired}
        wheelsActive={wheelsActive} wheelsUsed={wheelsUsed} wheelsExpired={wheelsExpired}
      />
    </PageWrapper>
  );
}
