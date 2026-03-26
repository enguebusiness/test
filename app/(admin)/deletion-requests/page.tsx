import { getSupabaseServerClient, getShopId } from "@/lib/supabase/server";
import { getSupabaseAdminClient } from "@/lib/supabase/admin";
import { redirect } from "next/navigation";
import { DeletionReviewButtons } from "./DeletionReviewButtons";
import { DeletionCertButton } from "./DeletionCertButton";
import { Shield } from "lucide-react";
import type { Metadata } from "next";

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

function daysLeft(createdAt: string): number {
  const deadline = new Date(createdAt).getTime() + 30 * 24 * 60 * 60 * 1000;
  return Math.max(0, Math.ceil((deadline - Date.now()) / (24 * 60 * 60 * 1000)));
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
    <div className="space-y-10">
      <div>
        <h1 className="text-2xl font-bold" style={{ color: T.text }}>Demandes de suppression</h1>
        <p className="mt-0.5 text-sm" style={{ color: T.textTer }}>Droit à l'effacement — RGPD art. 17</p>
      </div>

      <div>
        <p className="mb-4 text-[10px] font-semibold uppercase tracking-widest" style={{ color: "#AEAEB2" }}>
          En attente ({pending.length})
        </p>

        {pending.length === 0 ? (
          <div className="bento-card flex flex-col items-center justify-center px-6 py-12 text-center">
            <div className="mb-4 flex h-12 w-12 items-center justify-center rounded-full" style={{ background: "#F2F2F7" }}>
              <Shield className="h-5 w-5" style={{ color: "#AEAEB2" }} />
            </div>
            <p className="text-sm font-medium" style={{ color: T.textTer }}>Aucune demande en attente</p>
            <p className="mt-1.5 text-xs max-w-xs" style={{ color: T.textQ }}>
              Les demandes d'effacement de vos client(e)s apparaissent ici. Vous disposez de 30 jours pour les traiter.
            </p>
          </div>
        ) : (
          <div className="space-y-3">
            {pending.map((req) => {
              const remaining = daysLeft(req.created_at);
              const urgent = remaining <= 7;
              return (
                <div
                  key={req.id}
                  className="rounded-2xl px-5 py-4"
                  style={{
                    background: urgent ? "#FFF5F5" : "#FFFFFF",
                    border: `1px solid ${urgent ? "#FECACA" : "#E5E5EA"}`,
                  }}
                >
                  <div className="flex items-start justify-between gap-4 flex-wrap">
                    <div className="min-w-0">
                      <div className="flex items-center gap-2 flex-wrap">
                        <p className="font-semibold text-sm" style={{ color: T.text }}>
                          {req.customer_name ?? anonymizeEmail(req.customer_email ?? "")}
                        </p>
                        <span
                          className="rounded-full px-2 py-0.5 text-[10px] font-bold tabular-nums"
                          style={urgent
                            ? { background: "#FFE5E5", color: "#DC2626" }
                            : { background: "#F2F2F7", color: T.textTer }}
                        >
                          J-{remaining}
                        </span>
                      </div>
                      <p className="text-xs mt-0.5" style={{ color: T.textTer }}>
                        {anonymizeEmail(req.customer_email ?? "")}
                      </p>
                      <p className="mt-1.5 text-xs" style={{ color: T.textTer }}>
                        Demandé par{" "}
                        <span style={{ color: T.textSec, fontWeight: 500 }}>{req.requested_by_name}</span>
                        {" · "}{relativeTime(req.created_at)}
                      </p>
                      {req.reason && (
                        <p className="mt-2 rounded-xl px-3 py-1.5 text-xs italic" style={{ background: "#F2F2F7", color: T.textTer }}>
                          « {req.reason} »
                        </p>
                      )}
                      {!req.customer_id && (
                        <p className="mt-1.5 text-xs" style={{ color: "#FF9500" }}>Le compte a déjà été supprimé</p>
                      )}
                    </div>
                    <DeletionReviewButtons requestId={req.id} customerEmail={req.customer_email} />
                  </div>
                </div>
              );
            })}
          </div>
        )}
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
    </div>
  );
}
