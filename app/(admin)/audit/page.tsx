import { getSupabaseServerClient, getShopId } from "@/lib/supabase/server";
import { getAuditLogs } from "@/lib/audit";
import { AuditFilters } from "./AuditFilters";
import { redirect } from "next/navigation";
import { PageWrapper } from "@/components/ui/PageWrapper";

export const metadata = { title: "Journal d'audit" };

export default async function AuditPage() {
  const supabase = await getSupabaseServerClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) redirect("/login");

  const role = user.app_metadata?.role ?? "seller";
  if (role !== "admin") redirect("/admin/dashboard");

  const shopId = await getShopId();
  if (!shopId) redirect("/login?error=no-shop");

  const logs = await getAuditLogs(shopId, 200);

  return (
    <PageWrapper className="space-y-8">
      <div>
        <h1 className="text-2xl font-bold" style={{ color: "#1C1C1E" }}>Journal d'audit</h1>
        <p className="mt-0.5 text-sm" style={{ color: "#8E8E93" }}>Historique des dernières actions dans votre boutique</p>
      </div>

      <AuditFilters logs={logs as any[]} />
    </PageWrapper>
  );
}
