/**
 * Authentification admin par shop — stockée dans la DB du shop.
 *
 * Secrets/tokens générés ainsi : randomBytes → base64 → MD5 (hex)
 * Aucune dépendance native. Tout Node built-in.
 *
 * Mot de passe : PBKDF2-SHA256 (310 000 itérations) + salt aléatoire
 * TOTP         : RFC 6238 — secret base32 pour Google Authenticator / Authy
 * Session      : HMAC-SHA256 sur payload + timestamp, opaque pour le client
 */

import {
  createHmac, createHash, randomBytes,
  pbkdf2 as pbkdf2Cb, timingSafeEqual,
} from "crypto";
import { promisify } from "util";
import Database from "better-sqlite3";
import { shopKey, encrypt, decrypt } from "./crypto";
import { getMasterKey } from "./keystore";
import { getDb } from "./client";

const pbkdf2 = promisify(pbkdf2Cb);

// ─── Génération de secrets opaques ───────────────────────────────────────────
// Chaîne : randomBytes(32) → base64 → MD5(hex) — 32 chars hex, non réversible

function opaqueSecret(bytes = 32): string {
  const b64 = randomBytes(bytes).toString("base64");
  return createHash("md5").update(b64).digest("hex");
}

// ─── Validation mot de passe fort ────────────────────────────────────────────

export interface PasswordStrengthResult {
  ok:     boolean;
  errors: string[];
}

export function validatePassword(password: string): PasswordStrengthResult {
  const errors: string[] = [];
  if (password.length < 12)                    errors.push("12 caractères minimum");
  if (!/[a-z]/.test(password))                 errors.push("Au moins une minuscule");
  if (!/[A-Z]/.test(password))                 errors.push("Au moins une majuscule");
  if (!/[0-9]/.test(password))                 errors.push("Au moins un chiffre");
  if (!/[^a-zA-Z0-9]/.test(password))          errors.push("Au moins un caractère spécial (!@#$%^&*…)");
  if (/(.)\1{2,}/.test(password))              errors.push("Pas de caractères répétés 3 fois de suite");
  if (/^(password|azerty|qwerty|123456)/i.test(password)) errors.push("Mot de passe trop commun");
  return { ok: errors.length === 0, errors };
}

// ─── Mots de passe (PBKDF2-SHA256) ───────────────────────────────────────────

async function hashPassword(password: string): Promise<string> {
  const salt       = opaqueSecret(16);  // salt aléatoire 32 chars
  const keyBuffer  = await pbkdf2(password, salt, 310_000, 32, "sha256");
  const keyHex     = keyBuffer.toString("hex");
  return `pbkdf2:${salt}:${keyHex}`;
}

async function verifyPassword(password: string, stored: string): Promise<boolean> {
  const [, salt, storedHex] = stored.split(":");
  if (!salt || !storedHex) return false;
  const keyBuffer = await pbkdf2(password, salt, 310_000, 32, "sha256");
  return timingSafeEqual(keyBuffer, Buffer.from(storedHex, "hex"));
}

// ─── TOTP RFC 6238 (Google Authenticator) ────────────────────────────────────
// Secret : randomBytes → base64 → MD5 → converti en base32 (obligatoire pour les apps OTP)

const B32_ALPHABET = "ABCDEFGHIJKLMNOPQRSTUVWXYZ234567";

function toBase32(buf: Buffer): string {
  let out = "", bits = 0, val = 0;
  for (const byte of buf) {
    val = (val << 8) | byte; bits += 8;
    while (bits >= 5) { bits -= 5; out += B32_ALPHABET[(val >> bits) & 0x1f]; }
  }
  if (bits > 0) out += B32_ALPHABET[(val << (5 - bits)) & 0x1f];
  return out;
}

function fromBase32(input: string): Buffer {
  const s = input.toUpperCase().replace(/=+$/, "");
  let bits = 0, value = 0;
  const out: number[] = [];
  for (const char of s) {
    const idx = B32_ALPHABET.indexOf(char);
    if (idx === -1) continue;
    value = (value << 5) | idx; bits += 5;
    if (bits >= 8) { bits -= 8; out.push((value >> bits) & 0xff); }
  }
  return Buffer.from(out);
}

/** Génère un secret TOTP : randomBytes → base64 → MD5 → base32 */
function generateTotpSecret(): string {
  const b64    = randomBytes(20).toString("base64");
  const md5hex = createHash("md5").update(b64).digest("hex");       // 32 chars hex
  return toBase32(Buffer.from(md5hex, "utf8"));                      // → base32 pour les apps
}

function totpCode(secret: string, windowOffset = 0): string {
  const counter = Math.floor(Date.now() / 30_000) + windowOffset;
  const buf     = Buffer.alloc(8);
  buf.writeBigInt64BE(BigInt(counter));
  const hmac   = createHmac("sha1", fromBase32(secret)).update(buf).digest();
  const offset = hmac[hmac.length - 1] & 0xf;
  const code   = (hmac.readUInt32BE(offset) & 0x7fffffff) % 1_000_000;
  return code.toString().padStart(6, "0");
}

function verifyTotp(secret: string, code: string): boolean {
  return [-1, 0, 1].some(w => totpCode(secret, w) === code);
}

// ─── Tokens de session ────────────────────────────────────────────────────────
// Payload signé HMAC-SHA256 + opaque via base64url
// Format : base64url( shopId:userId:iat:jti:sig )

function signSession(db: Database.Database, shopId: string, userId: string): string {
  const master  = getMasterKey();
  const jti     = opaqueSecret(16);                                  // identifiant unique révocable
  const iat     = Date.now();
  const payload = `${shopId}:${userId}:${iat}:${jti}`;
  const sig     = createHmac("sha256", master).update(payload).digest("hex");
  const token   = Buffer.from(`${payload}:${sig}`).toString("base64url");

  const expiresAt = new Date(iat + 7 * 24 * 3_600_000).toISOString();
  db.prepare(`
    INSERT INTO sessions (jti, shop_id, user_id, expires_at)
    VALUES (?, ?, ?, ?)
  `).run(jti, shopId, userId, expiresAt);

  return token;
}

async function verifySession(token: string): Promise<{ shopId: string; userId: string } | null> {
  try {
    const raw   = Buffer.from(token, "base64url").toString();
    const parts = raw.split(":");
    if (parts.length !== 5) return null;
    const [shopId, userId, iatStr, jti, sig] = parts;
    const payload  = `${shopId}:${userId}:${iatStr}:${jti}`;
    const expected = createHmac("sha256", getMasterKey())
      .update(payload).digest("hex");
    if (!timingSafeEqual(Buffer.from(sig, "hex"), Buffer.from(expected, "hex"))) return null;
    if (Date.now() - parseInt(iatStr) > 7 * 24 * 3_600_000) return null; // 7 jours

    // Vérification révocation en DB
    const db = getDb(shopId);
    const session = db.prepare(
      "SELECT revoked_at FROM sessions WHERE jti = ? AND shop_id = ? LIMIT 1"
    ).get(jti, shopId) as { revoked_at: string | null } | undefined;

    // Pas de ligne = token émis avant la mise en place de la table (migration 008)
    // → on accepte pour ne pas déconnecter tous les utilisateurs existants
    if (session === undefined) return { shopId, userId };
    if (session.revoked_at !== null) return null; // révoqué

    return { shopId, userId };
  } catch { return null; }
}

/** Révoque un token de session (déconnexion forcée ou logout). */
async function revokeSession(token: string): Promise<void> {
  try {
    const raw   = Buffer.from(token, "base64url").toString();
    const parts = raw.split(":");
    if (parts.length !== 5) return;
    const [shopId, , , jti, sig] = parts;
    const [, userId, iatStr] = parts;
    const payload  = `${shopId}:${userId}:${iatStr}:${jti}`;
    const expected = createHmac("sha256", getMasterKey())
      .update(payload).digest("hex");
    // Vérifier la signature avant de révoquer (évite la révocation par un tiers)
    if (!timingSafeEqual(Buffer.from(sig, "hex"), Buffer.from(expected, "hex"))) return;

    const db = getDb(shopId);
    db.prepare(
      "UPDATE sessions SET revoked_at = strftime('%Y-%m-%dT%H:%M:%SZ','now') WHERE jti = ? AND shop_id = ?"
    ).run(jti, shopId);
  } catch { /* silencieux */ }
}

// ─── API publique ─────────────────────────────────────────────────────────────

export interface AdminUser {
  id:              string;
  shop_id:         string;
  email:           string;          // chiffré en DB
  password_hash:   string;
  totp_secret_enc: string | null;   // chiffré en DB
  totp_enabled:    number;
}

/** Crée le compte admin initial d'un shop (appelé une seule fois à la création). */
export async function createAdminUser(
  db: Database.Database,
  shopId: string,
  email: string,
  password: string
): Promise<string> {
  const strength = validatePassword(password);
  if (!strength.ok) throw new Error(`Mot de passe insuffisant : ${strength.errors.join(" · ")}`);

  const key  = shopKey(shopId);
  const id   = opaqueSecret();
  const hash = await hashPassword(password);

  db.prepare(`
    INSERT INTO admin_users (id, shop_id, email, password_hash, totp_enabled)
    VALUES (?, ?, ?, ?, 0)
  `).run(id, shopId, encrypt(email, key), hash);

  return id;
}

/**
 * Étape 1 — vérifie email + mot de passe.
 * Si 2FA activé → renvoie un tempToken (valable 5 min) pour l'étape 2.
 * Sinon → renvoie le sessionToken directement.
 */
export async function loginStep1(
  db: Database.Database,
  shopId: string,
  email: string,
  password: string
): Promise<
  | { ok: false }
  | { ok: true; requires_totp: true;  tempToken: string }
  | { ok: true; requires_totp: false; sessionToken: string }
> {
  const key   = shopKey(shopId);
  const users = db.prepare("SELECT * FROM admin_users WHERE shop_id = ?")
    .all(shopId) as AdminUser[];

  const user = users.find(u => {
    try { return decrypt(u.email, key) === email; } catch { return false; }
  });
  if (!user) return { ok: false };

  const valid = await verifyPassword(password, user.password_hash);
  if (!valid) return { ok: false };

  if (user.totp_enabled) {
    // Token temporaire signé — expire dans 5 min
    const expires  = Date.now() + 5 * 60_000;
    const nonce    = opaqueSecret(8);
    const master   = getMasterKey();
    const payload  = `totp:${shopId}:${user.id}:${expires}:${nonce}`;
    const sig      = createHmac("sha256", master).update(payload).digest("hex");
    const tempToken= Buffer.from(`${payload}:${sig}`).toString("base64url");
    return { ok: true, requires_totp: true, tempToken };
  }

  db.prepare("UPDATE admin_users SET last_login_at = strftime('%Y-%m-%dT%H:%M:%SZ','now') WHERE id = ?")
    .run(user.id);
  return { ok: true, requires_totp: false, sessionToken: signSession(db, shopId, user.id) };
}

/**
 * Étape 2 — vérifie le code TOTP 6 chiffres.
 * Renvoie le sessionToken si correct.
 */
export function loginStep2(
  db: Database.Database,
  shopId: string,
  tempToken: string,
  totpCode6: string
): { ok: false } | { ok: true; sessionToken: string } {
  try {
    const raw    = Buffer.from(tempToken, "base64url").toString();
    const parts  = raw.split(":");
    if (parts.length !== 6) return { ok: false };
    const [prefix, tShop, userId, expiresStr, nonce, sig] = parts;
    if (prefix !== "totp" || tShop !== shopId) return { ok: false };
    if (Date.now() > parseInt(expiresStr))     return { ok: false };

    const payload  = `totp:${tShop}:${userId}:${expiresStr}:${nonce}`;
    const expected = createHmac("sha256", getMasterKey())
      .update(payload).digest("hex");
    if (!timingSafeEqual(Buffer.from(sig, "hex"), Buffer.from(expected, "hex"))) {
      return { ok: false };
    }

    const user = db.prepare("SELECT * FROM admin_users WHERE id = ? AND shop_id = ?")
      .get(userId, shopId) as AdminUser | undefined;
    if (!user?.totp_secret_enc) return { ok: false };

    const secret = decrypt(user.totp_secret_enc, shopKey(shopId));
    if (!secret || !verifyTotp(secret, totpCode6)) return { ok: false };

    db.prepare("UPDATE admin_users SET last_login_at = strftime('%Y-%m-%dT%H:%M:%SZ','now') WHERE id = ?")
      .run(userId);
    return { ok: true, sessionToken: signSession(db, shopId, userId) };
  } catch { return { ok: false }; }
}

/**
 * Active le TOTP pour un utilisateur.
 * Retourne le secret base32 à scanner dans Google Authenticator.
 * Format otpauth URI : otpauth://totp/{label}?secret={SECRET}&issuer=Récurrence
 */
export function enableTotp(
  db: Database.Database,
  shopId: string,
  userId: string,
  label: string
): { secret: string; otpauthUri: string } {
  const key    = shopKey(shopId);
  const secret = generateTotpSecret();

  db.prepare("UPDATE admin_users SET totp_secret_enc = ?, totp_enabled = 1 WHERE id = ? AND shop_id = ?")
    .run(encrypt(secret, key), userId, shopId);

  const otpauthUri = `otpauth://totp/${encodeURIComponent(label)}?secret=${secret}&issuer=R%C3%A9currence&digits=6&period=30`;
  return { secret, otpauthUri };
}

// ─── Réinitialisation du mot de passe ────────────────────────────────────────

/**
 * Crée un token de réinitialisation de mot de passe (1h, usage unique).
 * Seul le hash SHA-256 est stocké en DB ; le token brut est renvoyé pour l'URL.
 */
export async function createPasswordResetToken(
  db: Database.Database,
  shopId: string,
  userId: string,
): Promise<string> {
  // Invalider les tokens existants non utilisés pour cet utilisateur
  db.prepare(
    "UPDATE password_reset_tokens SET used_at = strftime('%Y-%m-%dT%H:%M:%SZ','now') WHERE user_id = ? AND used_at IS NULL"
  ).run(userId);

  const rawToken  = randomBytes(32).toString("hex");
  const tokenHash = createHash("sha256").update(rawToken).digest("hex");
  const id        = opaqueSecret(8);
  const expiresAt = new Date(Date.now() + 60 * 60_000).toISOString(); // 1h

  db.prepare(`
    INSERT INTO password_reset_tokens (id, shop_id, user_id, token_hash, expires_at)
    VALUES (?, ?, ?, ?, ?)
  `).run(id, shopId, userId, tokenHash, expiresAt);

  return rawToken;
}

/**
 * Valide un token de réinitialisation et retourne { userId } si valide.
 * Ne consomme PAS le token — utiliser `consumePasswordResetToken` pour la réinitialisation effective.
 */
export function validatePasswordResetToken(
  db: Database.Database,
  rawToken: string,
): { userId: string } | null {
  const tokenHash = createHash("sha256").update(rawToken).digest("hex");
  const row = db.prepare(`
    SELECT user_id, expires_at, used_at
    FROM password_reset_tokens
    WHERE token_hash = ?
    LIMIT 1
  `).get(tokenHash) as { user_id: string; expires_at: string; used_at: string | null } | undefined;

  if (!row || row.used_at) return null;
  if (new Date(row.expires_at) < new Date()) return null;

  return { userId: row.user_id };
}

/**
 * Réinitialise le mot de passe d'un utilisateur via un token valide.
 * Consomme le token et révoque toutes les sessions actives.
 */
export async function consumePasswordResetToken(
  db: Database.Database,
  shopId: string,
  rawToken: string,
  newPassword: string,
): Promise<{ ok: false; error: string } | { ok: true }> {
  const tokenHash = createHash("sha256").update(rawToken).digest("hex");
  const row = db.prepare(`
    SELECT id, user_id, expires_at, used_at
    FROM password_reset_tokens
    WHERE token_hash = ?
    LIMIT 1
  `).get(tokenHash) as { id: string; user_id: string; expires_at: string; used_at: string | null } | undefined;

  if (!row || row.used_at) return { ok: false, error: "Lien invalide ou déjà utilisé" };
  if (new Date(row.expires_at) < new Date()) return { ok: false, error: "Lien expiré" };

  const strength = validatePassword(newPassword);
  if (!strength.ok) return { ok: false, error: strength.errors.join(" · ") };

  const hash = await hashPassword(newPassword);

  const now = new Date().toISOString();

  // Transaction : mise à jour mdp + consommation token + révocation sessions
  db.transaction(() => {
    db.prepare("UPDATE admin_users SET password_hash = ? WHERE id = ? AND shop_id = ?")
      .run(hash, row.user_id, shopId);

    db.prepare("UPDATE password_reset_tokens SET used_at = ? WHERE id = ?")
      .run(now, row.id);

    // Révoquer toutes les sessions actives de cet utilisateur
    db.prepare(
      "UPDATE sessions SET revoked_at = ? WHERE shop_id = ? AND user_id = ? AND revoked_at IS NULL"
    ).run(now, shopId, row.user_id);
  })();

  return { ok: true };
}

/** Vérifie un token de session (à appeler dans chaque route protégée). */
export { verifySession, revokeSession };
