import { Suspense } from "react";
import { getSupabaseServerClient, getShopId } from "@/lib/supabase/server";
import { getSupabaseAdminClient } from "@/lib/supabase/admin";
import { SellerSpeedBoard } from "./SellerSpeedBoard";
import { AdminCockpit } from "./AdminCockpit";
import type { UserRole } from "@/types/database";

export const metadata = { title: "Tableau de bord" };

function AdminCockpitSkeleton() {
  return (
    <div className="space-y-8 animate-pulse">
      <div>
        <div className="h-7 w-48 rounded" style={{ background: "rgba(229,229,229,0.06)" }} />
        <div className="mt-1.5 h-4 w-32 rounded" style={{ background: "rgba(229,229,229,0.04)" }} />
      </div>
      <div className="grid grid-cols-2 gap-4 lg:grid-cols-4">
        {[0, 1, 2, 3].map((i) => (
          <div key={i} className="glass-card rounded-xl p-5 h-24" />
        ))}
      </div>
      <div className="grid gap-4 lg:grid-cols-5">
        <div className="glass-card rounded-xl p-5 h-52 lg:col-span-3" />
        <div className="glass-card rounded-xl p-5 h-52 lg:col-span-2" />
      </div>
      <div className="glass-card rounded-xl p-5 h-24" />
    </div>
  );
}

export default async function DashboardPage() {
  const supabase = await getSupabaseServerClient();
  const { data: { user } } = await supabase.auth.getUser();
  const role = (user?.app_metadata?.role ?? "seller") as UserRole;

  const shopId = await getShopId();
  if (!shopId) return null;

  if (role === "seller") {
    const admin = getSupabaseAdminClient();
    const { data: shop } = await admin
      .from("shops")
      .select("visit_tags, visit_reward_threshold")
      .eq("id", shopId)
      .single();

    const shopData = shop as { visit_tags?: string[]; visit_reward_threshold?: number } | null;
    const visitTags: string[] = shopData?.visit_tags ?? [];
    const rewardThreshold: number = shopData?.visit_reward_threshold ?? 10;

    return (
      <SellerSpeedBoard
        shopId={shopId}
        visitTags={visitTags}
        rewardThreshold={rewardThreshold}
      />
    );
  }

  return (
    <Suspense fallback={<AdminCockpitSkeleton />}>
      <AdminCockpit />
    </Suspense>
  );
}
