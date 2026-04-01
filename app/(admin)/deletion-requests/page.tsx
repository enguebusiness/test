import { getSupabaseServerClient, getShopId } from "@/lib/supabase/server";
import { getSupabaseAdminClient } from "@/lib/supabase/admin";
import { redirect } from "next/navigation";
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
  const supabase = await getSupabaseServerClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) redirect("/login");
  if ((user.app_metadata?.role ?? "seller") !== "admin") redirect("/admin/dashboard");

  const shopId = await getShopId();
  if (!shopId) redirect("/login?error=no-shop");

  const admin = getSupabaseAdminClient();
  const { data: requests } = await admin
    .from("deletion_requests").select("id, status, customer_id, customer_name, customer_email, requested_by_name, reason, created_at, reviewed_at").eq("shop_id", shopId).order("created_at", { ascending: false }).limit(200);

  const pending = (requests ?? []).filter((r) => r.status === "pending");
  const processed = (requests ?? []).filter((r) => r.status !== "pending");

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

        <DeletionPendingList pending={pending} />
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
