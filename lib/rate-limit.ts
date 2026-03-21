import { getSupabaseAdminClient } from "@/lib/supabase/admin";

interface RateLimitResult {
  allowed: boolean;
  remaining: number;
}

/**
 * Rate limiter sliding window basé sur PostgreSQL.
 * Adapté à un environnement serverless (Vercel) sans Redis.
 *
 * Principe : on compte les requêtes dans la fenêtre glissante via audit_logs.
 * Plus fiable qu'une table dédiée pour les volumes faibles (<1000 req/min).
 *
 * @param key      Identifiant unique de la limite (ex: 'register:shop_abc')
 * @param limit    Nombre max de requêtes autorisées dans la fenêtre
 * @param windowMs Durée de la fenêtre en millisecondes
 */
export async function checkRateLimit(
  key: string,
  limit: number,
  windowMs: number
): Promise<RateLimitResult> {
  const admin = getSupabaseAdminClient();
  const cutoff = new Date(Date.now() - windowMs).toISOString();

  // Compter les hits récents pour cette clé
  const { count } = await admin
    .from("audit_logs")
    .select("id", { count: "exact", head: true })
    .eq("action", `ratelimit:${key}`)
    .gte("created_at", cutoff);

  const current = count ?? 0;

  if (current >= limit) {
    return { allowed: false, remaining: 0 };
  }

  // Enregistrer ce hit (shop_id = '00000000-0000-0000-0000-000000000000' pour les clés globales)
  // Pour les clés shop-spécifiques, on extrait le shop_id de la clé
  const shopId = key.split(":")[1] ?? "00000000-0000-0000-0000-000000000000";
  admin
    .from("audit_logs")
    .insert({
      shop_id:   shopId,
      user_role: "system",
      action:    `ratelimit:${key}`,
    })
    .then(({ error }) => {
      if (error) console.error("[rate-limit] insert error:", error.message);
    });

  return { allowed: true, remaining: limit - current - 1 };
}

// ─── Limites prédéfinies ────────────────────────────────────────────────────

/** Enregistrement client : max 20 nouveaux comptes par boutique par heure */
export function rateLimitRegister(shopId: string) {
  return checkRateLimit(`register:${shopId}`, 20, 60 * 60 * 1000);
}

/** Approbation de suppression : max 5 suppressions par boutique par 10 minutes */
export function rateLimitDeletionApprove(shopId: string) {
  return checkRateLimit(`delete-approve:${shopId}`, 5, 10 * 60 * 1000);
}
