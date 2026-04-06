import { redirect } from "next/navigation";
import { cookies } from "next/headers";
import { verifySession } from "@/lib/db/auth";
import { getDb } from "@/lib/db/client";
import { getAuditLogs } from "@/lib/audit";
import { AuditFilters } from "./AuditFilters";
import { PageWrapper } from "@/components/ui/PageWrapper";

export const metadata = { title: "Journal d'audit" };

export default async function AuditPage() {
  const jar = await cookies();
  const token = jar.get("admin_session")?.value;
  if (!token) redirect("/login");
  const session = await verifySession(token);
  if (!session) redirect("/login");
  const { shopId } = session;

  // Admin-only
  const db = getDb(shopId);
  const adminUser = db.prepare("SELECT id FROM admin_users WHERE id=? AND shop_id=?").get(session.userId, shopId);
  if (!adminUser) redirect("/admin/dashboard");

  const logs = getAuditLogs(shopId, 200);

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
