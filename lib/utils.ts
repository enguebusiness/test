import { clsx, type ClassValue } from "clsx";
import { twMerge } from "tailwind-merge";
import { randomBytes } from "crypto";

export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs));
}

/**
 * Retourne l'URL de base de l'application (sans slash final).
 * Priorité : APP_URL (serveur, runtime) → NEXT_PUBLIC_APP_URL (build-time) → localhost en dev
 * APP_URL est lu à runtime et ne jamais inliné par Next.js — à préférer pour le code serveur.
 */
export function getAppUrl(): string {
  const runtime = process.env.APP_URL;
  if (runtime) return runtime.replace(/\/$/, "");
  const buildTime = process.env.NEXT_PUBLIC_APP_URL;
  if (buildTime) return buildTime.replace(/\/$/, "");
  if (process.env.NODE_ENV !== "production") {
    return "http://localhost:3000";
  }
  console.warn("[getAppUrl] APP_URL n'est pas défini en production — les liens email seront cassés.");
  return "";
}

/**
 * Formate le nom complet d'un client.
 * Format : "OZANO Enguerrand" (nom en majuscules + prénom)
 * Valeurs déjà normalisées en base via trigger.
 */
export function formatCustomerName(c: {
  first_name?: string | null;
  last_name?: string | null;
  email: string;
}): string {
  if (c.last_name && c.first_name) return `${c.last_name} ${c.first_name}`;
  if (c.last_name) return c.last_name;
  if (c.first_name) return c.first_name;
  return c.email;
}

/** Initiale pour l'avatar (priorité : nom de famille, sinon prénom, sinon email). */
export function customerInitial(c: {
  first_name?: string | null;
  last_name?: string | null;
  email: string;
}): string {
  return (c.last_name?.[0] ?? c.first_name?.[0] ?? c.email[0]).toUpperCase();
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
  const chars = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789";
  const bytes = randomBytes(8);
  return Array.from(bytes, b => chars[b % chars.length]).join("");
}

/**
 * Signe un token HMAC-SHA256 pour les liens opt-in RGPD.
 */
export async function signOptinToken(
  shopId: string,
  email: string,
  secret: string
): Promise<string> {
  if (!secret) throw new Error("OPTIN_SECRET non configuré");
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
 * Vérifie et extrait un token opt-in.
 * @param maxAgeMs Durée de validité en ms. Par défaut : Infinity (pas d'expiry).
 *   - Confirmation opt-in : 72h
 *   - Désinscription : 30 jours
 *   - Page welcome / push / birthday : Infinity (token permanent pour la PWA)
 */
export async function verifyOptinToken(
  token: string,
  secret: string,
  maxAgeMs = Infinity
): Promise<{ shopId: string; email: string; timestamp: number } | null> {
  if (!secret) throw new Error("OPTIN_SECRET non configuré");
  try {
    const decoded = atob(token.replace(/-/g, "+").replace(/_/g, "/"));
    const parts = decoded.split(":");
    if (parts.length !== 4) return null;

    const [shopId, email, timestampStr, sigHex] = parts;
    const timestamp = parseInt(timestampStr, 10);
    const age = Date.now() - timestamp;

    if (age > maxAgeMs) return null;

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
