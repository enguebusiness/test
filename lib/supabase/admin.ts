import { createClient } from "@supabase/supabase-js";
import type { Database } from "@/types/database";

/**
 * Client admin avec SERVICE_ROLE key - contourne le RLS.
 * Utiliser UNIQUEMENT côté serveur pour les opérations d'administration :
 * - Provisionnement de nouvelles boutiques
 * - Edge Functions
 * - Routes API spéciales (opt-in, webhooks)
 */
export function getSupabaseAdminClient() {
  return createClient<Database>(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.SUPABASE_SERVICE_ROLE_KEY!,
    {
      auth: {
        autoRefreshToken: false,
        persistSession: false,
      },
    }
  );
}
