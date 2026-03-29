import { Suspense } from "react";
import { cookies } from "next/headers";
import { getSupabaseServerClient, getShopId } from "@/lib/supabase/server";
import { getSupabaseAdminClient } from "@/lib/supabase/admin";
import { SellerSpeedBoard } from "./SellerSpeedBoard";
import { AdminCockpit } from "./AdminCockpit";
import { GroomingDashboard } from "./GroomingDashboard";
import { GroomingBoard } from "./GroomingBoard";
import type { UserRole } from "@/types/database";

export const dynamic = "force-dynamic";
export const metadata = { title: "Tableau de bord" };

function AdminCockpitSkeleton() {
  return (
    <div className="space-y-8 animate-pulse">
      <div>
        <div className="h-7 w-48 rounded" style={{ background: "#F2F2F7" }} />
        <div className="mt-1.5 h-4 w-32 rounded" style={{ background: "#F2F2F7" }} />
      </div>
      <div className="grid grid-cols-2 gap-4 lg:grid-cols-4">
        {[0, 1, 2, 3].map((i) => (
          <div key={i} className="bento-card p-5 h-24" />
        ))}
      </div>
      <div className="grid gap-4 lg:grid-cols-5">
        <div className="bento-card p-5 h-52 lg:col-span-3" />
        <div className="bento-card p-5 h-52 lg:col-span-2" />
      </div>
      <div className="bento-card p-5 h-24" />
    </div>
  );
}

export default async function DashboardPage() {
  const supabase = await getSupabaseServerClient();
  const { data: { user } } = await supabase.auth.getUser();
  const role = (user?.app_metadata?.role ?? "seller") as UserRole;
  const cookieStore = await cookies();
  const viewOverride = cookieStore.get("view_override")?.value;
  const effectiveRole: UserRole = role === "admin" && viewOverride === "seller" ? "seller" : role;
  const isAdminOverride = role === "admin" && effectiveRole === "seller";

  const shopId = await getShopId();
  if (!shopId) return null;

  const admin = getSupabaseAdminClient();

  if (effectiveRole === "seller") {
    const { data: shop } = await admin
      .from("shops")
      .select("visit_tags, visit_reward_threshold, shop_type, endowed_progress_bonus")
      .eq("id", shopId)
      .single();

    const shopData = shop as { visit_tags?: string[]; visit_reward_threshold?: number; shop_type?: string; endowed_progress_bonus?: number } | null;
    const visitTags: string[] = shopData?.visit_tags ?? [];
    const rewardThreshold: number = shopData?.visit_reward_threshold ?? 10;
    const shopType: string = shopData?.shop_type ?? "retail";
    const endowedBonus: number = shopData?.endowed_progress_bonus ?? 0;

    if (shopType === "grooming") {
      return (
        <GroomingBoard
          shopId={shopId}
          rewardThreshold={rewardThreshold}
          endowedBonus={endowedBonus}
          isAdminOverride={isAdminOverride}
        />
      );
    }

    return (
      <SellerSpeedBoard
        shopId={shopId}
        visitTags={visitTags}
        rewardThreshold={rewardThreshold}
        shopType={shopType}
      />
    );
  }

  // Grooming shops get a dedicated dashboard
  const adminShop = await admin.from("shops").select("shop_type").eq("id", shopId).single();
  if ((adminShop.data as any)?.shop_type === "grooming") {
    return (
      <Suspense fallback={<AdminCockpitSkeleton />}>
        <GroomingDashboard />
      </Suspense>
    );
  }

  return (
    <Suspense fallback={<AdminCockpitSkeleton />}>
      <AdminCockpit />
    </Suspense>
  );
}
