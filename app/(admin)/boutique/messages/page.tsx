import { redirect } from "next/navigation";
import { getSupabaseServerClient, getShopId } from "@/lib/supabase/server";
import { getSupabaseAdminClient } from "@/lib/supabase/admin";
import type { Metadata } from "next";
import { MessagesClient } from "./MessagesClient";

export const dynamic = "force-dynamic";
export const metadata: Metadata = { title: "Messages" };

export default async function MessagesPage({
  searchParams,
}: {
  searchParams: Promise<{ tab?: string }>;
}) {
  const supabase = await getSupabaseServerClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user || user.app_metadata?.role !== "admin") redirect("/admin/dashboard");

  const shopId = await getShopId();
  if (!shopId) redirect("/login");

  const admin = getSupabaseAdminClient();
  const { data: shopData } = await admin.from("shops").select("shop_type").eq("id", shopId).single();
  if ((shopData as any)?.shop_type !== "grooming") redirect("/admin/automations");

  const { tab } = await searchParams;
  const activeTab = tab === "manual" ? "manual" : "auto";

  return <MessagesClient shopId={shopId} activeTab={activeTab} />;
}
