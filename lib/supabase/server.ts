import { createServerClient } from "@supabase/ssr";
import { cookies } from "next/headers";
import type { Database } from "@/types/database";

export async function getSupabaseServerClient() {
  const cookieStore = await cookies();

  return createServerClient<Database>(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!,
    {
      cookies: {
        getAll() {
          return cookieStore.getAll();
        },
        setAll(cookiesToSet) {
          try {
            cookiesToSet.forEach(({ name, value, options }) => {
              cookieStore.set(name, value, options);
            });
          } catch {
            // Ignoré dans les Server Components en lecture seule
          }
        },
      },
    }
  );
}

/**
 * Extrait le shop_id actif.
 * Pour les admins mono-boutique : lu depuis app_metadata.shop_id (JWT).
 * Pour les admins multi-boutiques : lu depuis le cookie "selected_shop_id"
 * (positionné par /api/auth/select-shop après choix sur la page /shop-select).
 */
export async function getShopId(): Promise<string | null> {
  const cookieStore = await cookies();

  // Priorité 1 : boutique sélectionnée manuellement (multi-boutiques)
  const selected = cookieStore.get("selected_shop_id")?.value;
  if (selected) return selected;

  // Priorité 2 : boutique unique dans le JWT (clients mono-boutique)
  const supabase = await getSupabaseServerClient();
  const { data: { user } } = await supabase.auth.getUser();
  return (user?.app_metadata?.shop_id as string) ?? null;
}
