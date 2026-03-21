"use client";

import { useEffect, useRef, useCallback } from "react";
import { useRouter } from "next/navigation";
import { getSupabaseBrowserClient } from "@/lib/supabase/client";

const INACTIVITY_LIMIT_MS = 30 * 60 * 1000; // 30 minutes
const STORAGE_KEY = "seller_last_activity";

/**
 * Déconnecte automatiquement les comptes "seller" après 1h d'inactivité.
 * L'activité est mise à jour à chaque interaction (clic, frappe, scroll).
 */
export function useInactivityTimeout(role: string | undefined) {
  const router = useRouter();
  const timerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  const resetTimer = useCallback(() => {
    if (role !== "seller") return;
    sessionStorage.setItem(STORAGE_KEY, Date.now().toString());

    if (timerRef.current) clearTimeout(timerRef.current);
    timerRef.current = setTimeout(async () => {
      const supabase = getSupabaseBrowserClient();
      await supabase.auth.signOut();
      sessionStorage.removeItem("seller_name");
      sessionStorage.removeItem(STORAGE_KEY);
      router.push("/login?timeout=1");
    }, INACTIVITY_LIMIT_MS);
  }, [role, router]);

  useEffect(() => {
    if (role !== "seller") return;

    // Vérifier si la session a déjà expiré (rechargement de page)
    const lastActivity = sessionStorage.getItem(STORAGE_KEY);
    if (lastActivity) {
      const elapsed = Date.now() - parseInt(lastActivity, 10);
      if (elapsed > INACTIVITY_LIMIT_MS) {
        const supabase = getSupabaseBrowserClient();
        supabase.auth.signOut().then(() => {
          sessionStorage.removeItem("seller_name");
          sessionStorage.removeItem(STORAGE_KEY);
          router.push("/login?timeout=1");
        });
        return;
      }
    }

    const events = ["mousedown", "keydown", "touchstart", "scroll", "click"];
    events.forEach((e) => window.addEventListener(e, resetTimer, { passive: true }));
    resetTimer(); // Démarrer le timer

    return () => {
      events.forEach((e) => window.removeEventListener(e, resetTimer));
      if (timerRef.current) clearTimeout(timerRef.current);
    };
  }, [role, resetTimer, router]);
}
