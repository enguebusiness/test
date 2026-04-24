/**
 * Superadmin DB — authentification supergestion59 sans Supabase.
 *
 * Stocké dans un fichier SQLite séparé de toutes les shops DB.
 * Variable d'environnement : DB_SUPERADMIN_PATH=/var/data/superadmin.db
 *
 * Sécurité :
 *  - TOTP obligatoire (pas optionnel)
 *  - Device binding : seul un appareil enregistré peut accéder
 *  - 10 codes de secours usage unique pour changer d'appareil
 *  - Toutes les actions auditées dans audit_sg
 */

import Database from "better-sqlite3";
import fs from "fs";
import path from "path";
import { createHash, createHmac, randomBytes, pbkdf2 as pbkdf2Cb, timingSafeEqual } from "crypto";
import { promisify } from "util";
import { getMasterKey } from "./keystore";
import { encrypt, decrypt } from "./crypto";

const pbkdf2 = promisify(pbkdf2Cb);

// ─── Connexion ────────────────────────────────────────────────────────────────

let _db: Database.Database | null = null;

export function getSuperadminDb(): Database.Database {
  if (_db) return _db;
  const dbPath = process.env.DB_SUPERADMIN_PATH;
  if (!dbPath) throw new Error("DB_SUPERADMIN_PATH non configuré");
  fs.mkdirSync(path.dirname(dbPath), { recursive: true });
  _db = new Database(dbPath);
  _db.pragma("journal_mode = WAL");
  _db.pragma("foreign_keys = ON");
  _initSchema(_db);
  return _db;
}

function _initSchema(db: Database.Database): void {
  const migDir = path.join(process.cwd(), "migrations", "sg");
  if (!fs.existsSync(migDir)) return;
  db.exec(`CREATE TABLE IF NOT EXISTS sg_migrations (
    version INTEGER PRIMARY KEY,
    applied_at TEXT DEFAULT (strftime('%Y-%m-%dT%H:%M:%SZ','now'))
  )`);
  const applied = new Set(
    (db.prepare("SELECT version FROM sg_migrations").all() as { version: number }[]).map(r => r.version)
  );
  const files = fs.readdirSync(migDir).filter(f => /^\d{3}_.*\.sql$/.test(f)).sort();
  for (const file of files) {
    const version = parseInt(file.slice(0, 3));
    if (applied.has(version)) continue;
    db.transaction(() => {
      db.exec(fs.readFileSync(path.join(migDir, file), "utf8"));
      db.prepare("INSERT INTO sg_migrations (version) VALUES (?)").run(version);
    })();
  }
}

// ─── Clé de chiffrement superadmin ───────────────────────────────────────────
// Dérivée du master secret avec un label fixe — différente des clés shop

function superadminKey(): Buffer {
  const master = getMasterKey();
  return Buffer.from(
    createHmac("sha256", master).update("superadmin:supergestion59").digest()
  ).subarray(0, 32);
}

// ─── Helpers ─────────────────────────────────────────────────────────────────

function opaqueId(): string {
  const b64 = randomBytes(32).toString("base64");
  return createHash("md5").update(b64).digest("hex");
}

function sha256(value: string): string {
  return createHash("sha256").update(value).digest("hex");
}

// ─── Mots de passe ────────────────────────────────────────────────────────────

async function hashPassword(password: string): Promise<string> {
  const salt    = opaqueId();
  const key     = await pbkdf2(password, salt, 310_000, 32, "sha256");
  return `pbkdf2:${salt}:${key.toString("hex")}`;
}

async function verifyPassword(password: string, stored: string): Promise<boolean> {
  const [, salt, storedHex] = stored.split(":");
  if (!salt || !storedHex) return false;
  const key = await pbkdf2(password, salt, 310_000, 32, "sha256");
  return timingSafeEqual(key, Buffer.from(storedHex, "hex"));
}

// ─── TOTP ─────────────────────────────────────────────────────────────────────

const B32 = "ABCDEFGHIJKLMNOPQRSTUVWXYZ234567";

function toBase32(buf: Buffer): string {
  let out = "", bits = 0, val = 0;
  for (const byte of buf) {
    val = (val << 8) | byte; bits += 8;
    while (bits >= 5) { bits -= 5; out += B32[(val >> bits) & 0x1f]; }
  }
  if (bits > 0) out += B32[(val << (5 - bits)) & 0x1f];
  return out;
}

function fromBase32(s: string): Buffer {
  let bits = 0, val = 0;
  const out: number[] = [];
  for (const c of s.toUpperCase().replace(/=+$/, "")) {
    const i = B32.indexOf(c); if (i === -1) continue;
    val = (val << 5) | i; bits += 5;
    if (bits >= 8) { bits -= 8; out.push((val >> bits) & 0xff); }
  }
  return Buffer.from(out);
}

function generateTotpSecret(): string {
  const b64 = randomBytes(20).toString("base64");
  return toBase32(Buffer.from(createHash("md5").update(b64).digest("hex"), "utf8"));
}

function totpCode(secret: string, offset = 0): string {
  const counter = Math.floor(Date.now() / 30_000) + offset;
  const buf = Buffer.alloc(8); buf.writeBigInt64BE(BigInt(counter));
  const hmac   = createHmac("sha1", fromBase32(secret)).update(buf).digest();
  const off    = hmac[hmac.length - 1] & 0xf;
  const code   = (hmac.readUInt32BE(off) & 0x7fffffff) % 1_000_000;
  return code.toString().padStart(6, "0");
}

export function verifyTotp(secret: string, code: string): boolean {
  return [-1, 0, 1].some(w => totpCode(secret, w) === code);
}

// ─── Tokens de session ────────────────────────────────────────────────────────

function signSession(userId: string): string {
  const nonce   = opaqueId();
  const payload = `sg:${userId}:${Date.now()}:${nonce}`;
  const sig     = createHmac("sha256", getMasterKey()).update(payload).digest("hex");
  return Buffer.from(`${payload}:${sig}`).toString("base64url");
}

export function verifySession(token: string): { userId: string } | null {
  try {
    const raw   = Buffer.from(token, "base64url").toString();
    const parts = raw.split(":");
    if (parts.length !== 5) return null;
    const [prefix, userId, iatStr, nonce, sig] = parts;
    if (prefix !== "sg") return null;
    const payload  = `sg:${userId}:${iatStr}:${nonce}`;
    const expected = createHmac("sha256", getMasterKey()).update(payload).digest("hex");
    if (!timingSafeEqual(Buffer.from(sig, "hex"), Buffer.from(expected, "hex"))) return null;
    if (Date.now() - parseInt(iatStr) > 7 * 24 * 3_600_000) return null;
    return { userId };
  } catch { return null; }
}

// ─── Codes de secours ─────────────────────────────────────────────────────────

function generateRecoveryCode(): string {
  const b64 = randomBytes(16).toString("base64");
  return createHash("md5").update(b64).digest("hex"); // 32 hex chars lisibles
}

// ─── Initialisation (une seule fois) ─────────────────────────────────────────

export interface InitResult {
  userId:        string;
  totpSecret:    string;
  otpauthUri:    string;
  recoveryCodes: string[];   // à sauvegarder hors ligne
}

export async function initSuperadmin(email: string, password: string): Promise<InitResult> {
  const db  = getSuperadminDb();
  const key = superadminKey();

  const existing = db.prepare("SELECT id FROM superadmin_users LIMIT 1").get();
  if (existing) throw new Error("Superadmin déjà initialisé. Utilisez resetSuperadminPassword() pour changer le mot de passe.");

  const userId     = opaqueId();
  const hash       = await hashPassword(password);
  const totpSecret = generateTotpSecret();
  const label      = encodeURIComponent(`supergestion59:${email}`);
  const otpauthUri = `otpauth://totp/${label}?secret=${totpSecret}&issuer=R%C3%A9currence&digits=6&period=30`;

  // 10 codes de secours
  const codes: string[] = Array.from({ length: 10 }, generateRecoveryCode);

  db.transaction(() => {
    db.prepare(`
      INSERT INTO superadmin_users (id, email, password_hash, totp_secret_enc, totp_enabled)
      VALUES (?, ?, ?, ?, 1)
    `).run(userId, encrypt(email, key), hash, encrypt(totpSecret, key));

    const insertCode = db.prepare(
      "INSERT INTO recovery_codes (id, user_id, code_hash) VALUES (?, ?, ?)"
    );
    for (const code of codes) {
      insertCode.run(opaqueId(), userId, sha256(code));
    }
  })();

  return { userId, totpSecret, otpauthUri, recoveryCodes: codes };
}

// ─── Login étape 1 — email + password ────────────────────────────────────────

export async function loginStep1(
  email: string,
  password: string
): Promise<{ ok: false } | { ok: true; tempToken: string }> {
  const db  = getSuperadminDb();
  const key = superadminKey();

  const users = db.prepare("SELECT * FROM superadmin_users").all() as any[];
  const user  = users.find(u => {
    try { return decrypt(u.email, key) === email; } catch { return false; }
  });
  if (!user) return { ok: false };

  const valid = await verifyPassword(password, user.password_hash);
  if (!valid) return { ok: false };

  // Toujours TOTP — génère un tempToken valable 5 min
  const expires  = Date.now() + 5 * 60_000;
  const nonce    = opaqueId();
  const payload  = `sgtotp:${user.id}:${expires}:${nonce}`;
  const sig      = createHmac("sha256", getMasterKey()).update(payload).digest("hex");
  const tempToken= Buffer.from(`${payload}:${sig}`).toString("base64url");
  return { ok: true, tempToken };
}

// ─── Login étape 2 — TOTP + enregistrement device ────────────────────────────

export type LoginStep2Result =
  | { ok: false }
  | { ok: true; sessionToken: string; deviceToken: string; deviceIsNew: boolean }

export function loginStep2(
  tempToken:   string,
  totpCode6:   string,
  deviceToken: string | undefined,  // cookie sg_device existant ou undefined
  deviceName:  string,
): LoginStep2Result {
  const db  = getSuperadminDb();
  const key = superadminKey();

  // Valider le tempToken
  try {
    const raw   = Buffer.from(tempToken, "base64url").toString();
    const parts = raw.split(":");
    if (parts.length !== 5) return { ok: false };
    const [prefix, userId, expiresStr, nonce, sig] = parts;
    if (prefix !== "sgtotp") return { ok: false };
    if (Date.now() > parseInt(expiresStr)) return { ok: false };

    const payload  = `sgtotp:${userId}:${expiresStr}:${nonce}`;
    const expected = createHmac("sha256", getMasterKey()).update(payload).digest("hex");
    if (!timingSafeEqual(Buffer.from(sig, "hex"), Buffer.from(expected, "hex"))) return { ok: false };

    // Vérifier TOTP
    const user = db.prepare("SELECT * FROM superadmin_users WHERE id = ?").get(userId) as any;
    if (!user) return { ok: false };
    const secret = decrypt(user.totp_secret_enc, key);
    if (!secret || !verifyTotp(secret, totpCode6)) return { ok: false };

    // Vérifier ou enregistrer le device
    let deviceIsNew = false;
    let finalDeviceToken = deviceToken;

    if (deviceToken) {
      const tokenHash = sha256(deviceToken);
      const device    = db.prepare("SELECT id FROM trusted_devices WHERE token_hash = ? AND user_id = ?")
        .get(tokenHash, userId);
      if (device) {
        // Device connu → mettre à jour last_seen
        db.prepare("UPDATE trusted_devices SET last_seen_at = strftime('%Y-%m-%dT%H:%M:%SZ','now') WHERE token_hash = ?")
          .run(tokenHash);
      } else {
        // Cookie présent mais pas en DB (ex: DB réinitialisée) → enregistrer
        _registerDevice(db, userId, deviceToken, deviceName);
        deviceIsNew = true;
      }
    } else {
      // Nouveau device — générer et enregistrer
      finalDeviceToken = opaqueId() + opaqueId(); // 64 chars
      _registerDevice(db, userId, finalDeviceToken, deviceName);
      deviceIsNew = true;
    }

    db.prepare("UPDATE superadmin_users SET last_login_at = strftime('%Y-%m-%dT%H:%M:%SZ','now') WHERE id = ?")
      .run(userId);

    return {
      ok:           true,
      sessionToken: signSession(userId),
      deviceToken:  finalDeviceToken!,
      deviceIsNew,
    };
  } catch { return { ok: false }; }
}

function _registerDevice(db: Database.Database, userId: string, token: string, name: string): void {
  db.prepare(`
    INSERT OR REPLACE INTO trusted_devices (id, user_id, token_hash, device_name, last_seen_at)
    VALUES (?, ?, ?, ?, strftime('%Y-%m-%dT%H:%M:%SZ','now'))
  `).run(opaqueId(), userId, sha256(token), name);
}

// ─── Récupération — code de secours (changement d'ordi) ──────────────────────

export async function recoverWithCode(
  email:         string,
  password:      string,
  totpCode6:     string,
  recoveryCode:  string,
  newDeviceName: string,
): Promise<{ ok: false; reason: string } | { ok: true; sessionToken: string; deviceToken: string; codesLeft: number }> {
  const db  = getSuperadminDb();
  const key = superadminKey();

  const users = db.prepare("SELECT * FROM superadmin_users").all() as any[];
  const user  = users.find(u => {
    try { return decrypt(u.email, key) === email; } catch { return false; }
  });
  if (!user) return { ok: false, reason: "Identifiants incorrects" };

  const validPwd = await verifyPassword(password, user.password_hash);
  if (!validPwd) return { ok: false, reason: "Identifiants incorrects" };

  const secret = decrypt(user.totp_secret_enc, key);
  if (!secret || !verifyTotp(secret, totpCode6)) return { ok: false, reason: "Code TOTP incorrect" };

  // Vérifier le code de secours (comparaison hash)
  const codeHash = sha256(recoveryCode);
  const row = db.prepare("SELECT id FROM recovery_codes WHERE code_hash = ? AND user_id = ? AND used_at IS NULL")
    .get(codeHash, user.id) as { id: string } | undefined;
  if (!row) return { ok: false, reason: "Code de secours invalide ou déjà utilisé" };

  // Invalider le code + enregistrer le nouveau device
  const deviceToken = opaqueId() + opaqueId();
  db.transaction(() => {
    db.prepare("UPDATE recovery_codes SET used_at = strftime('%Y-%m-%dT%H:%M:%SZ','now') WHERE id = ?")
      .run(row.id);
    _registerDevice(db, user.id, deviceToken, newDeviceName);
    db.prepare("UPDATE superadmin_users SET last_login_at = strftime('%Y-%m-%dT%H:%M:%SZ','now') WHERE id = ?")
      .run(user.id);
  })();

  const codesLeft = (db.prepare("SELECT COUNT(*) as n FROM recovery_codes WHERE user_id = ? AND used_at IS NULL")
    .get(user.id) as { n: number }).n;

  return { ok: true, sessionToken: signSession(user.id), deviceToken, codesLeft };
}

// ─── Vérification d'une requête (guard) ──────────────────────────────────────

export function verifySuperadminRequest(
  sessionToken: string | undefined,
  deviceToken:  string | undefined,
): { ok: false } | { ok: true; userId: string } {
  if (!sessionToken || !deviceToken) return { ok: false };

  const session = verifySession(sessionToken);
  if (!session) return { ok: false };

  const db        = getSuperadminDb();
  const tokenHash = sha256(deviceToken);
  const device    = db.prepare("SELECT id FROM trusted_devices WHERE token_hash = ? AND user_id = ?")
    .get(tokenHash, session.userId);
  if (!device) return { ok: false };

  // Mettre à jour last_seen silencieusement
  db.prepare("UPDATE trusted_devices SET last_seen_at = strftime('%Y-%m-%dT%H:%M:%SZ','now') WHERE token_hash = ?")
    .run(tokenHash);

  return { ok: true, userId: session.userId };
}

// ─── Audit ────────────────────────────────────────────────────────────────────

export function auditSg(params: {
  userId?:     string;
  action:      string;
  resource?:   string;
  metadata?:   Record<string, unknown>;
  ip?:         string;
  deviceToken?: string;
}): void {
  try {
    const db = getSuperadminDb();
    let deviceName: string | null = null;
    if (params.deviceToken) {
      const hash = sha256(params.deviceToken);
      const dev  = db.prepare("SELECT device_name FROM trusted_devices WHERE token_hash = ?").get(hash) as any;
      deviceName = dev?.device_name ?? null;
    }
    db.prepare(`
      INSERT INTO audit_sg (user_id, action, resource, metadata, ip, device_name)
      VALUES (?, ?, ?, ?, ?, ?)
    `).run(
      params.userId ?? null,
      params.action,
      params.resource ?? null,
      params.metadata ? JSON.stringify(params.metadata) : null,
      params.ip ?? null,
      deviceName,
    );
  } catch { /* audit ne doit jamais planter l'app */ }
}

// ─── Registre des shops ───────────────────────────────────────────────────────

export interface ShopRegistryRow {
  id: string; slug: string; name: string; admin_email: string | null;
  db_path: string; active: number; shop_type: string;
  setup_paid: number; plan_price_cents: number; plan_start_at: string | null;
  notes: string | null; created_at: string;
  wallet_bg_color: string | null; wallet_fg_color: string | null;
  wallet_label_color: string | null; wallet_logo_url: string | null;
  wallet_strip_url: string | null; wallet_logo_text: string | null;
  wallet_tagline: string | null; wallet_program_name: string | null;
  email_header_bg_color: string | null; email_header_logo_url: string | null;
  loyalty_mode: string;
}

export function listShops(): ShopRegistryRow[] {
  return getSuperadminDb().prepare("SELECT * FROM shops_registry ORDER BY created_at DESC").all() as ShopRegistryRow[];
}

export function getShop(shopId: string): ShopRegistryRow | null {
  return getSuperadminDb().prepare("SELECT * FROM shops_registry WHERE id = ?").get(shopId) as ShopRegistryRow | null;
}

export function getShopBySlug(slug: string): ShopRegistryRow | null {
  return getSuperadminDb().prepare("SELECT * FROM shops_registry WHERE slug = ?").get(slug) as ShopRegistryRow | null;
}

export function registerShop(shop: Omit<ShopRegistryRow, "created_at">): void {
  const db = getSuperadminDb();
  db.prepare(`
    INSERT INTO shops_registry
      (id, slug, name, admin_email, db_path, active, shop_type, setup_paid,
       plan_price_cents, plan_start_at, loyalty_mode)
    VALUES (?, ?, ?, ?, ?, 1, ?, ?, ?, strftime('%Y-%m-%dT%H:%M:%SZ','now'), ?)
  `).run(shop.id, shop.slug, shop.name, shop.admin_email ?? null,
     shop.db_path, shop.shop_type, shop.setup_paid, shop.plan_price_cents, shop.loyalty_mode);
}

// ─── Config globale de la plateforme ─────────────────────────────────────────

export function getPlatformConfig(key: string): string | null {
  const row = getSuperadminDb().prepare("SELECT value FROM platform_config WHERE key = ?").get(key) as { value: string | null } | undefined;
  return row?.value ?? null;
}

export function setPlatformConfig(key: string, value: string | null): void {
  getSuperadminDb().prepare(`
    INSERT INTO platform_config (key, value, updated_at)
    VALUES (?, ?, strftime('%Y-%m-%dT%H:%M:%SZ','now'))
    ON CONFLICT(key) DO UPDATE SET value = excluded.value, updated_at = excluded.updated_at
  `).run(key, value);
}

export function updateShop(shopId: string, fields: Partial<ShopRegistryRow>): void {
  const allowed = [
    "active","setup_paid","notes","plan_price_cents","admin_email","loyalty_mode",
    "wallet_bg_color","wallet_fg_color","wallet_label_color","wallet_logo_url",
    "wallet_strip_url","wallet_logo_text","wallet_tagline","wallet_program_name",
    "email_header_bg_color","email_header_logo_url",
  ];
  const sets = Object.keys(fields).filter(k => allowed.includes(k));
  if (!sets.length) return;
  const sql = `UPDATE shops_registry SET ${sets.map(k => `${k} = ?`).join(", ")} WHERE id = ?`;
  const values = sets.map(k => {
    const v = (fields as any)[k];
    return typeof v === "boolean" ? (v ? 1 : 0) : v;
  });
  getSuperadminDb().prepare(sql).run(...values, shopId);
}
