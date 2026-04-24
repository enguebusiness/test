import { redirect } from "next/navigation";
import { cookies } from "next/headers";
import { verifySession } from "@/lib/db/auth";
import { getDb } from "@/lib/db/client";
import { DeletionCertButton } from "./DeletionCertButton";
import type { Metadata } from "next";
import { PageWrapper } from "@/components/ui/PageWrapper";
import { DeletionPendingList } from "./DeletionPendingList";

export const metadata: Metadata = { title: "Demandes de suppression" };

const T = {
  text: "#1C1C1E", textSec: "#48484A", textTer: "#8E8E93", textQ: "#AEAEB2",
  border: "1px solid #E5E5EA",
};

function anonymizeEmail(email: string): string {
  const [local, domain] = email.split("@");
  if (!domain || local.length <= 2) return `****@${domain ?? "?"}`;
  return `${local[0]}${"*".repeat(Math.max(2, local.length - 2))}${local[local.length - 1]}@${domain}`;
}

function relativeTime(iso: string): string {
  const diff = Date.now() - new Date(iso).getTime();
  const d = Math.floor(diff / 86_400_000);
  if (d === 0) return "Aujourd'hui";
  if (d === 1) return "Hier";
  if (d < 30) return `Il y a ${d}j`;
  return new Intl.DateTimeFormat("fr-FR", { day: "numeric", month: "short", year: "numeric" }).format(new Date(iso));
}

export default async function DeletionRequestsPage() {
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

  const requests = db.prepare(
    "SELECT id, status, customer_id, customer_name, customer_email, requested_by_name, reason, created_at, reviewed_at, deletion_type FROM deletion_requests WHERE shop_id=? ORDER BY created_at DESC LIMIT 200"
  ).all(shopId) as {
    id: string; status: string; customer_id: string; customer_name: string | null;
    customer_email: string | null; requested_by_name: string | null; reason: string | null;
    created_at: string; reviewed_at: string | null; deletion_type: string | null;
  }[];

  const pending = requests.filter((r) => r.status === "pending");
  const processed = requests.filter((r) => r.status !== "pending");

  return (
    <PageWrapper className="space-y-10">
      <div>
        <h1 className="text-2xl font-bold" style={{ color: T.text }}>Demandes de suppression</h1>
        <p className="mt-0.5 text-sm" style={{ color: T.textTer }}>Droit à l'effacement — RGPD art. 17</p>
      </div>

      <div>
        <p className="mb-4 text-[10px] font-semibold uppercase tracking-widest" style={{ color: "#AEAEB2" }}>
          En attente ({pending.length})
        </p>

        <DeletionPendingList pending={pending as any} />
      </div>

      {processed.length > 0 && (
        <div>
          <p className="mb-4 text-[10px] font-semibold uppercase tracking-widest" style={{ color: "#AEAEB2" }}>
            Historique ({processed.length})
          </p>
          <div className="bento-card overflow-hidden">
            {processed.map((req, idx) => (
              <div
                key={req.id}
                className="flex items-center justify-between px-4 py-3"
                style={idx > 0 ? { borderTop: "1px solid #F2F2F7" } : undefined}
              >
                <div className="min-w-0">
                  <p className="text-sm" style={{ color: T.textSec }}>
                    {anonymizeEmail(req.customer_email ?? req.customer_name ?? "?")}
                  </p>
                  <p className="text-xs mt-0.5" style={{ color: T.textQ }}>
                    {req.requested_by_name} · {relativeTime(req.created_at)}
                  </p>
                </div>
                <div className="ml-4 flex items-center gap-2 shrink-0">
                  {req.status === "approved" && (
                    <DeletionCertButton
                      requestId={req.id}
                      customerEmail={anonymizeEmail(req.customer_email ?? "")}
                      processedAt={req.reviewed_at ?? req.created_at}
                    />
                  )}
                  <span
                    className="rounded-full px-2.5 py-0.5 text-[10px] font-semibold"
                    style={req.status === "approved"
                      ? { background: "#E8FAF0", color: "#15803D" }
                      : { background: "#F2F2F7", color: T.textTer }}
                  >
                    {req.status === "approved" ? "Effacé" : "Refusé"}
                  </span>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}
    </PageWrapper>
  );
}
