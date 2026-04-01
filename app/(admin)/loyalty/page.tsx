import { redirect } from "next/navigation";
import { getSupabaseServerClient, getShopId } from "@/lib/supabase/server";
import { getSupabaseAdminClient } from "@/lib/supabase/admin";
import type { Metadata } from "next";
import type { RewardRule } from "@/lib/loyalty/evaluate-rules";
import { LoyaltyRulesClient } from "./LoyaltyRulesClient";
import { PageWrapper } from "@/components/ui/PageWrapper";

export const metadata: Metadata = { title: "Programmes de fidélité" };

export default async function LoyaltyPage() {
  const supabase = await getSupabaseServerClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (user?.app_metadata?.role !== "admin") redirect("/admin/dashboard");

  const shopId = await getShopId();
  if (!shopId) return null;

  const admin = getSupabaseAdminClient();
  const { data: rules } = await admin
    .from("reward_rules")
    .select("*")
    .eq("shop_id", shopId)
    .eq("active", true)
    .order("is_default", { ascending: false })
    .order("priority", { ascending: false });

  return (
    <PageWrapper className="space-y-8 max-w-2xl">
      <div>
        <h1 className="text-2xl font-bold" style={{ color: "#1C1C1E" }}>Programmes de fidélité</h1>
        <p className="mt-1 text-sm" style={{ color: "#8E8E93" }}>
          Définissez ce que vos clientes reçoivent selon leur profil. La meilleure offre est choisie automatiquement.
        </p>
      </div>
      <LoyaltyRulesClient initialRules={(rules ?? []) as unknown as RewardRule[]} />
    </PageWrapper>
  );
}
