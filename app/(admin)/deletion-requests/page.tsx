import { getSupabaseServerClient, getShopId } from "@/lib/supabase/server";
import { getSupabaseAdminClient } from "@/lib/supabase/admin";
import { redirect } from "next/navigation";
import { DeletionReviewButtons } from "./DeletionReviewButtons";
import { DeletionCertButton } from "./DeletionCertButton";
import { Shield } from "lucide-react";

export const metadata = { title: "Demandes de suppression" };

/** Anonymise l'email pour l'affichage : "e****d@gmail.com" */
function anonymizeEmail(email: string): string {
  const [local, domain] = email.split("@");
  if (!domain || local.length <= 2) return `****@${domain ?? "?"}`;
  return `${local[0]}${"*".repeat(Math.max(2, local.length - 2))}${local[local.length - 1]}@${domain}`;
}

/** Jours restants avant la limite RGPD de 30j */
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
  return new Intl.DateTimeFormat("fr-FR", {
    day: "numeric",
    month: "short",
    year: "numeric",
  }).format(new Date(iso));
}

export default async function DeletionRequestsPage() {
  const supabase = await getSupabaseServerClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) redirect("/login");

  const role = user.app_metadata?.role ?? "seller";
  if (role !== "admin") redirect("/admin/dashboard");

  const shopId = await getShopId();
  if (!shopId) redirect("/login?error=no-shop");

  const admin = getSupabaseAdminClient();
  const { data: requests } = await admin
    .from("deletion_requests")
    .select("*")
    .eq("shop_id", shopId)
    .order("created_at", { ascending: false });

  const pending = (requests ?? []).filter((r) => r.status === "pending");
  const processed = (requests ?? []).filter((r) => r.status !== "pending");

  return (
    <div className="space-y-10">
      {/* En-tête */}
      <div>
        <h1 className="serif text-2xl font-semibold text-white">Demandes de suppression</h1>
        <p className="mt-0.5 text-sm text-white/35">Droit à l'effacement — RGPD art. 17</p>
      </div>

      {/* Demandes en attente */}
      <div>
        <p className="mb-4 text-[10px] font-medium uppercase tracking-widest text-white/30">
          En attente ({pending.length})
        </p>

        {pending.length === 0 ? (
          // Empty state élégant
          <div
            className="flex flex-col items-center justify-center rounded-xl px-6 py-12 text-center"
            style={{
              background: "rgba(255,255,255,0.02)",
              border: "0.5px solid rgba(229,229,229,0.08)",
            }}
          >
            <div
              className="mb-4 flex h-12 w-12 items-center justify-center rounded-full"
              style={{ background: "rgba(229,229,229,0.05)" }}
            >
              <Shield className="h-5 w-5" style={{ color: "rgba(229,229,229,0.3)" }} />
            </div>
            <p className="serif text-sm font-medium text-white/50">
              Aucune demande en attente
            </p>
            <p className="mt-1.5 text-xs text-white/25 max-w-xs">
              Les demandes d'effacement de vos clientes apparaissent ici. Vous disposez de 30 jours
              pour les traiter conformément au RGPD.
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
                  className="rounded-xl px-5 py-4"
                  style={{
                    background: urgent
                      ? "rgba(239,68,68,0.05)"
                      : "rgba(255,255,255,0.03)",
                    border: `0.5px solid ${urgent ? "rgba(239,68,68,0.2)" : "rgba(229,229,229,0.1)"}`,
                  }}
                >
                  <div className="flex items-start justify-between gap-4 flex-wrap">
                    <div className="min-w-0">
                      <div className="flex items-center gap-2 flex-wrap">
                        <p className="font-medium text-white/80 text-sm">
                          {req.customer_name ?? anonymizeEmail(req.customer_email ?? "")}
                        </p>
                        {/* Countdown badge */}
                        <span
                          className="rounded px-1.5 py-0.5 text-[10px] font-medium tabular-nums"
                          style={{
                            background: urgent
                              ? "rgba(239,68,68,0.12)"
                              : "rgba(229,229,229,0.06)",
                            color: urgent ? "rgba(252,165,165,0.8)" : "rgba(229,229,229,0.4)",
                            border: `0.5px solid ${urgent ? "rgba(239,68,68,0.2)" : "rgba(229,229,229,0.1)"}`,
                          }}
                        >
                          J-{remaining}
                        </span>
                      </div>
                      <p className="text-xs text-white/30 mt-0.5">
                        {anonymizeEmail(req.customer_email ?? "")}
                      </p>
                      <p className="mt-1.5 text-xs text-white/30">
                        Demandé par{" "}
                        <span className="text-white/50">{req.requested_by_name}</span>
                        {" · "}
                        {relativeTime(req.created_at)}
                      </p>
                      {req.reason && (
                        <p
                          className="mt-2 rounded px-2.5 py-1.5 text-xs text-white/45 italic"
                          style={{ background: "rgba(255,255,255,0.03)" }}
                        >
                          « {req.reason} »
                        </p>
                      )}
                      {!req.customer_id && (
                        <p className="mt-1.5 text-xs text-yellow-400/60">
                          Le compte a déjà été supprimé
                        </p>
                      )}
                    </div>
                    <DeletionReviewButtons
                      requestId={req.id}
                      customerEmail={req.customer_email}
                    />
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>

      {/* Historique */}
      {processed.length > 0 && (
        <div>
          <p className="mb-4 text-[10px] font-medium uppercase tracking-widest text-white/30">
            Historique ({processed.length})
          </p>
          <div className="glass-card rounded-xl overflow-hidden">
            {processed.map((req, idx) => (
              <div
                key={req.id}
                className="flex items-center justify-between px-4 py-3"
                style={
                  idx > 0 ? { borderTop: "0.5px solid rgba(229,229,229,0.06)" } : undefined
                }
              >
                <div className="min-w-0">
                  <p className="text-sm text-white/55">
                    {anonymizeEmail(req.customer_email ?? req.customer_name ?? "?")}
                  </p>
                  <p className="text-xs text-white/25 mt-0.5">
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
                    className="rounded px-2 py-0.5 text-[10px] font-medium"
                    style={
                      req.status === "approved"
                        ? {
                            background: "rgba(34,197,94,0.08)",
                            color: "rgba(74,222,128,0.7)",
                            border: "0.5px solid rgba(34,197,94,0.15)",
                          }
                        : {
                            background: "rgba(255,255,255,0.04)",
                            color: "rgba(229,229,229,0.3)",
                            border: "0.5px solid rgba(229,229,229,0.08)",
                          }
                    }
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
