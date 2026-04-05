/**
 * Helper session admin — lit le cookie admin_session,
 * vérifie la signature HMAC et retourne { shopId, userId } ou null.
 */

import { cookies } from "next/headers";
import { verifySession } from "@/lib/db/auth";

export async function getAdminSession(): Promise<{ shopId: string; userId: string } | null> {
  const jar   = await cookies();
  const token = jar.get("admin_session")?.value;
  if (!token) return null;
  return verifySession(token);
}
