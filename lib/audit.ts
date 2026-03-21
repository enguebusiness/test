import { getSupabaseAdminClient } from "@/lib/supabase/admin";

export type AuditAction =
  | "customer.delete"         // suppression approuvée par l'admin
  | "customer.register"       // nouveau client créé
  | "voucher.redeem"          // bon utilisé en caisse
  | "deletion_request.create" // vendeur soumet une demande
  | "deletion_request.approve"// admin approuve
  | "deletion_request.reject" // admin rejette
  | "visit.create"            // passage enregistré
  | "alert.mass_delete";      // alerte automatique (>3 suppression / 5 min)

interface LogParams {
  shopId: string;
  userId?: string;
  userRole?: "admin" | "seller" | "system";
  action: AuditAction;
  resourceType?: string;
  resourceId?: string;
  metadata?: Record<string, unknown>;
  ip?: string;
}

/**
 * Insère une entrée dans le journal d'audit.
 * Non-bloquant : les erreurs sont loguées en console mais ne font pas échouer la requête.
 */
export function logAdminAction(params: LogParams): void {
  const admin = getSupabaseAdminClient();

  admin
    .from("audit_logs")
    .insert({
      shop_id:       params.shopId,
      user_id:       params.userId ?? null,
      user_role:     params.userRole ?? "system",
      action:        params.action,
      resource_type: params.resourceType ?? null,
      resource_id:   params.resourceId ?? null,
      metadata:      (params.metadata ?? null) as import("@/types/database").Json | null,
      ip:            params.ip ?? null,
    })
    .then(({ error }) => {
      if (error) console.error("[audit]", params.action, error.message);
    });
}

/**
 * Récupère les logs d'audit d'une boutique (pour la page admin).
 */
export async function getAuditLogs(shopId: string, limit = 50) {
  const admin = getSupabaseAdminClient();
  const { data } = await admin
    .from("audit_logs")
    .select("*")
    .eq("shop_id", shopId)
    .order("created_at", { ascending: false })
    .limit(limit);
  return data ?? [];
}

/**
 * Vérifie si une alerte de suppression en masse existe dans les 10 dernières minutes.
 * Utilisé pour envoyer un email admin si nécessaire.
 */
export async function hasMassDeleteAlert(shopId: string): Promise<boolean> {
  const admin = getSupabaseAdminClient();
  const cutoff = new Date(Date.now() - 10 * 60 * 1000).toISOString();
  const { count } = await admin
    .from("audit_logs")
    .select("id", { count: "exact", head: true })
    .eq("shop_id", shopId)
    .eq("action", "alert.mass_delete")
    .gte("created_at", cutoff);
  return (count ?? 0) > 0;
}
