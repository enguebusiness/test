/**
 * Chiffrement AES-256-GCM par shop.
 *
 * La clé maître est lue depuis un fichier système (keystore.ts), jamais depuis
 * process.env en production — protection contre les packages npm compromis.
 */

import { createCipheriv, createDecipheriv, randomBytes } from "crypto";
import { deriveShopKey } from "./keystore";

const ALGORITHM = "aes-256-gcm";
const IV_LEN    = 12; // 96 bits (recommandé GCM)
const TAG_LEN   = 16;

/** Dérive une clé 256 bits unique pour ce shop (via keystore). */
export function shopKey(shopId: string): Buffer {
  return deriveShopKey(shopId);
}

/**
 * Chiffre une valeur string.
 * Format stocké : base64( iv[12] || ciphertext || tag[16] )
 * Retourne null si la valeur est null/undefined.
 */
export function encrypt(value: string | null | undefined, key: Buffer): string | null {
  if (value == null) return null;
  const iv         = randomBytes(IV_LEN);
  const cipher     = createCipheriv(ALGORITHM, key, iv);
  const encrypted  = Buffer.concat([cipher.update(value, "utf8"), cipher.final()]);
  const tag        = cipher.getAuthTag();
  return Buffer.concat([iv, encrypted, tag]).toString("base64");
}

/**
 * Déchiffre une valeur stockée.
 * Retourne null si la valeur est null ou le déchiffrement échoue.
 */
export function decrypt(stored: string | null | undefined, key: Buffer): string | null {
  if (stored == null) return null;
  try {
    const buf        = Buffer.from(stored, "base64");
    const iv         = buf.subarray(0, IV_LEN);
    const tag        = buf.subarray(buf.length - TAG_LEN);
    const ciphertext = buf.subarray(IV_LEN, buf.length - TAG_LEN);
    const decipher   = createDecipheriv(ALGORITHM, key, iv);
    decipher.setAuthTag(tag);
    return decipher.update(ciphertext) + decipher.final("utf8");
  } catch {
    return null;
  }
}

/**
 * Chiffre un objet : seules les colonnes listées dans `fields` sont chiffrées.
 * Les autres colonnes restent en clair (IDs, dates, compteurs).
 *
 * Exemple :
 *   encryptRow({ email: "a@b.com", visit_count: 3 }, key, ["email"])
 *   → { email: "base64...", visit_count: 3 }
 */
export function encryptRow<T extends Record<string, unknown>>(
  row: T,
  key: Buffer,
  fields: readonly (keyof T)[]
): T {
  const out = { ...row };
  for (const f of fields) {
    const v = row[f];
    if (typeof v === "string" || v == null) {
      (out as Record<string, unknown>)[f as string] = encrypt(v as string | null, key);
    }
  }
  return out;
}

/**
 * Déchiffre un objet récupéré de la DB.
 */
export function decryptRow<T extends Record<string, unknown>>(
  row: T,
  key: Buffer,
  fields: readonly (keyof T)[]
): T {
  const out = { ...row };
  for (const f of fields) {
    const v = row[f];
    if (typeof v === "string" || v == null) {
      (out as Record<string, unknown>)[f as string] = decrypt(v as string | null, key);
    }
  }
  return out;
}
