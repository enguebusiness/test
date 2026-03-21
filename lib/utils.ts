import { clsx, type ClassValue } from "clsx";
import { twMerge } from "tailwind-merge";

export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs));
}

export function formatDate(date: string | Date): string {
  return new Intl.DateTimeFormat("fr-FR", {
    day: "numeric",
    month: "long",
    year: "numeric",
  }).format(new Date(date));
}

export function formatDateShort(date: string | Date): string {
  return new Intl.DateTimeFormat("fr-FR", {
    day: "2-digit",
    month: "2-digit",
    year: "2-digit",
    hour: "2-digit",
    minute: "2-digit",
  }).format(new Date(date));
}

/**
 * Calcule le nombre de visites restantes avant la prochaine remise.
 */
export function visitsUntilReward(visitCount: number, threshold = 10): number {
  return threshold - (visitCount % threshold);
}

/**
 * Vérifie si la prochaine visite déclenche une remise.
 */
export function isNextVisitReward(visitCount: number, threshold = 10): boolean {
  return visitCount % threshold === threshold - 1;
}

/**
 * Génère un code de bon de réduction lisible (8 caractères).
 */
export function generateVoucherCode(): string {
  return Math.random().toString(36).substring(2, 10).toUpperCase();
}

/**
 * Signe un token HMAC-SHA256 pour les liens opt-in RGPD.
 */
export async function signOptinToken(
  shopId: string,
  email: string,
  secret: string
): Promise<string> {
  const payload = `${shopId}:${email}:${Date.now()}`;
  const encoder = new TextEncoder();
  const key = await crypto.subtle.importKey(
    "raw",
    encoder.encode(secret),
    { name: "HMAC", hash: "SHA-256" },
    false,
    ["sign"]
  );
  const signature = await crypto.subtle.sign("HMAC", key, encoder.encode(payload));
  const sigHex = Array.from(new Uint8Array(signature))
    .map((b) => b.toString(16).padStart(2, "0"))
    .join("");
  return btoa(`${payload}:${sigHex}`).replace(/\+/g, "-").replace(/\//g, "_").replace(/=/g, "");
}

/**
 * Vérifie et extrait un token opt-in (validité 72h).
 */
export async function verifyOptinToken(
  token: string,
  secret: string
): Promise<{ shopId: string; email: string; timestamp: number } | null> {
  try {
    const decoded = atob(token.replace(/-/g, "+").replace(/_/g, "/"));
    const parts = decoded.split(":");
    if (parts.length !== 4) return null;

    const [shopId, email, timestampStr, sigHex] = parts;
    const timestamp = parseInt(timestampStr, 10);
    const age = Date.now() - timestamp;

    if (age > 72 * 60 * 60 * 1000) return null; // Expiré après 72h

    const payload = `${shopId}:${email}:${timestampStr}`;
    const encoder = new TextEncoder();
    const key = await crypto.subtle.importKey(
      "raw",
      encoder.encode(secret),
      { name: "HMAC", hash: "SHA-256" },
      false,
      ["verify"]
    );
    const sigBytes = new Uint8Array(
      sigHex.match(/.{2}/g)!.map((b) => parseInt(b, 16))
    );
    const valid = await crypto.subtle.verify("HMAC", key, sigBytes, encoder.encode(payload));

    if (!valid) return null;
    return { shopId, email, timestamp };
  } catch {
    return null;
  }
}
