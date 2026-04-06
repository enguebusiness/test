/**
 * Guards d'authentification — plus de Supabase.
 * Utilise le cookie admin_session signé HMAC (lib/db/auth.ts).
 */

import { cookies } from "next/headers";
import { NextResponse } from "next/server";
import { verifySession } from "@/lib/db/auth";

export type AdminCtx = { shopId: string; userId: string };

async function resolveSession(): Promise<AdminCtx | null> {
  const jar   = await cookies();
  const token = jar.get("admin_session")?.value;
  if (!token) return null;
  return await verifySession(token);
}

/** Routes admin uniquement (dashboard, backoffice). */
export async function requireAdmin(): Promise<
  | { error: NextResponse; ctx: null }
  | { error: null; ctx: AdminCtx }
> {
  const ctx = await resolveSession();
  if (!ctx) {
    return {
      error: NextResponse.json({ error: "Non authentifié" }, { status: 401 }),
      ctx: null,
    };
  }
  return { error: null, ctx };
}

/** Routes accessibles aux admins ET aux vendeurs authentifiés. */
export async function requireAuth(): Promise<
  | { error: NextResponse; ctx: null }
  | { error: null; ctx: AdminCtx }
> {
  return requireAdmin();
}
