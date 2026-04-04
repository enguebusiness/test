import { redirect } from "next/navigation";
import Link from "next/link";
import { ChevronLeft } from "lucide-react";
import type { Metadata } from "next";
import { getSupabaseServerClient, getShopId } from "@/lib/supabase/server";
import { getSupabaseAdminClient } from "@/lib/supabase/admin";
import { ShopTagsManager } from "../ShopTagsManager";
import { PageWrapper } from "@/components/ui/PageWrapper";

export const metadata: Metadata = { title: "Catégories d'achat" };
export const dynamic = "force-dynamic";

export default async function CategoriesPage() {
  const supabase = await getSupabaseServerClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (user?.app_metadata?.role !== "admin") redirect("/admin/dashboard");

  const shopId = await getShopId();
  if (!shopId) return null;

  const admin = getSupabaseAdminClient();
  const { data: shop } = await admin.from("shops").select("visit_tags, shop_type").eq("id", shopId).single();

  if ((shop as any)?.shop_type === "grooming") redirect("/admin/settings");

  const visitTags: string[] = (shop as any)?.visit_tags ?? ["Robe", "Haut", "Bas", "Accessoire", "Chaussures", "Veste / Manteau", "Lingerie", "Autre"];

  return (
    <PageWrapper className="max-w-xl space-y-6">
      <div className="flex items-center gap-3">
        <Link href="/admin/settings" className="flex h-8 w-8 items-center justify-center rounded-xl transition-colors hover:bg-[#F2F2F7]" style={{ color: "#8E8E93" }}>
          <ChevronLeft className="h-5 w-5" />
        </Link>
        <div>
          <h1 className="text-xl font-bold" style={{ color: "#1C1C1E", letterSpacing: "-0.02em" }}>Catégories d'achat</h1>
          <p className="text-xs mt-0.5" style={{ color: "#8E8E93" }}>Ce que vous vendez — choisies à chaque passage</p>
        </div>
      </div>
      <ShopTagsManager initialTags={visitTags} />
    </PageWrapper>
  );
}
