/**
 * Chiffrement AES-256-GCM par shop.
 *
 * Principe : une clé maître (DB_MASTER_SECRET) + shop_id → clé unique par shop.
 * Les données sensibles (email, nom, téléphone) sont chiffrées colonne par colonne
 * avant d'être stockées dans SQLite.
 *
 * Si quelqu'un vole le fichier d'un shop, il ne peut déchiffrer qu'avec la clé
 * de CE shop — pas des autres.
 *
 * Variable d'environnement requise :
 *   DB_MASTER_SECRET  — chaîne aléatoire >= 32 chars (openssl rand -hex 32)
 */

import { createHmac, createCipheriv, createDecipheriv, randomBytes } from "crypto";

const ALGORITHM = "aes-256-gcm";
const KEY_LEN   = 32; // 256 bits
const IV_LEN    = 12; // 96 bits (recommandé GCM)
const TAG_LEN   = 16;

/** Dérive une clé 256 bits unique pour ce shop. */
export function shopKey(shopId: string): Buffer {
  const master = process.env.DB_MASTER_SECRET;
  if (!master || master.length < 32) {
    throw new Error("DB_MASTER_SECRET manquant ou trop court (min 32 chars)");
  }
  return Buffer.from(
    createHmac("sha256", master).update(shopId).digest()
  ).subarray(0, KEY_LEN);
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
  fields: (keyof T)[]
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
  fields: (keyof T)[]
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
